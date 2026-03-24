"use client"

import { useState, useEffect } from "react"
import { getTenants, createTenant, updateTenant, deleteTenant } from "@/lib/api-client-admin"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { Plus, Edit, Trash2, RefreshCw, Building2 } from "lucide-react"

type LLMConfig = {
  provider: "openai" | "ollama" | "vllm"
  api_key?: string
  base_url?: string
  model?: string
  temperature?: number
  max_tokens?: number
}

type ASRConfig = {
  provider: "openai" | "azure" | "custom"
  api_key?: string
  base_url?: string
  model?: string
}

type Tenant = {
  id: number
  name: string
  code: string
  description: string | null
  status: string
  max_users: number
  max_groups: number
  max_roles: number
  enabled_modules: string[]
  max_knowledge_bases: number
  max_concurrent_chats: number
  ragflow_api_key: string | null
  ragflow_base_url: string | null
  wechat_appid: string | null
  wechat_secret: string | null
  llm_config: LLMConfig | null
  asr_config: ASRConfig | null
  contact_name: string | null
  contact_email: string | null
  contact_phone: string | null
  created_at: string
  updated_at: string | null
  expires_at: string | null
}

export default function AdminTenantsPage() {
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    description: "",
    max_users: 100,
    max_groups: 20,
    max_roles: 10,
    enabled_modules: ["basic-agent", "rag"],
    max_knowledge_bases: 5,
    max_concurrent_chats: 10,
    ragflow_api_key: "",
    wechat_appid: "",
    wechat_secret: "",
    contact_name: "",
    contact_email: "",
    contact_phone: "",
    admin_username: "",
    admin_password: "",
    // LLM 配置
    llm_provider: "openai",
    llm_api_key: "",
    llm_base_url: "https://api.openai.com/v1",
    llm_model: "gpt-4o",
    llm_temperature: 0.7,
    // ASR 配置
    asr_provider: "openai",
    asr_api_key: "",
    asr_base_url: "https://api.openai.com/v1",
    asr_model: "whisper-1",
  })

  const fetchTenants = async () => {
    try {
      setLoading(true)
      const data = await getTenants(0, 100)
      setTenants(data)
    } catch (error: any) {
      console.error("获取租户列表失败:", error)
      toast.error(error.message || "获取租户列表失败")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTenants()
  }, [])

  const handleCreate = async () => {
    // 验证管理员账号
    if (!formData.admin_username || !formData.admin_password) {
      toast.error("请填写管理员用户名和密码")
      return
    }
    if (formData.admin_password.length < 6) {
      toast.error("管理员密码至少需要6位")
      return
    }
    try {
      const tenantData = {
        name: formData.name,
        code: formData.code,
        description: formData.description || undefined,
        max_users: formData.max_users,
        max_groups: formData.max_groups,
        max_roles: formData.max_roles,
        enabled_modules: formData.enabled_modules,
        max_knowledge_bases: formData.max_knowledge_bases,
        max_concurrent_chats: formData.max_concurrent_chats,
        ragflow_api_key: formData.ragflow_api_key || undefined,
        wechat_appid: formData.wechat_appid || undefined,
        wechat_secret: formData.wechat_secret || undefined,
        contact_name: formData.contact_name || undefined,
        contact_email: formData.contact_email || undefined,
        contact_phone: formData.contact_phone || undefined,
        admin_username: formData.admin_username,
        admin_password: formData.admin_password,
        llm_config: formData.llm_api_key ? {
          provider: formData.llm_provider,
          api_key: formData.llm_api_key,
          base_url: formData.llm_base_url,
          model: formData.llm_model,
          temperature: formData.llm_temperature,
        } : undefined,
        asr_config: formData.asr_api_key ? {
          provider: formData.asr_provider,
          api_key: formData.asr_api_key,
          base_url: formData.asr_base_url,
          model: formData.asr_model,
        } : undefined,
      }
      await createTenant(tenantData)
      toast.success(`租户创建成功！管理员账号: ${formData.admin_username}`)
      setShowAddDialog(false)
      resetForm()
      fetchTenants()
    } catch (error: any) {
      toast.error(error.message || "创建失败")
    }
  }

  const handleUpdate = async () => {
    if (!editingTenant) return
    try {
      await updateTenant(editingTenant.id, {
        name: formData.name,
        description: formData.description,
        max_users: formData.max_users,
        max_groups: formData.max_groups,
        max_roles: formData.max_roles,
        ragflow_api_key: formData.ragflow_api_key || null,
        wechat_appid: formData.wechat_appid || null,
        wechat_secret: formData.wechat_secret || null,
        llm_config: formData.llm_api_key ? {
          provider: formData.llm_provider,
          api_key: formData.llm_api_key,
          base_url: formData.llm_base_url,
          model: formData.llm_model,
          temperature: formData.llm_temperature,
        } : null,
        asr_config: formData.asr_api_key ? {
          provider: formData.asr_provider,
          api_key: formData.asr_api_key,
          base_url: formData.asr_base_url,
          model: formData.asr_model,
        } : null,
      })
      toast.success("租户更新成功")
      setShowEditDialog(false)
      setEditingTenant(null)
      fetchTenants()
    } catch (error: any) {
      toast.error(error.message || "更新失败")
    }
  }

  const handleDelete = async (tenantId: number, tenantName: string) => {
    if (!confirm(`确定要删除租户 "${tenantName}" 吗？此操作不可恢复！`)) return
    
    try {
      await deleteTenant(tenantId)
      toast.success("租户已删除")
      fetchTenants()
    } catch (error: any) {
      toast.error(error.message || "删除失败")
    }
  }

  const openEditDialog = (tenant: Tenant) => {
    setEditingTenant(tenant)
    setFormData({
      name: tenant.name,
      code: tenant.code,
      description: tenant.description || "",
      max_users: tenant.max_users,
      max_groups: tenant.max_groups,
      max_roles: tenant.max_roles,
      enabled_modules: tenant.enabled_modules || ["basic-agent", "rag"],
      max_knowledge_bases: tenant.max_knowledge_bases || 5,
      max_concurrent_chats: tenant.max_concurrent_chats || 10,
      ragflow_api_key: tenant.ragflow_api_key || "",
      wechat_appid: tenant.wechat_appid || "",
      wechat_secret: tenant.wechat_secret || "",
      contact_name: tenant.contact_name || "",
      contact_email: tenant.contact_email || "",
      contact_phone: tenant.contact_phone || "",
      admin_username: "",
      admin_password: "",
      llm_provider: tenant.llm_config?.provider || "openai",
      llm_api_key: tenant.llm_config?.api_key || "",
      llm_base_url: tenant.llm_config?.base_url || "https://api.openai.com/v1",
      llm_model: tenant.llm_config?.model || "gpt-4o",
      llm_temperature: tenant.llm_config?.temperature || 0.7,
      asr_provider: tenant.asr_config?.provider || "openai",
      asr_api_key: tenant.asr_config?.api_key || "",
      asr_base_url: tenant.asr_config?.base_url || "https://api.openai.com/v1",
      asr_model: tenant.asr_config?.model || "whisper-1",
    })
    setShowEditDialog(true)
  }

  const resetForm = () => {
    setFormData({
      name: "",
      code: "",
      description: "",
      max_users: 100,
      max_groups: 20,
      max_roles: 10,
      enabled_modules: ["basic-agent", "rag"],
      max_knowledge_bases: 5,
      max_concurrent_chats: 10,
      ragflow_api_key: "",
      wechat_appid: "",
      wechat_secret: "",
      contact_name: "",
      contact_email: "",
      contact_phone: "",
      admin_username: "",
      admin_password: "",
      llm_provider: "openai",
      llm_api_key: "",
      llm_base_url: "https://api.openai.com/v1",
      llm_model: "gpt-4o",
      llm_temperature: 0.7,
      asr_provider: "openai",
      asr_api_key: "",
      asr_base_url: "https://api.openai.com/v1",
      asr_model: "whisper-1",
    })
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-green-500">正常</Badge>
      case "inactive":
        return <Badge variant="secondary">未激活</Badge>
      case "suspended":
        return <Badge variant="destructive">已暂停</Badge>
      case "expired":
        return <Badge variant="outline">已过期</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">租户管理</h1>
          <p className="text-sm text-muted-foreground mt-1">
            管理系统租户（仅超级管理员可见）
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchTenants}>
            <RefreshCw className="h-4 w-4 mr-2" />
            刷新
          </Button>
          <Button onClick={() => { resetForm(); setShowAddDialog(true); }}>
            <Plus className="h-4 w-4 mr-2" />
            创建租户
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            租户列表
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">加载中...</div>
          ) : tenants.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              暂无租户数据
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>名称</TableHead>
                  <TableHead>代码</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>配额</TableHead>
                  <TableHead>联系人</TableHead>
                  <TableHead>创建时间</TableHead>
                  <TableHead>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tenants.map((tenant) => (
                  <TableRow key={tenant.id}>
                    <TableCell>{tenant.id}</TableCell>
                    <TableCell className="font-medium">{tenant.name}</TableCell>
                    <TableCell>
                      <code className="text-sm bg-slate-100 px-2 py-1 rounded">
                        {tenant.code}
                      </code>
                    </TableCell>
                    <TableCell>{getStatusBadge(tenant.status)}</TableCell>
                    <TableCell>
                      <div className="text-xs text-muted-foreground">
                        用户: {tenant.max_users}<br />
                        分组: {tenant.max_groups}<br />
                        角色: {tenant.max_roles}
                      </div>
                    </TableCell>
                    <TableCell>
                      {tenant.contact_name || "-"}
                      {tenant.contact_email && (
                        <div className="text-xs text-muted-foreground">
                          {tenant.contact_email}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      {new Date(tenant.created_at).toLocaleDateString("zh-CN")}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => openEditDialog(tenant)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        {tenant.code !== "default" && (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-red-500"
                            onClick={() => handleDelete(tenant.id, tenant.name)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* 创建租户对话框 */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>创建租户</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">租户名称 *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="请输入租户名称"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="code">租户代码 *</Label>
                <Input
                  id="code"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  placeholder="小写字母、数字、下划线"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">描述</Label>
              <Input
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="租户描述（可选）"
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="max_users">最大用户数</Label>
                <Input
                  id="max_users"
                  type="number"
                  value={String(formData.max_users || '')}
                  onChange={(e) => setFormData({ ...formData, max_users: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="max_groups">最大分组数</Label>
                <Input
                  id="max_groups"
                  type="number"
                  value={String(formData.max_groups || '')}
                  onChange={(e) => setFormData({ ...formData, max_groups: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="max_roles">最大角色数</Label>
                <Input
                  id="max_roles"
                  type="number"
                  value={String(formData.max_roles || '')}
                  onChange={(e) => setFormData({ ...formData, max_roles: parseInt(e.target.value) || 0 })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ragflow_api_key">RAG Flow API Key</Label>
              <Input
                id="ragflow_api_key"
                type="password"
                value={formData.ragflow_api_key}
                onChange={(e) => setFormData({ ...formData, ragflow_api_key: e.target.value })}
                placeholder="留空使用全局配置"
              />
              <p className="text-xs text-muted-foreground">
                租户专属的 RAG Flow API Key，留空则使用系统全局配置
              </p>
            </div>
            {/* 微信小程序配置 */}
            <div className="border-t pt-4 mt-4">
              <h3 className="text-sm font-medium mb-3">微信小程序配置</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="wechat_appid">微信小程序 AppID</Label>
                  <Input
                    id="wechat_appid"
                    value={formData.wechat_appid}
                    onChange={(e) => setFormData({ ...formData, wechat_appid: e.target.value })}
                    placeholder="如: wx1234567890abcdef"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="wechat_secret">微信小程序 AppSecret</Label>
                  <Input
                    id="wechat_secret"
                    type="password"
                    value={formData.wechat_secret}
                    onChange={(e) => setFormData({ ...formData, wechat_secret: e.target.value })}
                    placeholder="如: abcdef1234567890..."
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                用于微信小程序第三方登录，配置后该租户用户可使用微信登录
              </p>
            </div>
            {/* LLM 配置 */}
            <div className="border-t pt-4 mt-4">
              <h3 className="text-sm font-medium mb-3">LLM 模型配置</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="llm_provider">LLM 提供商</Label>
                  <select
                    id="llm_provider"
                    className="w-full h-10 px-3 rounded-md border border-input bg-background"
                    value={formData.llm_provider}
                    onChange={(e) => setFormData({ ...formData, llm_provider: e.target.value })}
                  >
                    <option value="openai">OpenAI</option>
                    <option value="ollama">Ollama</option>
                    <option value="vllm">vLLM</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="llm_model">模型名称</Label>
                  <Input
                    id="llm_model"
                    value={formData.llm_model}
                    onChange={(e) => setFormData({ ...formData, llm_model: e.target.value })}
                    placeholder="gpt-4o / qwen3:14b"
                  />
                </div>
              </div>
              <div className="space-y-2 mt-3">
                <Label htmlFor="llm_api_key">API Key</Label>
                <Input
                  id="llm_api_key"
                  type="password"
                  value={formData.llm_api_key}
                  onChange={(e) => setFormData({ ...formData, llm_api_key: e.target.value })}
                  placeholder="留空使用全局配置"
                />
              </div>
              <div className="grid grid-cols-2 gap-4 mt-3">
                <div className="space-y-2">
                  <Label htmlFor="llm_base_url">API Base URL</Label>
                  <Input
                    id="llm_base_url"
                    value={formData.llm_base_url}
                    onChange={(e) => setFormData({ ...formData, llm_base_url: e.target.value })}
                    placeholder="https://api.openai.com/v1"
                  />
                </div>
            <div className="space-y-2">
              <Label htmlFor="llm_temperature">Temperature</Label>
              <Input
                id="llm_temperature"
                type="number"
                step="0.1"
                min="0"
                max="2"
                value={String(formData.llm_temperature ?? '')}
                onChange={(e) => setFormData({ ...formData, llm_temperature: parseFloat(e.target.value) || 0 })}
              />
            </div>
              </div>
            </div>
            {/* ASR 配置 */}
            <div className="border-t pt-4 mt-4">
              <h3 className="text-sm font-medium mb-3">ASR 语音识别配置</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="asr_provider">ASR 提供商</Label>
                  <select
                    id="asr_provider"
                    className="w-full h-10 px-3 rounded-md border border-input bg-background"
                    value={formData.asr_provider}
                    onChange={(e) => setFormData({ ...formData, asr_provider: e.target.value })}
                  >
                    <option value="openai">OpenAI Whisper</option>
                    <option value="azure">Azure Speech</option>
                    <option value="custom">自定义</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="asr_model">模型名称</Label>
                  <Input
                    id="asr_model"
                    value={formData.asr_model}
                    onChange={(e) => setFormData({ ...formData, asr_model: e.target.value })}
                    placeholder="whisper-1"
                  />
                </div>
              </div>
              <div className="space-y-2 mt-3">
                <Label htmlFor="asr_api_key">API Key</Label>
                <Input
                  id="asr_api_key"
                  type="password"
                  value={formData.asr_api_key}
                  onChange={(e) => setFormData({ ...formData, asr_api_key: e.target.value })}
                  placeholder="留空使用全局配置"
                />
              </div>
              <div className="space-y-2 mt-3">
                <Label htmlFor="asr_base_url">API Base URL</Label>
                <Input
                  id="asr_base_url"
                  value={formData.asr_base_url}
                  onChange={(e) => setFormData({ ...formData, asr_base_url: e.target.value })}
                  placeholder="https://api.openai.com/v1"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="contact_name">联系人</Label>
                <Input
                  id="contact_name"
                  value={formData.contact_name}
                  onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })}
                  placeholder="联系人姓名"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact_email">联系邮箱</Label>
                <Input
                  id="contact_email"
                  type="email"
                  value={formData.contact_email}
                  onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
                  placeholder="contact@example.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact_phone">联系电话</Label>
                <Input
                  id="contact_phone"
                  value={formData.contact_phone}
                  onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
                  placeholder="联系电话"
                />
              </div>
            </div>
            <div className="border-t pt-4 mt-4">
              <h3 className="text-sm font-medium mb-3">租户管理员账号</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="admin_username">管理员用户名 *</Label>
                  <Input
                    id="admin_username"
                    value={formData.admin_username}
                    onChange={(e) => setFormData({ ...formData, admin_username: e.target.value })}
                    placeholder="如: tenant-admin"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="admin_password">管理员密码 *</Label>
                  <Input
                    id="admin_password"
                    type="password"
                    value={formData.admin_password}
                    onChange={(e) => setFormData({ ...formData, admin_password: e.target.value })}
                    placeholder="请设置安全密码"
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                将为该租户创建一个管理员账号，用于管理租户内用户和资源
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>
              取消
            </Button>
            <Button onClick={handleCreate}>创建</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 编辑租户对话框 */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>编辑租户</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit_name">租户名称</Label>
              <Input
                id="edit_name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit_description">描述</Label>
              <Input
                id="edit_description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit_max_users">最大用户数</Label>
                <Input
                  id="edit_max_users"
                  type="number"
                  value={String(formData.max_users || '')}
                  onChange={(e) => setFormData({ ...formData, max_users: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit_max_groups">最大分组数</Label>
                <Input
                  id="edit_max_groups"
                  type="number"
                  value={String(formData.max_groups || '')}
                  onChange={(e) => setFormData({ ...formData, max_groups: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit_max_roles">最大角色数</Label>
                <Input
                  id="edit_max_roles"
                  type="number"
                  value={String(formData.max_roles || '')}
                  onChange={(e) => setFormData({ ...formData, max_roles: parseInt(e.target.value) || 0 })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit_ragflow_api_key">RAG Flow API Key</Label>
              <Input
                id="edit_ragflow_api_key"
                type="password"
                value={formData.ragflow_api_key}
                onChange={(e) => setFormData({ ...formData, ragflow_api_key: e.target.value })}
                placeholder="留空使用全局配置"
              />
              <p className="text-xs text-muted-foreground">
                租户专属的 RAG Flow API Key，留空则使用系统全局配置
              </p>
            </div>
            {/* 微信小程序配置 */}
            <div className="border-t pt-4 mt-4">
              <h3 className="text-sm font-medium mb-3">微信小程序配置</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit_wechat_appid">微信小程序 AppID</Label>
                  <Input
                    id="edit_wechat_appid"
                    value={formData.wechat_appid}
                    onChange={(e) => setFormData({ ...formData, wechat_appid: e.target.value })}
                    placeholder="如: wx1234567890abcdef"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit_wechat_secret">微信小程序 AppSecret</Label>
                  <Input
                    id="edit_wechat_secret"
                    type="password"
                    value={formData.wechat_secret}
                    onChange={(e) => setFormData({ ...formData, wechat_secret: e.target.value })}
                    placeholder="如: abcdef1234567890..."
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                用于微信小程序第三方登录，配置后该租户用户可使用微信登录
              </p>
            </div>
            {/* LLM 配置 */}
            <div className="border-t pt-4 mt-4">
              <h3 className="text-sm font-medium mb-3">LLM 模型配置</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit_llm_provider">LLM 提供商</Label>
                  <select
                    id="edit_llm_provider"
                    className="w-full h-10 px-3 rounded-md border border-input bg-background"
                    value={formData.llm_provider}
                    onChange={(e) => setFormData({ ...formData, llm_provider: e.target.value })}
                  >
                    <option value="openai">OpenAI</option>
                    <option value="ollama">Ollama</option>
                    <option value="vllm">vLLM</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit_llm_model">模型名称</Label>
                  <Input
                    id="edit_llm_model"
                    value={formData.llm_model}
                    onChange={(e) => setFormData({ ...formData, llm_model: e.target.value })}
                    placeholder="gpt-4o / qwen3:14b"
                  />
                </div>
              </div>
              <div className="space-y-2 mt-3">
                <Label htmlFor="edit_llm_api_key">API Key</Label>
                <Input
                  id="edit_llm_api_key"
                  type="password"
                  value={formData.llm_api_key}
                  onChange={(e) => setFormData({ ...formData, llm_api_key: e.target.value })}
                  placeholder="留空使用全局配置"
                />
              </div>
              <div className="grid grid-cols-2 gap-4 mt-3">
                <div className="space-y-2">
                  <Label htmlFor="edit_llm_base_url">API Base URL</Label>
                  <Input
                    id="edit_llm_base_url"
                    value={formData.llm_base_url}
                    onChange={(e) => setFormData({ ...formData, llm_base_url: e.target.value })}
                  />
                </div>
            <div className="space-y-2">
              <Label htmlFor="edit_llm_temperature">Temperature</Label>
              <Input
                id="edit_llm_temperature"
                type="number"
                step="0.1"
                min="0"
                max="2"
                value={String(formData.llm_temperature ?? '')}
                onChange={(e) => setFormData({ ...formData, llm_temperature: parseFloat(e.target.value) || 0 })}
              />
            </div>
              </div>
            </div>
            {/* ASR 配置 */}
            <div className="border-t pt-4 mt-4">
              <h3 className="text-sm font-medium mb-3">ASR 语音识别配置</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit_asr_provider">ASR 提供商</Label>
                  <select
                    id="edit_asr_provider"
                    className="w-full h-10 px-3 rounded-md border border-input bg-background"
                    value={formData.asr_provider}
                    onChange={(e) => setFormData({ ...formData, asr_provider: e.target.value })}
                  >
                    <option value="openai">OpenAI Whisper</option>
                    <option value="azure">Azure Speech</option>
                    <option value="custom">自定义</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit_asr_model">模型名称</Label>
                  <Input
                    id="edit_asr_model"
                    value={formData.asr_model}
                    onChange={(e) => setFormData({ ...formData, asr_model: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2 mt-3">
                <Label htmlFor="edit_asr_api_key">API Key</Label>
                <Input
                  id="edit_asr_api_key"
                  type="password"
                  value={formData.asr_api_key}
                  onChange={(e) => setFormData({ ...formData, asr_api_key: e.target.value })}
                  placeholder="留空使用全局配置"
                />
              </div>
              <div className="space-y-2 mt-3">
                <Label htmlFor="edit_asr_base_url">API Base URL</Label>
                <Input
                  id="edit_asr_base_url"
                  value={formData.asr_base_url}
                  onChange={(e) => setFormData({ ...formData, asr_base_url: e.target.value })}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              取消
            </Button>
            <Button onClick={handleUpdate}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
