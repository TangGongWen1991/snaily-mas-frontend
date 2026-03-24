"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  MessageSquare,
  BookOpen,
  Search,
  Plus,
  Workflow,
  Trash2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useSession } from "@/providers/session-provider"
import { getModeLabel } from "@/lib/session"
import type { AgentMode } from "@/lib/types"
import { toast } from "sonner"

const allRoutes = [
  {
    label: "Chat",
    icon: MessageSquare,
    href: "/chat",
    color: "text-violet-500",
    mode: "basic-agent",
  },
  {
    label: "RAG 知识库",
    icon: BookOpen,
    href: "/rag",
    color: "text-pink-700",
    mode: "rag",
  },
  {
    label: "深度研究",
    icon: Search,
    href: "/deep-research",
    color: "text-emerald-500",
    mode: "deep-research",
  },
  {
    label: "工作流",
    icon: Workflow,
    href: "/workflows",
    color: "text-orange-500",
    mode: "workflow",
  },
]

const sessionTypes: { mode: AgentMode; label: string; icon: React.ElementType; color: string; desc: string }[] = [
  { mode: "basic-agent", label: "基础对话", icon: MessageSquare, color: "text-violet-500", desc: "通用的 AI 对话助手" },
  { mode: "rag", label: "RAG 知识库", icon: BookOpen, color: "text-pink-700", desc: "基于知识库的问答" },
  { mode: "deep-research", label: "深度研究", icon: Search, color: "text-emerald-500", desc: "深入研究主题" },
  { mode: "workflow", label: "工作流", icon: Workflow, color: "text-orange-500", desc: "自动化工作流程" },
]

const defaultModules = ["basic-agent", "rag", "deep-research", "workflow"]

export function AppSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { sessions, createNewSession, switchSession, currentSession, deleteSessionById, getLatestSessionByMode } = useSession()
  const [enabledModules] = useState<string[]>(defaultModules)
  const [loading] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)

  const routes = allRoutes.filter((route) => 
    enabledModules.includes(route.mode)
  )

  const modeToHref: Record<AgentMode, string> = {
    "basic-agent": "/chat",
    "rag": "/rag",
    "workflow": "/workflows",
    "deep-research": "/deep-research",
    "guarded": "/chat",
  }

  const handleNewChat = async (mode: AgentMode) => {
    console.log('handleNewChat called with mode:', mode);
    try {
      console.log('Checking for existing sessions of mode:', mode);
      // 先查找该模式是否有最近会话
      const latestSession = getLatestSessionByMode(mode);
      
      if (latestSession) {
        console.log('Found existing session, switching to:', latestSession.id);
        // 切换到最近会话
        switchSession(latestSession.id);
      } else {
        console.log('No existing session, creating new one...');
        // 没有会话，创建新的
        await createNewSession(mode);
      }
      
      setDialogOpen(false)
      router.push(modeToHref[mode] || "/chat")
    } catch (error) {
      console.error('创建/切换会话失败 - full error:', error);
      const msg = error instanceof Error ? error.message : String(error);
      console.error('Error message:', msg);
      alert(`操作失败: ${msg}\n\n请检查浏览器控制台获取详细信息`);
    }
  }

  return (
    <div className="space-y-4 py-4 flex flex-col h-full bg-background border-r">
      <div className="px-3 py-2 flex-1">
        <div className="space-y-1">
          <div className="flex items-center justify-between mb-4">
            <Link href="/" className="flex items-center">
              <h2 className="text-lg font-semibold tracking-tight">
                Snaily-MAS
              </h2>
            </Link>
          </div>

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button
                className="w-full justify-start"
                variant="outline"
              >
                <Plus className="mr-2 h-4 w-4" />
                新建对话
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>新建对话</DialogTitle>
                <DialogDescription>
                  选择会话类型来开始新的对话
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-3 py-4">
                {sessionTypes.filter((type) => enabledModules.includes(type.mode)).map((type) => (
                  <button
                    key={type.mode}
                    onClick={() => handleNewChat(type.mode)}
                    className="flex items-center p-4 border rounded-lg transition cursor-pointer hover:bg-accent"
                  >
                    <type.icon className={cn("mr-3 h-5 w-5", type.color)} />
                    <div className="text-left">
                      <div className="font-medium">{type.label}</div>
                      <div className="text-sm text-muted-foreground">{type.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </DialogContent>
          </Dialog>

          <Separator className="my-4" />

          <div className="space-y-1">
            {routes.map((route) => (
              <div
                key={route.href}
                onClick={async () => {
                  // 点击路由时自动处理会话
                  await handleNewChat(route.mode);
                }}
                className={cn(
                  "text-sm group flex p-3 w-full justify-start font-medium cursor-pointer hover:bg-accent hover:text-accent-foreground rounded-lg transition",
                  pathname === route.href
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground"
                )}
              >
                <div className="flex items-center flex-1">
                  <route.icon className={cn("h-5 w-5 mr-3", route.color)} />
                  {route.label}
                </div>
              </div>
            ))}
          </div>

          <Separator className="my-4" />

          {/* 会话列表 */}
          <div className="space-y-2">
            <h3 className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              最近会话
            </h3>
            <ScrollArea className="h-[300px]">
              <div className="space-y-1">
                {sessions.slice(0, 10).map((session) => (
                  <div
                    key={session.id}
                    className={cn(
                      "group flex items-center justify-between px-3 py-2 text-sm rounded-lg hover:bg-accent transition",
                      currentSession?.id === session.id
                        ? "bg-accent"
                        : "text-muted-foreground"
                    )}
                  >
                    <button
                      onClick={() => {
                        switchSession(session.id)
                        router.push(modeToHref[session.mode] || "/chat")
                      }}
                      className="flex-1 text-left"
                    >
                      <div className="font-medium truncate">{session.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {getModeLabel(session.mode)} · {session.messageCount} 条消息
                      </div>
                    </button>
                    <button
                      onClick={async (e) => {
                        e.stopPropagation()
                        if (sessions.length <= 1) {
                          toast.warning("至少保留一个会话")
                          return
                        }
                        if (confirm(`确定要删除会话"${session.title}"吗？`)) {
                          try {
                            await deleteSessionById(session.id)
                            toast.success("会话已删除")
                          } catch (error) {
                            toast.error("删除失败")
                          }
                        }
                      }}
                      className={cn(
                        "opacity-0 group-hover:opacity-100 p-1 transition",
                        sessions.length <= 1 ? "opacity-0 cursor-not-allowed" : "hover:text-red-500"
                      )}
                      title={sessions.length <= 1 ? "至少保留一个会话" : "删除会话"}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        </div>
      </div>
    </div>
  )
}

