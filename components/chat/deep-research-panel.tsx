"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";
import { nanoid } from "nanoid";
import { Message, MessageContent } from "@/components/ai-elements/message";
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion";
import { Button } from "@/components/ui/button";
import {
  startDeepResearch,
  getDeepResearchStatus,
  getDeepResearchResult,
} from "@/lib/api-client";
import {
  Brain,
  Search,
  FileText,
  Trash2,
  Copy,
  Loader2,
  User,
  Bot,
} from "lucide-react";

type MessageType = {
  key: string;
  from: "user" | "assistant" | "system";
  versions: {
    id: string;
    content: string;
  }[];
};

type TaskStatus = "idle" | "running" | "completed" | "failed";

const suggestions = [
  "我想看狂飙",
  "推荐一些科幻电影",
  "查询长津湖的导演",
  "北京明天天气怎么样",
];

export function DeepResearchPanel() {
  const [messages, setMessages] = useState<MessageType[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [taskStatus, setTaskStatus] = useState<TaskStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      // cleanup
    };
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const pollTaskStatus = useCallback(
    async (threadId: string) => {
      try {
        const status = await getDeepResearchStatus(threadId);
        setProgress(status.progress);
        setCurrentStep(status.message || status.current_step);

        if (status.status === "completed") {
          setTaskStatus("completed");
          const taskResult = await getDeepResearchResult(threadId);
          const systemMessage: MessageType = {
            key: nanoid(),
            from: "system",
            versions: [
              {
                id: nanoid(),
                content: formatResult(taskResult),
              },
            ],
          };
          setMessages((prev) => [...prev, systemMessage]);
          setIsLoading(false);
        } else if (status.status === "failed") {
          setTaskStatus("failed");
          setIsLoading(false);
          toast.error("任务执行失败");
        }
      } catch (error) {
        console.error("轮询状态失败:", error);
      }
    },
    []
  );

  const formatResult = (result: any): string => {
    let content = "";
    if (result.intent) {
      content += `🎯 识别意图: ${result.intent}\n\n`;
    }
    if (result.intent_type) {
      content += `📋 意图类型: ${result.intent_type}\n\n`;
    }
    if (result.web_search_result) {
      content += `🔍 网络搜索结果:\n${result.web_search_result}\n\n`;
    }
    if (!content) {
      content = "任务已完成，但没有返回结果。";
    }
    return content;
  };

  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();
      if (!input.trim() || isLoading) return;

      const userMessage: MessageType = {
        key: nanoid(),
        from: "user",
        versions: [{ id: nanoid(), content: input.trim() }],
      };
      setMessages((prev) => [...prev, userMessage]);
      setInput("");
      setIsLoading(true);
      setTaskStatus("running");

      try {
        const threadId = `deep_${nanoid().slice(0, 8)}`;
        const response = await startDeepResearch({
          query: input.trim(),
          threadId,
          researchDepth: "standard",
          enableWebSearch: true,
          enableDocAnalysis: false,
        });

        if (response.status === "success") {
          toast.success("任务已启动：" + response.message);
          pollTaskStatus(threadId);
        } else {
          throw new Error(response.message || "启动失败");
        }
      } catch (error: any) {
        console.error("提交失败:", error);
        setIsLoading(false);
        setTaskStatus("failed");
        toast.error(error.message || "提交失败，请重试");

        const errorMessage: MessageType = {
          key: nanoid(),
          from: "system",
          versions: [
            {
              id: nanoid(),
              content: `❌ 错误: ${error.message || "未知错误"}`,
            },
          ],
        };
        setMessages((prev) => [...prev, errorMessage]);
      }
    },
    [input, isLoading, pollTaskStatus]
  );

  const handleClear = useCallback(() => {
    setMessages([]);
    setProgress(0);
    setCurrentStep("");
    setTaskStatus("idle");
  }, []);

  const handleCopy = useCallback((content: string) => {
    navigator.clipboard.writeText(content);
    toast.success("已复制到剪贴板");
  }, []);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <div className="flex items-center gap-2">
          <Brain className="h-5 w-5 text-emerald-500" />
          <h2 className="font-semibold">深度思考</h2>
        </div>
        <div className="flex items-center gap-2">
          {taskStatus === "running" && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{currentStep || "处理中..."}</span>
              <span className="text-xs">({progress}%)</span>
            </div>
          )}
          <Button variant="ghost" size="sm" onClick={handleClear}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {taskStatus === "running" && (
        <div className="px-4 py-2 border-b bg-muted/30">
          <div className="flex items-center gap-2">
            <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="text-xs text-muted-foreground">{progress}%</span>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-auto p-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-8">
            <Brain className="h-16 w-16 text-emerald-500 mb-4" />
            <h3 className="text-xl font-semibold mb-2">深度研究助手</h3>
            <p className="text-muted-foreground mb-6 max-w-md">
              基于多智能体协作的深度思考系统，可以分析用户意图、搜索网络资源，提供精准的媒体推荐
            </p>
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">试试这样问：</p>
              <Suggestions>
                {suggestions.map((s) => (
                  <Suggestion
                    key={s}
                    suggestion={s}
                    onClick={() => {
                      setInput(s);
                    }}
                  >
                    {s}
                  </Suggestion>
                ))}
              </Suggestions>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => (
              <div
                key={message.key}
                className={`flex gap-3 ${
                  message.from === "user" ? "flex-row-reverse" : ""
                }`}
              >
                <div className="flex-shrink-0">
                  {message.from === "user" ? (
                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                      <User className="h-4 w-4 text-primary-foreground" />
                    </div>
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center">
                      <Bot className="h-4 w-4 text-white" />
                    </div>
                  )}
                </div>
                <div
                  className={`flex-1 max-w-[80%] rounded-lg p-3 ${
                    message.from === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted"
                  }`}
                >
                  <div className="whitespace-pre-wrap">
                    {message.versions[0].content}
                  </div>
                  <button
                    onClick={() => handleCopy(message.versions[0].content)}
                    className="mt-2 text-xs opacity-50 hover:opacity-100"
                  >
                    复制
                  </button>
                </div>
              </div>
            ))}
            {isLoading && taskStatus === "running" && (
              <div className="flex gap-3">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center">
                    <Bot className="h-4 w-4 text-white" />
                  </div>
                </div>
                <div className="bg-muted rounded-lg p-3">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      <div className="border-t p-4">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder="输入你的问题..."
            disabled={isLoading}
            className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <div className="flex gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setInput("我想看狂飙")}
              disabled={isLoading}
            >
              <Search className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setInput("北京明天天气怎么样")}
              disabled={isLoading}
            >
              <FileText className="h-4 w-4" />
            </Button>
            <Button type="submit" disabled={!input.trim() || isLoading}>
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "发送"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
