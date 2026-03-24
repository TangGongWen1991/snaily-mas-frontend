"use client"

import { useState, useRef, useEffect } from "react"
import { AppLayout } from "@/components/layout/app-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { 
  Send, 
  Database, 
  FileText, 
  Loader2, 
  ChevronDown, 
  ChevronUp,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Bot
} from "lucide-react"
import { ragflowQuery, ragflowHealthCheck, getRagflowMyDatasets, queryRag, addSessionMessage, getSessionWithMessages } from "@/lib/api-client"
import { useSession } from "@/providers/session-provider"
import { cn } from "@/lib/utils"
import { motion, AnimatePresence } from "motion/react"
import ReactMarkdown from "react-markdown"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"

// 消息类型
interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  sources?: Array<{
    documentName: string
    score: number
    content: string
  }>
  timestamp: Date
}

// 知识库类型
interface Dataset {
  id: string
  name: string
  description: string
  tenant_id: number
}

export default function RagPage() {
  const { currentSession, updateCurrentSession, loadingHistory, setLoadingHistory } = useSession()
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [datasets, setDatasets] = useState<Dataset[]>([])
  const [selectedDatasets, setSelectedDatasets] = useState<string[]>([])
  const [showDatasets, setShowDatasets] = useState(false)
  const [healthStatus, setHealthStatus] = useState<{status: string; message?: string} | null>(null)
  const [expandedSources, setExpandedSources] = useState<string[]>([])
  const [useAgent, setUseAgent] = useState(true)
  const [loading, setLoading] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetchDatasets()
    setTimeout(() => checkHealth(), 100)
  }, [])

  // 加载会话历史
  useEffect(() => {
    const loadHistory = async () => {
      if (!currentSession?.id) return
      
      setLoadingHistory(true)
      try {
        const data = await getSessionWithMessages(currentSession.id)
        if (data.messages && data.messages.length > 0) {
          const loadedMessages: Message[] = data.messages.map((msg: any) => ({
            id: `msg-${msg.id}`,
            role: msg.role as 'user' | 'assistant',
            content: msg.content,
            sources: msg.extra_data?.sources || undefined,
            timestamp: new Date(msg.created_at),
          }))
          setMessages(loadedMessages)
        } else {
          setMessages([])
        }
      } catch (error) {
        console.error('加载RAG会话历史失败:', error)
        setMessages([])
      } finally {
        setLoadingHistory(false)
      }
    }
    
    loadHistory()
  }, [currentSession?.id])

  async function fetchDatasets() {
    setLoading(true)
    try {
      const data = await getRagflowMyDatasets()
      setDatasets(data)
    } catch (error) {
      console.error("获取知识库列表失败:", error)
    } finally {
      setLoading(false)
    }
  }

  async function checkHealth() {
    try {
      const status = await ragflowHealthCheck()
      setHealthStatus(status)
    } catch (error) {
      setHealthStatus({ status: "error", message: "无法连接到 RAG Flow 服务" })
    }
  }

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // 保存消息到会话
  useEffect(() => {
    const saveMessages = async () => {
      // 加载历史时不保存，跳过
      if (loadingHistory || !currentSession || messages.length === 0) return
      
      // 获取后端当前消息数，只有当本地消息比后端多时才保存新的
      try {
        const sessionData = await getSessionWithMessages(currentSession.id);
        const backendMessageCount = sessionData.messages?.length || 0;
        
        // 如果后端消息数已经 >= 本地消息数，说明已经保存过了，跳过
        if (backendMessageCount >= messages.length) {
          console.log('[DEBUG] RAG: Messages already saved, skipping. Backend:', backendMessageCount, 'Local:', messages.length);
          return;
        }
        
        // 保存最后一条用户消息和助手回复
        const lastUserIndex = messages.findLastIndex(m => m.role === 'user')
        const lastAssistantIndex = messages.findLastIndex(m => m.role === 'assistant')
        
        if (lastUserIndex === -1) return
        
        // 保存用户消息
        await addSessionMessage(currentSession.id, {
          role: 'user',
          content: messages[lastUserIndex].content,
        })
        
        // 保存助手回复（如果有）
        if (lastAssistantIndex !== -1 && lastAssistantIndex > lastUserIndex) {
          await addSessionMessage(currentSession.id, {
            role: 'assistant',
            content: messages[lastAssistantIndex].content,
            extra_data: messages[lastAssistantIndex].sources ? { sources: messages[lastAssistantIndex].sources } : undefined,
          })
          
          // 更新会话的消息数和标题
          const newCount = backendMessageCount + 2
          const firstUserMsg = messages.find(m => m.role === 'user')
          await updateCurrentSession({
            messageCount: newCount,
            title: firstUserMsg?.content?.slice(0, 50) || currentSession.title,
          })
        }
      } catch (error) {
        console.error('保存RAG消息失败:', error)
      }
    }
    
    // 在消息变化后保存
    if (messages.length >= 2 && !isLoading && !loadingHistory) {
      saveMessages()
    }
  }, [messages, isLoading, loadingHistory])

  const handleSend = async () => {
    if (!input.trim() || isLoading) return
    if (selectedDatasets.length === 0) {
      alert("请至少选择一个知识库")
      return
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setIsLoading(true)

    try {
      let response
      
      if (useAgent) {
        const response = await ragflowQuery({
          query: userMessage.content,
          datasetIds: selectedDatasets,
          topK: 5,
          returnSources: true,
          useAgent: true,
        })
        
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: response.answer,
          sources: response.retrievedDocuments,
          timestamp: new Date(),
        }
        
        setMessages((prev) => [...prev, assistantMessage])
      } else {
        response = await ragflowQuery({
          query: userMessage.content,
          datasetIds: selectedDatasets,
          topK: 5,
          returnSources: true,
          useAgent: false,
        })
        
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: response.answer,
          sources: response.retrievedDocuments,
          timestamp: new Date(),
        }
        
        setMessages((prev) => [...prev, assistantMessage])
      }
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "抱歉，检索过程中出现错误。请检查 RAG Flow 服务是否正常运行。",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const toggleDataset = (datasetId: string) => {
    setSelectedDatasets((prev) =>
      prev.includes(datasetId)
        ? prev.filter((id) => id !== datasetId)
        : [...prev, datasetId]
    )
  }

  const toggleSourceExpansion = (messageId: string) => {
    setExpandedSources((prev) =>
      prev.includes(messageId)
        ? prev.filter((id) => id !== messageId)
        : [...prev, messageId]
    )
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <AppLayout>
      <div className="flex h-[calc(100vh-4rem)]">
        {/* 左侧：知识库选择 */}
        <div className="w-80 border-r bg-muted/30 flex flex-col">
          <div className="p-4 border-b">
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              <h2 className="font-semibold">知识库</h2>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              选择要检索的知识库
            </p>
          </div>

          {/* 健康状态 */}
          <div className="px-4 py-2">
            <div
              className={cn(
                "flex items-center gap-2 text-xs px-2 py-1 rounded",
                healthStatus?.status === "healthy"
                  ? "bg-green-100 text-green-700"
                  : healthStatus?.status === "disabled"
                  ? "bg-yellow-100 text-yellow-700"
                  : "bg-red-100 text-red-700"
              )}
            >
              {healthStatus?.status === "healthy" ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : (
                <AlertCircle className="h-3 w-3" />
              )}
              <span>
                {healthStatus?.status === "healthy"
                  ? "RAG Flow 已连接"
                  : healthStatus?.status === "disabled"
                  ? "RAG Flow 未启用"
                  : "RAG Flow 连接失败"}
              </span>
            </div>
          </div>

          {/* 知识库列表 */}
          <ScrollArea className="flex-1 p-4">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
              </div>
            ) : datasets.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted-foreground">
                暂无知识库
              </div>
            ) : (
            <div className="space-y-2">
              {datasets.map((dataset) => (
                <Card
                  key={dataset.id}
                  className={cn(
                    "cursor-pointer transition-all hover:shadow-md",
                    selectedDatasets.includes(dataset.id)
                      ? "border-primary bg-primary/5"
                      : "border-transparent"
                  )}
                  onClick={() => toggleDataset(dataset.id)}
                >
                  <CardContent className="p-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={cn(
                          "mt-0.5 h-4 w-4 rounded border flex items-center justify-center",
                          selectedDatasets.includes(dataset.id)
                            ? "bg-primary border-primary"
                            : "border-muted-foreground"
                        )}
                      >
                        {selectedDatasets.includes(dataset.id) && (
                          <CheckCircle2 className="h-3 w-3 text-primary-foreground" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">
                          {dataset.name}
                        </p>
                        {dataset.description && (
                          <p className="text-xs text-muted-foreground truncate">
                            {dataset.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            )}

            <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-xs text-blue-700">
                <strong>提示：</strong>
                知识库需要在 RAG Flow 控制台中预先创建和配置。
              </p>
            </div>

            {/* Agent 模式开关 */}
            <div className="mt-4 p-4 border rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bot className="h-4 w-4" />
                  <Label htmlFor="rag-agent-mode" className="text-sm">
                    RAG Flow Agent
                  </Label>
                </div>
                <Switch
                  id="rag-agent-mode"
                  checked={useAgent}
                  onCheckedChange={setUseAgent}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                {useAgent ? "智能问答：基于检索内容生成回答" : "直接检索：返回检索到的文档"}
              </p>
            </div>
          </ScrollArea>

          {/* 已选择统计 */}
          <div className="p-4 border-t bg-muted/50">
            <p className="text-sm text-muted-foreground">
              已选择 <strong>{selectedDatasets.length}</strong> 个知识库
            </p>
          </div>
        </div>

        {/* 右侧：问答界面 */}
        <div className="flex-1 flex flex-col bg-background overflow-hidden">
          {/* 头部 */}
          <div className="h-14 border-b flex items-center justify-between px-6 shrink-0">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-primary" />
              <h1 className="font-semibold">RAG 知识库问答</h1>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setMessages([])}
                disabled={messages.length === 0}
              >
                清空对话
              </Button>
            </div>
          </div>

          {/* 消息列表 */}
          <ScrollArea className="flex-1 min-h-0">
            <div className="p-6">
              {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <BookOpen className="h-8 w-8 text-primary" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">开始 RAG 问答</h3>
                  <p className="text-muted-foreground text-sm mt-1">
                    选择左侧知识库，然后输入问题进行检索
                  </p>
                </div>
                <div className="flex gap-2">
                  {["什么是机器学习？", "如何部署服务？", "API 文档在哪里？"].map(
                    (example) => (
                      <Button
                        key={example}
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setInput(example)
                          inputRef.current?.focus()
                        }}
                      >
                        {example}
                      </Button>
                    )
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-6 max-w-3xl mx-auto">
                {messages.map((message) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      "flex gap-4",
                      message.role === "user" ? "flex-row-reverse" : ""
                    )}
                  >
                    {/* 头像 */}
                    <div
                      className={cn(
                        "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                        message.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted"
                      )}
                    >
                      {message.role === "user" ? (
                        <span className="text-sm font-medium">我</span>
                      ) : (
                        <BookOpen className="h-4 w-4" />
                      )}
                    </div>

                    {/* 消息内容 */}
                    <div
                      className={cn(
                        "flex-1 space-y-2",
                        message.role === "user" ? "text-right" : ""
                      )}
                    >
                      <div
                        className={cn(
                          "inline-block rounded-lg px-4 py-2 text-left",
                          message.role === "user"
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted"
                        )}
                      >
                        {message.role === "assistant" ? (
                          <ReactMarkdown className="prose prose-sm dark:prose-invert max-w-none">
                            {message.content}
                          </ReactMarkdown>
                        ) : (
                          <p>{message.content}</p>
                        )}
                      </div>

                      {/* 来源展示 */}
                      {message.role === "assistant" &&
                        message.sources &&
                        message.sources.length > 0 && (
                          <div className="mt-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-xs h-7"
                              onClick={() => toggleSourceExpansion(message.id)}
                            >
                              <FileText className="h-3 w-3 mr-1" />
                              来源 ({message.sources.length})
                              {expandedSources.includes(message.id) ? (
                                <ChevronUp className="h-3 w-3 ml-1" />
                              ) : (
                                <ChevronDown className="h-3 w-3 ml-1" />
                              )}
                            </Button>

                            <AnimatePresence>
                              {expandedSources.includes(message.id) && (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: "auto", opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  className="overflow-hidden"
                                >
                                  <Card className="mt-2 bg-muted/30 border-dashed">
                                    <CardContent className="p-3 space-y-2">
                                      {message.sources.map((source, idx) => (
                                        <div
                                          key={idx}
                                          className="text-xs space-y-1"
                                        >
                                          <div className="flex items-center gap-2">
                                            <Badge variant="secondary" className="text-[10px]">
                                              {source.documentName}
                                            </Badge>
                                            <span className="text-muted-foreground">
                                              相似度: {(source.score * 100).toFixed(1)}%
                                            </span>
                                          </div>
                                          <p className="text-muted-foreground line-clamp-2">
                                            {source.content}
                                          </p>
                                        </div>
                                      ))}
                                    </CardContent>
                                  </Card>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        )}

                      <p className="text-xs text-muted-foreground">
                        {message.timestamp.toLocaleTimeString()}
                      </p>
                    </div>
                  </motion.div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            )}
            </div>
          </ScrollArea>

          {/* 输入区域 */}
          <div className="p-4 border-t bg-muted/30">
            <div className="max-w-3xl mx-auto">
              <div className="flex items-end gap-2">
                <div className="flex-1 relative">
                  <Input
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={
                      selectedDatasets.length === 0
                        ? "请先选择知识库"
                        : "输入问题进行检索..."
                    }
                    disabled={isLoading || selectedDatasets.length === 0}
                    className="min-h-[56px] resize-none pr-12"
                  />
                </div>
                <Button
                  onClick={handleSend}
                  disabled={
                    isLoading || !input.trim() || selectedDatasets.length === 0
                  }
                  size="icon"
                  className="h-14 w-14 shrink-0"
                >
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Send className="h-5 w-5" />
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-2 text-center">
                基于 RAG Flow 知识库检索 · 支持多知识库同时检索
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
