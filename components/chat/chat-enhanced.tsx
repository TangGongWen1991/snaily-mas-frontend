/**
 * 增强的聊天组件
 * 集成 useEnhancedChat Hook 和 EnhancedMessageRenderer
 */

"use client";

import React, { useRef, useEffect, useState } from 'react';
import { useEnhancedChat } from '@/hooks/use-enhanced-chat';
import { EnhancedMessageRenderer } from './enhanced-message-renderer';
import { getAvailableModelList, bulkAddSessionMessages, addSessionMessage, getSessionWithMessages } from '@/lib/api-client';
import { useSession } from '@/providers/session-provider';
// 注意：我们不使用 Conversation 组件，因为有自己的滚动实现
// import {
//   Conversation,
//   ConversationContent,
//   ConversationScrollButton,
// } from '@/components/ai-elements/conversation';
import {
  PromptInput,
  PromptInputBody,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputTools,
  PromptInputSubmit,
  PromptInputButton,
  PromptInputActionMenu,
  PromptInputActionMenuTrigger,
  PromptInputActionMenuContent,
  PromptInputActionAddAttachments,
  type PromptInputMessage,
} from '@/components/ai-elements/prompt-input';
import {
  ModelSelector,
  ModelSelectorContent,
  ModelSelectorEmpty,
  ModelSelectorGroup,
  ModelSelectorInput,
  ModelSelectorItem,
  ModelSelectorList,
  ModelSelectorLogo,
  ModelSelectorLogoGroup,
  ModelSelectorName,
  ModelSelectorTrigger,
} from '@/components/ai-elements/model-selector';
import { Suggestions, Suggestion } from '@/components/ai-elements/suggestion';
import { CheckIcon, GlobeIcon } from 'lucide-react';
import { toast } from 'sonner';

interface ModelOption {
  id: string;
  name: string;
  chef: string;
  chefSlug: string;
  providers: string[];
}

export interface ChatEnhancedProps {
  /**
   * Agent 模式
   */
  mode?: string;
  
  /**
   * 是否启用工具
   */
  useTools?: boolean;
  
  /**
   * 滚动状态变化回调
   */
  onScrollChange?: (isScrolled: boolean) => void;
}

// 建议由模型通过流事件提供，不再使用本地写死或关键词推断

