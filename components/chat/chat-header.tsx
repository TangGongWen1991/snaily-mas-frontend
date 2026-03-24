"use client"

import { AgentMode } from "@/lib/types"
import { ChatModeSelector } from "./chat-mode-selector"
import { Button } from "@/components/ui/button"
import { Settings, Bug, Bot, Info } from "lucide-react"
import { ModelSelector } from "@/components/ai-elements/model-selector"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

interface ChatHeaderProps {
  mode: AgentMode
  onModeChange: (mode: AgentMode) => void
  onDebugToggle?: () => void
  showDebug?: boolean
  useAgent?: boolean
  onUseAgentChange?: (useAgent: boolean) => void
}

export function ChatHeader({ 
  mode, 
  onModeChange, 
  onDebugToggle,
  showDebug = false,
  useAgent = true,
  onUseAgentChange,
}: ChatHeaderProps) {
  const showAgentToggle = mode === "rag"
  
  return (
    <div className="flex items-center justify-between px-4 py-3 border-b bg-background/95 backdrop-blur">
      <div className="flex items-center gap-4">
        <ChatModeSelector value={mode} onChange={onModeChange} />
        {showAgentToggle && onUseAgentChange && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-muted/50 cursor-help">
                  <Bot className="h-4 w-4" />
                  <Switch
                    id="agent-mode"
                    checked={useAgent}
                    onCheckedChange={onUseAgentChange}
                  />
                  <Label htmlFor="agent-mode" className="text-sm cursor-pointer">
                    {useAgent ? "RAG Agent" : "普通 RAG"}
                  </Label>
                  <Info className="h-4 w-4 text-muted-foreground" />
                </div>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <p>知识库需要在 RAG Flow 控制台中预先创建和配置</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
        <ModelSelector />
      </div>

      <div className="flex items-center gap-2">
        {onDebugToggle && (
          <Button
            variant={showDebug ? "default" : "ghost"}
            size="icon"
            onClick={onDebugToggle}
            title="调试面板"
          >
            <Bug className="h-4 w-4" />
          </Button>
        )}
        <Button variant="ghost" size="icon" title="设置">
          <Settings className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

