"use client"

import { useState, useEffect } from "react"
import { getModelConfigs, createModelConfig, updateModelConfig, deleteModelConfig, testModelConfig, ModelConfig } from "@/lib/api-client-admin"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { RefreshCw, Plus, Edit, Trash2, Play, CheckCircle, XCircle, Loader2, Star } from "lucide-react"
import { toast } from "sonner"

const providerOptions = [
  { value: "openai", label: "OpenAI" },
  { value: "ollama", label: "Ollama (本地)" },
  { value: "vllm", label: "vLLM" },
]

const typeOptions = [
  { value: "llm", label: "LLM (大语言模型)" },
  { value: "asr", label: "ASR (语音识别)" },
]

export default function AdminModelsPage() {
  const [configs, setConfigs] = useState<ModelConfig[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [editingConfig, setEditingConfig] = useState<ModelConfig | null>(null)
  const [testingId, setTestingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    type: "llm" as "llm" | "asr",
    provider: "openai",
    api_key: "",
    base_url: "https://api.openai.com/v1",
    model: "gpt-4o",
    temperature: 0.7,
    is_default: false,
    enabled: true,
  })

  const fetchConfigs = async () => {
    try {
      setRefreshing(true)
      const data = await getModelConfigs()
      setConfigs(data)
    } catch (error: any) {
      console.error("获取模型配置失败:", error)
      toast.error(error.message || "获取模型配置失败")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchConfigs()
  }, [])

  const resetForm = () => {
    setFormData({
      name: "",
      type: "llm",
      provider: "openai",
      api_key: "",
      base_url: "https://api.openai.com/v1",
      model: "gpt-4o",
      temperature: 0.7,
      is_default: false,
      enabled: true,
    })
  }

  const handleAdd = async () => {
    if (!formData.name || !formData.model) {
      toast.error("请填写名称和模型")
      return
    }
    try {
      await createModelConfig(formData)
      toast.success("模型配置已创建")
      setShowAddDialog(false)
      resetForm()
      fetchConfigs()
    } catch (error: any) {
      toast.error(error.message || "创建失败")
    }
  }

  const handleEdit = (config: ModelConfig) => {
    setEditingConfig(config)
    setFormData({
      name: config.name,
      type: config.type,
      provider: config.provider,
      api_key: config.api_key || "",
      base_url: config.base_url || "",
      model: config.model,
      temperature: config.temperature || 0.7,
      is_default: config.is_default,
      enabled: config.enabled,
    })
    setShowEditDialog(true)
  }

  const handleUpdate = async () => {
    if (!editingConfig) return
    try {
      await updateModelConfig(editingConfig.id, formData)
      toast.success("模型配置已更新")
      setShowEditDialog(false)
      setEditingConfig(null)
      resetForm()
      fetchConfigs()
    } catch (error: any) {
      toast.error(error.message || "更新失败")
    }
  }

  const handleDelete = async (config: ModelConfig) => {
    if (!confirm(`确定要删除模型 "${config.name}" 吗？`)) return
    try {
      await deleteModelConfig(config.id)
      toast.success("模型配置已删除")
      fetchConfigs()
    } catch (error: any) {
      toast.error(error.message || "删除失败")
    }
  }

  const handleTest = async (config: ModelConfig) => {
    setTestingId(config.id)
    try {
      const result = await testModelConfig(config.id)
      if (result.success) {
        toast.success(result.message || "连接成功")
      } else {
        toast.error(result.error || "连接失败")
      }
    } catch (error: any) {
      toast.error(error.message || "测试失败")
    } finally {
      setTestingId(null)
    }
  }

  const llmConfigs = configs.filter(c => c.type === "llm")
  const asrConfigs = configs.filter(c => c.type === "asr")

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">模型管理</h1>
          <p className="text-sm text-muted-foreground mt-1">
            配置 LLM 和 ASR 模型（仅超级管理员可见）
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchConfigs} disabled={refreshing}>
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
            刷新
          </Button>
          <Button onClick={() => { resetForm(); setShowAddDialog(true); }}>
            <Plus className="h-4 w-4 mr-2" />
            添加模型
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <>
          {/* LLM 模型配置 */}
          <div className="mb-8">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-green-500" />
              LLM 模型 ({llmConfigs.length})
            </h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {llmConfigs.map((config) => (
                <Card key={config.id} className={!config.enabled ? "opacity-60" : ""}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base flex items-center gap-2">
                        {config.name}
                        {config.is_default && <Star className="h-4 w-4 text-yellow-500" />}
                      </CardTitle>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleTest(config)}
                          disabled={testingId === config.id}
                          title="测试连接"
                        >
                          {testingId === config.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(config)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(config)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <CardDescription>
                      {config.provider} / {config.model}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between text-sm">
                      <Badge variant={config.enabled ? "default" : "secondary"}>
                        {config.enabled ? "启用" : "禁用"}
                      </Badge>
                      <span className="text-muted-foreground">{config.base_url}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {llmConfigs.length === 0 && (
                <div className="col-span-full text-center py-8 text-muted-foreground">
                  暂无 LLM 模型配置
                </div>
              )}
            </div>
          </div>

          {/* ASR 模型配置 */}
          <div>
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-blue-500" />
              ASR 语音识别 ({asrConfigs.length})
            </h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {asrConfigs.map((config) => (
                <Card key={config.id} className={!config.enabled ? "opacity-60" : ""}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base flex items-center gap-2">
                        {config.name}
                        {config.is_default && <Star className="h-4 w-4 text-yellow-500" />}
                      </CardTitle>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleTest(config)}
                          disabled={testingId === config.id}
                          title="测试连接"
                        >
                          {testingId === config.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(config)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(config)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <CardDescription>
                      {config.provider} / {config.model}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between text-sm">
                      <Badge variant={config.enabled ? "default" : "secondary"}>
                        {config.enabled ? "启用" : "禁用"}
                      </Badge>
                      <span className="text-muted-foreground">{config.base_url}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {asrConfigs.length === 0 && (
                <div className="col-span-full text-center py-8 text-muted-foreground">
                  暂无 ASR 模型配置
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* 添加对话框 */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>添加模型配置</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>名称 *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="如: OpenAI GPT-4o"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>类型</Label>
                <Select
                  value={formData.type}
                  onValueChange={(v) => setFormData({ ...formData, type: v as "llm" | "asr" })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {typeOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>提供商</Label>
                <Select
                  value={formData.provider}
                  onValueChange={(v) => setFormData({ ...formData, provider: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {providerOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>模型 *</Label>
              <Input
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                placeholder={formData.type === "llm" ? "gpt-4o / qwen3:14b" : "whisper-1"}
              />
            </div>
            <div className="space-y-2">
              <Label>API Base URL</Label>
              <Input
                value={formData.base_url}
                onChange={(e) => setFormData({ ...formData, base_url: e.target.value })}
                placeholder="https://api.openai.com/v1"
              />
            </div>
            <div className="space-y-2">
              <Label>API Key</Label>
              <Input
                type="password"
                value={formData.api_key}
                onChange={(e) => setFormData({ ...formData, api_key: e.target.value })}
                placeholder="留空使用环境变量"
              />
            </div>
            {formData.type === "llm" && (
              <div className="space-y-2">
                <Label>Temperature</Label>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  max="2"
                  value={formData.temperature}
                  onChange={(e) => setFormData({ ...formData, temperature: parseFloat(e.target.value) })}
                />
              </div>
            )}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Switch
                  checked={formData.is_default}
                  onCheckedChange={(v) => setFormData({ ...formData, is_default: v })}
                />
                <Label>设为默认</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={formData.enabled}
                  onCheckedChange={(v) => setFormData({ ...formData, enabled: v })}
                />
                <Label>启用</Label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>取消</Button>
            <Button onClick={handleAdd}>创建</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 编辑对话框 */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>编辑模型配置</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>名称 *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>类型</Label>
                <Select
                  value={formData.type}
                  onValueChange={(v) => setFormData({ ...formData, type: v as "llm" | "asr" })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {typeOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>提供商</Label>
                <Select
                  value={formData.provider}
                  onValueChange={(v) => setFormData({ ...formData, provider: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {providerOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>模型 *</Label>
              <Input
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>API Base URL</Label>
              <Input
                value={formData.base_url}
                onChange={(e) => setFormData({ ...formData, base_url: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>API Key (留空保持不变)</Label>
              <Input
                type="password"
                value={formData.api_key}
                onChange={(e) => setFormData({ ...formData, api_key: e.target.value })}
                placeholder="••••••••"
              />
            </div>
            {formData.type === "llm" && (
              <div className="space-y-2">
                <Label>Temperature</Label>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  max="2"
                  value={formData.temperature}
                  onChange={(e) => setFormData({ ...formData, temperature: parseFloat(e.target.value) })}
                />
              </div>
            )}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Switch
                  checked={formData.is_default}
                  onCheckedChange={(v) => setFormData({ ...formData, is_default: v })}
                />
                <Label>设为默认</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={formData.enabled}
                  onCheckedChange={(v) => setFormData({ ...formData, enabled: v })}
                />
                <Label>启用</Label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>取消</Button>
            <Button onClick={handleUpdate}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}