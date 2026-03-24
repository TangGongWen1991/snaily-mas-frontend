"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import { Database, Key, Bell, Save, Loader2 } from "lucide-react"
import { getSystemConfig, updateSystemConfig } from "@/lib/api-client-admin"

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [config, setConfig] = useState<any>(null)

  // 加载系统配置
  useEffect(() => {
    const loadConfig = async () => {
      setLoading(true)
      try {
        const data = await getSystemConfig()
        setConfig(data)
      } catch (error: any) {
        toast.error(error.message || "加载配置失败")
      } finally {
        setLoading(false)
      }
    }
    loadConfig()
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      await updateSystemConfig({
        max_users_per_tenant: config.max_users_per_tenant,
        max_groups_per_tenant: config.max_groups_per_tenant,
        max_roles_per_tenant: config.max_roles_per_tenant,
        max_knowledge_bases_per_tenant: config.max_knowledge_bases_per_tenant,
        enable_registration: config.enable_registration,
        enable_guest_chat: config.enable_guest_chat,
        enable_email_notifications: config.enable_email_notifications,
        enable_audit_log: config.enable_audit_log,
        default_llm_provider: config.default_llm_provider,
        default_llm_model: config.default_llm_model,
        default_llm_temperature: config.default_llm_temperature,
        default_asr_provider: config.default_asr_provider,
        default_asr_model: config.default_asr_model,
      })
      toast.success("系统配置已保存")
    } catch (error: any) {
      toast.error(error.message || "保存失败")
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-6">系统设置</h1>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </div>
    )
  }

  if (!config) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-6">系统设置</h1>
        <div className="text-center text-muted-foreground">
          加载配置失败
        </div>
      </div>
    )
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">系统设置</h1>

      <div className="grid gap-6 max-w-3xl">
        {/* 数据库配置 - 只读 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              数据库配置
            </CardTitle>
            <CardDescription>当前数据库连接信息（只读）</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>数据库类型</Label>
                <Input value={config.database_type} disabled />
              </div>
              <div className="space-y-2">
                <Label>数据库名</Label>
                <Input value={config.database_name} disabled />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* JWT 配置 - 只读 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Key className="h-5 w-5" />
              JWT 配置
            </CardTitle>
            <CardDescription>JWT 认证配置信息（只读）</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>算法</Label>
                <Input value={config.jwt_algorithm} disabled />
              </div>
              <div className="space-y-2">
                <Label>令牌有效期（分钟）</Label>
                <Input value={config.jwt_expiry_minutes} disabled />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 租户配额限制 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              租户配额限制
            </CardTitle>
            <CardDescription>每个租户的资源限制</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>最大用户数</Label>
                <Input
                  type="number"
                  value={config.max_users_per_tenant}
                  onChange={(e) => setConfig({ ...config, max_users_per_tenant: parseInt(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>最大分组数</Label>
                <Input
                  type="number"
                  value={config.max_groups_per_tenant}
                  onChange={(e) => setConfig({ ...config, max_groups_per_tenant: parseInt(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>最大角色数</Label>
                <Input
                  type="number"
                  value={config.max_roles_per_tenant}
                  onChange={(e) => setConfig({ ...config, max_roles_per_tenant: parseInt(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>最大知识库数</Label>
                <Input
                  type="number"
                  value={config.max_knowledge_bases_per_tenant}
                  onChange={(e) => setConfig({ ...config, max_knowledge_bases_per_tenant: parseInt(e.target.value) })}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 功能开关 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              功能开关
            </CardTitle>
            <CardDescription>系统功能启用/禁用配置</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">用户注册</div>
                <div className="text-sm text-muted-foreground">允许新用户注册</div>
              </div>
              <Switch
                checked={config.enable_registration}
                onCheckedChange={(checked) => setConfig({ ...config, enable_registration: checked })}
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">访客聊天</div>
                <div className="text-sm text-muted-foreground">允许未登录用户聊天</div>
              </div>
              <Switch
                checked={config.enable_guest_chat}
                onCheckedChange={(checked) => setConfig({ ...config, enable_guest_chat: checked })}
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">邮件通知</div>
                <div className="text-sm text-muted-foreground">启用邮件通知功能</div>
              </div>
              <Switch
                checked={config.enable_email_notifications}
                onCheckedChange={(checked) => setConfig({ ...config, enable_email_notifications: checked })}
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">审计日志</div>
                <div className="text-sm text-muted-foreground">记录操作日志</div>
              </div>
              <Switch
                checked={config.enable_audit_log}
                onCheckedChange={(checked) => setConfig({ ...config, enable_audit_log: checked })}
              />
            </div>
          </CardContent>
        </Card>

        {/* 默认模型配置 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              默认模型配置
            </CardTitle>
            <CardDescription>系统默认的 LLM 和 ASR 模型配置（租户可覆盖）</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>LLM 提供商</Label>
                <select
                  className="w-full h-10 px-3 rounded-md border border-input bg-background"
                  value={config.default_llm_provider}
                  onChange={(e) => setConfig({ ...config, default_llm_provider: e.target.value })}
                >
                  <option value="openai">OpenAI</option>
                  <option value="ollama">Ollama</option>
                  <option value="vllm">vLLM</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label>LLM 模型</Label>
                <Input
                  value={config.default_llm_model}
                  onChange={(e) => setConfig({ ...config, default_llm_model: e.target.value })}
                  placeholder="gpt-4o / qwen3:14b"
                />
              </div>
              <div className="space-y-2">
                <Label>LLM Temperature</Label>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  max="2"
                  value={config.default_llm_temperature}
                  onChange={(e) => setConfig({ ...config, default_llm_temperature: parseFloat(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>ASR 提供商</Label>
                <select
                  className="w-full h-10 px-3 rounded-md border border-input bg-background"
                  value={config.default_asr_provider}
                  onChange={(e) => setConfig({ ...config, default_asr_provider: e.target.value })}
                >
                  <option value="openai">OpenAI Whisper</option>
                  <option value="azure">Azure Speech</option>
                  <option value="custom">自定义</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label>ASR 模型</Label>
                <Input
                  value={config.default_asr_model}
                  onChange={(e) => setConfig({ ...config, default_asr_model: e.target.value })}
                  placeholder="whisper-1"
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              提示：此配置为系统默认值，租户可在租户管理中覆盖为自己专属配置
            </p>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button onClick={handleSave} disabled={saving} className="gap-2">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? "保存中..." : "保存设置"}
          </Button>
        </div>
      </div>
    </div>
  )
}