export function ChatEnhanced({
  mode = 'default',
  useTools = true,
  onScrollChange,
}: ChatEnhancedProps) {
  const [text, setText] = useState('');
  const [modelList, setModelList] = useState<ModelOption[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<string>('');
  const [modelsLoading, setModelsLoading] = useState(true);
  const [modelSelectorOpen, setModelSelectorOpen] = useState(false);
  const [useWebSearch, setUseWebSearch] = useState(false);
  const [initialMessages, setInitialMessages] = useState<any[]>([]);
  const [loadedSessionId, setLoadedSessionId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // 获取当前会话
  const { currentSession, updateCurrentSession, loadingHistory, setLoadingHistory } = useSession();
  
  // 用 ref 保持最新消息（在 useEnhancedChat 之前定义）
  const messagesRef = useRef<any[]>([]);

  // 获取模型列表
  useEffect(() => {
    const fetchModels = async () => {
      try {
        const models = await getAvailableModelList();
        if (models && models.length > 0) {
          const mappedModels: ModelOption[] = models
            .filter((m) => m.enabled)
            .map((m) => ({
              id: m.model,
              name: m.name,
              chef: m.provider.charAt(0).toUpperCase() + m.provider.slice(1),
              chefSlug: m.provider.toLowerCase(),
              providers: [m.provider.toLowerCase()],
            }));
          setModelList(mappedModels);
          if (mappedModels.length > 0) {
            setSelectedModelId(mappedModels[0].id);
          }
        } else {
          setModelList([]);
        }
      } catch (error) {
        console.warn("Failed to fetch models:", error);
        setModelList([]);
      } finally {
        setModelsLoading(false);
      }
    };
    fetchModels();
  }, []);

  const selectedModelData = modelList.find((m) => m.id === selectedModelId);

  const {
    messages,
    isStreaming,
    sendMessage,
    stopStreaming,
    error,
    clearMessages,
  } = useEnhancedChat({
    mode: currentSession?.mode || mode,
    model: selectedModelId,
    useTools,
    useWebSearch,
    initialMessages,
    onError: (error) => {
      toast.error('发生错误', {
        description: error.message,
      });
    },
    onStreamStart: () => {
      console.log('Stream started');
    },
    onStreamEnd: async () => {
      console.log('Stream ended, saving messages...');
      
      // 如果正在加载历史，不保存
      if (loadingHistory) {
        console.log('[DEBUG] Loading history, skipping save');
        return;
      }
      
      if (!currentSession) {
        console.log('[DEBUG] No currentSession, skipping save');
        return;
      }

      // 获取后端当前消息数，只有当本地消息比后端多时才保存新的
      try {
        const sessionData = await getSessionWithMessages(currentSession.id);
        const backendMessageCount = sessionData.messages?.length || 0;
        
        const latestMessages = messagesRef.current;
        
        // 如果后端消息数已经 >= 本地消息数，说明已经保存过了，跳过
        if (backendMessageCount >= latestMessages.length) {
          console.log('[DEBUG] Messages already saved, skipping. Backend:', backendMessageCount, 'Local:', latestMessages.length);
          return;
        }
        
        // 保存最后一条用户消息和助手回复
        const lastUserIndex = latestMessages.findLastIndex(m => m.role === 'user');
        const lastAssistantIndex = latestMessages.findLastIndex(m => m.role === 'assistant');
        
        const messagesToSave = [];
        if (lastUserIndex !== -1) {
          messagesToSave.push({
            role: latestMessages[lastUserIndex].role,
            content: latestMessages[lastUserIndex].content,
            extra_data: Object.keys(latestMessages[lastUserIndex].metadata || {}).length > 0 
              ? latestMessages[lastUserIndex].metadata 
              : undefined,
          });
        }
        if (lastAssistantIndex !== -1 && lastAssistantIndex > lastUserIndex) {
          messagesToSave.push({
            role: latestMessages[lastAssistantIndex].role,
            content: latestMessages[lastAssistantIndex].content,
            extra_data: Object.keys(latestMessages[lastAssistantIndex].metadata || {}).length > 0 
              ? latestMessages[lastAssistantIndex].metadata 
              : undefined,
          });
        }
        
        console.log('[DEBUG] messagesToSave:', messagesToSave);
        
        if (messagesToSave.length > 0) {
          // 逐条保存消息
          for (const msg of messagesToSave) {
            console.log('[DEBUG] Saving message:', msg);
            await addSessionMessage(currentSession.id, msg);
          }
          console.log('[DEBUG] Messages saved to backend');
          
          const totalMessages = backendMessageCount;
          
          const userMessages = latestMessages.filter(m => m.role === 'user');
          const firstMessage = userMessages[0];
          const title = firstMessage?.content?.slice(0, 50) || currentSession.title;
          
          updateCurrentSession({
            messageCount: totalMessages + messagesToSave.length,
            title,
          });
          console.log('[DEBUG] Session updated');
        }
      } catch (error) {
        console.error('[DEBUG] Failed to save messages:', error);
      }
    },
  });

  // 保持 messagesRef 最新
  messagesRef.current = messages;

  // 加载会话历史
  useEffect(() => {
    console.log('[DEBUG] === useEffect triggered ===');
    console.log('[DEBUG] currentSession:', currentSession);
    console.log('[DEBUG] loadedSessionId:', loadedSessionId);
    console.log('[DEBUG] initialMessages (before load):', initialMessages);
    
    const loadSessionHistory = async () => {
      if (!currentSession?.id) {
        console.log('[DEBUG] No currentSession.id, clearing messages');
        setInitialMessages([]);
        setLoadedSessionId(null);
        return;
      }
      
      // 如果切换了新会话，清空并重新加载
      if (currentSession.id !== loadedSessionId) {
        console.log('[DEBUG] Loading session history for:', currentSession.id);
        
        // 设置加载状态
        setLoadingHistory(true);
        
        // 先清空消息
        clearMessages();
        
        try {
          const data = await getSessionWithMessages(currentSession.id);
          const loadedMessages = data.messages?.map((msg: any) => ({
            id: `msg-${msg.id}`,
            role: msg.role,
            content: msg.content,
            timestamp: new Date(msg.created_at),
            metadata: msg.extra_data ? JSON.parse(msg.extra_data) : {},
          })) || [];
          
          console.log('[DEBUG] Loaded session messages:', loadedMessages.length);
          console.log('[DEBUG] Setting initialMessages to:', loadedMessages);
          setInitialMessages(loadedMessages);
          setLoadedSessionId(currentSession.id);
          
          // 同时更新 messageCount
          if (loadedMessages.length > 0) {
            updateCurrentSession({ messageCount: loadedMessages.length });
          }
          
          setLoadingHistory(false);
        } catch (error: any) {
          console.error('[DEBUG] Failed to load session history:', error);
          
          // 如果是 404 错误，说明会话不存在或不属于当前用户
          if (error.message?.includes('404')) {
            console.log('[DEBUG] Session not found, clearing...');
            setInitialMessages([]);
            setLoadedSessionId(currentSession.id);
          } else {
            setInitialMessages([]);
            setLoadedSessionId(currentSession.id);
          }
          setLoadingHistory(false);
        }
      }
    };
    
    loadSessionHistory();
  }, [currentSession?.id, loadedSessionId]);

  // 监听滚动
  useEffect(() => {
    const scrollContainer = scrollRef.current;
    if (!scrollContainer || !onScrollChange) return;

    const handleScroll = () => {
      const isScrolled = scrollContainer.scrollTop > 0;
      onScrollChange(isScrolled);
    };

    scrollContainer.addEventListener('scroll', handleScroll);
    handleScroll();

    return () => scrollContainer.removeEventListener('scroll', handleScroll);
  }, [onScrollChange]);

  // 自动滚动到底部
  useEffect(() => {
    if (scrollRef.current) {
      const scrollContainer = scrollRef.current;
      scrollContainer.scrollTop = scrollContainer.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = (message: PromptInputMessage) => {
    const hasText = Boolean(message.text?.trim());
    
    if (!hasText) {
      return;
    }

    sendMessage(message.text!);
    setText('');
  };

  const handleSuggestionClick = (suggestion: string) => {
    sendMessage(suggestion);
  };

  const getModelSuggestions = (): string[] => {
    const lastAssistant = [...messages].reverse().find(m => m.role === 'assistant' && Array.isArray(m.metadata?.suggestions));
    return (lastAssistant?.metadata?.suggestions as string[]) || [];
  };

  const handleStop = () => {
    stopStreaming();
    toast.info('已停止生成');
  };

  return (
    <div className="relative flex size-full flex-col overflow-hidden">
      {/* 消息列表 */}
      <div
        ref={scrollRef}
        className={`${messages.length === 0 ? 'flex items-center justify-center' : ''} flex-1 overflow-y-auto scrollbar-custom`}
      >
        <div className="flex flex-col gap-8 p-4 max-w-[48rem] min-w-[768px] mx-auto ">
          {messages.length === 0 ? (
            <div className="flex items-center justify-center min-h-full">
              <h2 className="text-2xl font-semibold text-center">您今天在想什么？</h2>
            </div>
          ) : (
            <>
              {/* 渲染消息 */}
              {messages.map((message) => (
                <EnhancedMessageRenderer
                  key={message.id}
                  message={message}
                  isStreaming={isStreaming && message.role === 'assistant' && !message.content}
                />
              ))}

              {/* 建议 (在有消息时显示在底部) */}
              {!isStreaming && getModelSuggestions().length > 0 && (
                <div className="pt-4">
                  <Suggestions className="px-4">
                    {getModelSuggestions().map((suggestion) => (
                      <Suggestion
                        key={suggestion}
                        onClick={() => handleSuggestionClick(suggestion)}
                        suggestion={suggestion}
                      />
                    ))}
                  </Suggestions>
                </div>
              )}
            </>
          )}

          {/* 错误提示 */}
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
              <p className="font-semibold">发生错误</p>
              <p className="text-sm">{error.message}</p>
            </div>
          )}
        </div>
      </div>

      {/* 输入区域 */}
      <div className="max-w-[48rem] min-w-[768px] mx-auto shrink-0 bg-background">
        <div className="w-full px-4 py-4">
          <PromptInput onSubmit={handleSubmit}>
            <PromptInputBody>
              <PromptInputTextarea
                placeholder={
                  isStreaming
                    ? '正在生成回复...'
                    : '输入您的问题...'
                }
                value={text}
                onChange={(e) => setText(e.target.value)}
                disabled={isStreaming}
              />
            </PromptInputBody>
            <PromptInputFooter>
              <PromptInputTools>
                {isStreaming && (
                  <button
                    type="button"
                    onClick={handleStop}
                    className="px-3 py-1.5 text-sm bg-red-50 text-red-700 rounded-md hover:bg-red-100 transition-colors"
                  >
                    停止生成
                  </button>
                )}
                <PromptInputButton
                  type="button"
                  onClick={() => setUseWebSearch(!useWebSearch)}
                  variant={useWebSearch ? "default" : "ghost"}
                >
                  <GlobeIcon size={16} />
                  <span className="text-xs">搜索</span>
                </PromptInputButton>
                <ModelSelector
                  onOpenChange={setModelSelectorOpen}
                  open={modelSelectorOpen}
                >
                  <ModelSelectorTrigger asChild>
                    <PromptInputButton>
                      {modelsLoading ? (
                        <span className="text-muted-foreground text-xs">加载中...</span>
                      ) : selectedModelData ? (
                        <>
                          {selectedModelData.chefSlug && (
                            <ModelSelectorLogo provider={selectedModelData.chefSlug} />
                          )}
                          {selectedModelData.name && (
                            <ModelSelectorName>
                              {selectedModelData.name}
                            </ModelSelectorName>
                          )}
                        </>
                      ) : (
                        <span className="text-muted-foreground text-xs">选择模型</span>
                      )}
                    </PromptInputButton>
                  </ModelSelectorTrigger>
                  <ModelSelectorContent>
                    <ModelSelectorInput placeholder="搜索模型..." />
                    <ModelSelectorList>
                      <ModelSelectorEmpty>暂未配置模型</ModelSelectorEmpty>
                      {Array.from(new Set(modelList.map(m => m.chef))).map((chef) => (
                        <ModelSelectorGroup key={chef} heading={chef}>
                          {modelList
                            .filter((m) => m.chef === chef)
                            .map((m) => (
                              <ModelSelectorItem
                                key={m.id}
                                onSelect={() => {
                                  setSelectedModelId(m.id);
                                  setModelSelectorOpen(false);
                                }}
                                value={m.id}
                              >
                                <ModelSelectorLogo provider={m.chefSlug} />
                                <ModelSelectorName>{m.name}</ModelSelectorName>
                                <ModelSelectorLogoGroup>
                                  {m.providers.map((provider) => (
                                    <ModelSelectorLogo
                                      key={provider}
                                      provider={provider}
                                    />
                                  ))}
                                </ModelSelectorLogoGroup>
                                {selectedModelId === m.id ? (
                                  <CheckIcon className="ml-auto size-4" />
                                ) : (
                                  <div className="ml-auto size-4" />
                                )}
                              </ModelSelectorItem>
                            ))}
                        </ModelSelectorGroup>
                      ))}
                    </ModelSelectorList>
                  </ModelSelectorContent>
                </ModelSelector>
              </PromptInputTools>
              <PromptInputSubmit
                disabled={!text.trim() || isStreaming}
                status={isStreaming ? 'streaming' : 'ready'}
              />
            </PromptInputFooter>
          </PromptInput>
        </div>
      </div>
    </div>
  );
}
