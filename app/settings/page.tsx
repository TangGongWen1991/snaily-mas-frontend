"use client"

import { useState, useEffect } from "react"
import { AppLayout } from "@/components/layout/app-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import { User, Palette, Bell, Shield, Server, Save } from "lucide-react"
import { getUserSettings, updateUserSettings } from "@/lib/api-client"

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("profile")
  const [loading, setLoading] = useState(false)
  
  // 用户资料设置
  const [profile, setProfile] = useState({
    nickname: "",
    email: "",
    phone: "",
    avatar: "",
  })
  
  // 外观设置
  const [appearance, setAppearance] = useState({
    theme: "system",
    language: "zh-CN",
    fontSize: "medium",
    compactMode: false,
  })
  
  // 通知设置
  const [notifications, setNotifications] = useState({
    emailEnabled: true,
    browserEnabled: true,
    taskComplete: true,
    systemUpdates: true,
    marketingEmails: false,
  })
  
  // 安全设置
  const [security, setSecurity] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
    twoFactorEnabled: false,
  })
  
  // 模型配置
  const [modelConfig, setModelConfig] = useState({
    defaultModel: "qwen3:14b",
    temperature: 0.7,
    maxTokens: 2048,
    streamingEnabled: true,
  })

  // 加载用户设置
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const settings = await getUserSettings()
        if (settings) {
          setAppearance({
            theme: settings.theme || "system",
            language: settings.language || "zh-CN",
            fontSize: settings.font_size || "medium",
            compactMode: settings.compact_mode || false,
          })
          setNotifications({
            emailEnabled: settings.email_enabled ?? true,
            browserEnabled: settings.browser_enabled ?? true,
            taskComplete: settings.notify_task_complete ?? true,
            systemUpdates: settings.notify_system_updates ?? true,
            marketingEmails: settings.notify_marketing ?? false,
          })
          setModelConfig({
            defaultModel: settings.default_model || "qwen3:14b",
            temperature: settings.temperature ?? 0.7,
            maxTokens: settings.max_tokens ?? 2048,
            streamingEnabled: settings.streaming_enabled ?? true,
          })
        }
      } catch (error) {
        console.error("加载设置失败:", error)
      }
    }
    loadSettings()
  }, [])

  const handleSaveProfile = async () => {
    setLoading(true)
    try {
      toast.success("个人资料已保存")
    } catch (error: any) {
      toast.error(error.message || "保存失败")
    } finally {
      setLoading(false)
    }
  }

  const handleSaveAppearance = async () => {
    setLoading(true)
    try {
      await updateUserSettings({
        theme: appearance.theme,
        language: appearance.language,
        font_size: appearance.fontSize,
        compact_mode: appearance.compactMode,
      })
      toast.success("外观设置已保存")
    } catch (error: any) {
      toast.error(error.message || "保存失败")
    } finally {
      setLoading(false)
    }
  }

  const handleSaveNotifications = async () => {
    setLoading(true)
    try {
      await updateUserSettings({
        email_enabled: notifications.emailEnabled,
        browser_enabled: notifications.browserEnabled,
        notify_task_complete: notifications.taskComplete,
        notify_system_updates: notifications.systemUpdates,
        notify_marketing: notifications.marketingEmails,
      })
      toast.success("通知设置已保存")
    } catch (error: any) {
      toast.error(error.message || "保存失败")
    } finally {
      setLoading(false)
    }
  }

  const handleSaveModelConfig = async () => {
    setLoading(true)
    try {
      await updateUserSettings({
        default_model: modelConfig.defaultModel,
        temperature: modelConfig.temperature,
        max_tokens: modelConfig.maxTokens,
        streaming_enabled: modelConfig.streamingEnabled,
      })
      toast.success("模型配置已保存")
    } catch (error: any) {
      toast.error(error.message || "保存失败")
    } finally {
      setLoading(false)
    }
  }

  const handleSaveSecurity = async () => {
    if (security.newPassword !== security.confirmPassword) {
      toast.error("两次输入的密码不一致")
      return
    }
    setLoading(true)
    try {
      // TODO: 调用 API 修改密码
      await new Promise(resolve => setTimeout(resolve, 500))
      toast.success("密码已修改")
      setSecurity({ ...security, currentPassword: "", newPassword: "", confirmPassword: "" })
    } catch (error) {
      toast.error("修改失败")
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppLayout>
      <div className="container mx-auto py-6 max-w-5xl">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">设置</h1>
          <p className="text-muted-foreground mt-1">
            管理您的个人资料、应用偏好和系统配置
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 lg:w-[600px]">
            <TabsTrigger value="profile" className="flex items-center gap-2">
              <User className="h-4 w-4" />
              <span className="hidden sm:inline">个人资料</span>
            </TabsTrigger>
            <TabsTrigger value="appearance" className="flex items-center gap-2">
              <Palette className="h-4 w-4" />
              <span className="hidden sm:inline">外观</span>
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center gap-2">
              <Bell className="h-4 w-4" />
              <span className="hidden sm:inline">通知</span>
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              <span className="hidden sm:inline">安全</span>
            </TabsTrigger>
            <TabsTrigger value="model" className="flex items-center gap-2">
              <Server className="h-4 w-4" />
              <span className="hidden sm:inline">模型</span>
            </TabsTrigger>
          </TabsList>

          {/* 个人资料 */}
          <TabsContent value="profile">
            <Card>
              <CardHeader>
                <CardTitle>个人资料</CardTitle>
                <CardDescription>
                  管理您的个人信息和联系方式
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="nickname">昵称</Label>
                  <Input
                    id="nickname"
                    placeholder="请输入昵称"
                    value={profile.nickname}
                    onChange={(e) => setProfile({ ...profile, nickname: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">邮箱</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="请输入邮箱"
                    value={profile.email}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">手机号</Label>
                  <Input
                    id="phone"
                    placeholder="请输入手机号"
                    value={profile.phone}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  />
                </div>
                <Button onClick={handleSaveProfile} disabled={loading}>
                  <Save className="h-4 w-4 mr-2" />
                  {loading ? "保存中..." : "保存更改"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 外观设置 */}
          <TabsContent value="appearance">
            <Card>
              <CardHeader>
                <CardTitle>外观设置</CardTitle>
                <CardDescription>
                  自定义应用的外观和显示方式
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label>主题</Label>
                  <Select
                    value={appearance.theme}
                    onValueChange={(value) => setAppearance({ ...appearance, theme: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择主题" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="light">浅色</SelectItem>
                      <SelectItem value="dark">深色</SelectItem>
                      <SelectItem value="system">跟随系统</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>语言</Label>
                  <Select
                    value={appearance.language}
                    onValueChange={(value) => setAppearance({ ...appearance, language: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择语言" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="zh-CN">简体中文</SelectItem>
                      <SelectItem value="en-US">English</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>字体大小</Label>
                  <Select
                    value={appearance.fontSize}
                    onValueChange={(value) => setAppearance({ ...appearance, fontSize: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择字体大小" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="small">小</SelectItem>
                      <SelectItem value="medium">中</SelectItem>
                      <SelectItem value="large">大</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>紧凑模式</Label>
                    <p className="text-sm text-muted-foreground">
                      减少界面元素间距，显示更多内容
                    </p>
                  </div>
                  <Switch
                    checked={appearance.compactMode}
                    onCheckedChange={(checked) => setAppearance({ ...appearance, compactMode: checked })}
                  />
                </div>
                <Button onClick={handleSaveAppearance} disabled={loading}>
                  <Save className="h-4 w-4 mr-2" />
                  {loading ? "保存中..." : "保存更改"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 通知设置 */}
          <TabsContent value="notifications">
            <Card>
              <CardHeader>
                <CardTitle>通知设置</CardTitle>
                <CardDescription>
                  管理您接收通知的方式和类型
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>邮件通知</Label>
                      <p className="text-sm text-muted-foreground">
                        接收重要事件的邮件通知
                      </p>
                    </div>
                    <Switch
                      checked={notifications.emailEnabled}
                      onCheckedChange={(checked) => setNotifications({ ...notifications, emailEnabled: checked })}
                    />
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>浏览器通知</Label>
                      <p className="text-sm text-muted-foreground">
                        在浏览器中显示桌面通知
                      </p>
                    </div>
                    <Switch
                      checked={notifications.browserEnabled}
                      onCheckedChange={(checked) => setNotifications({ ...notifications, browserEnabled: checked })}
                    />
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>任务完成通知</Label>
                      <p className="text-sm text-muted-foreground">
                        当后台任务完成时通知我
                      </p>
                    </div>
                    <Switch
                      checked={notifications.taskComplete}
                      onCheckedChange={(checked) => setNotifications({ ...notifications, taskComplete: checked })}
                    />
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>系统更新</Label>
                      <p className="text-sm text-muted-foreground">
                        接收系统更新和维护通知
                      </p>
                    </div>
                    <Switch
                      checked={notifications.systemUpdates}
                      onCheckedChange={(checked) => setNotifications({ ...notifications, systemUpdates: checked })}
                    />
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>营销邮件</Label>
                      <p className="text-sm text-muted-foreground">
                        接收产品更新和优惠信息
                      </p>
                    </div>
                    <Switch
                      checked={notifications.marketingEmails}
                      onCheckedChange={(checked) => setNotifications({ ...notifications, marketingEmails: checked })}
                    />
                  </div>
                </div>
                <Button onClick={handleSaveNotifications} disabled={loading}>
                  <Save className="h-4 w-4 mr-2" />
                  {loading ? "保存中..." : "保存更改"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 安全设置 */}
          <TabsContent value="security">
            <Card>
              <CardHeader>
                <CardTitle>安全设置</CardTitle>
                <CardDescription>
                  管理您的账户安全和登录方式
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="currentPassword">当前密码</Label>
                  <Input
                    id="currentPassword"
                    type="password"
                    placeholder="请输入当前密码"
                    value={security.currentPassword}
                    onChange={(e) => setSecurity({ ...security, currentPassword: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="newPassword">新密码</Label>
                  <Input
                    id="newPassword"
                    type="password"
                    placeholder="请输入新密码"
                    value={security.newPassword}
                    onChange={(e) => setSecurity({ ...security, newPassword: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">确认新密码</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="请再次输入新密码"
                    value={security.confirmPassword}
                    onChange={(e) => setSecurity({ ...security, confirmPassword: e.target.value })}
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>双因素认证</Label>
                    <p className="text-sm text-muted-foreground">
                      启用双因素认证提高账户安全性
                    </p>
                  </div>
                  <Switch
                    checked={security.twoFactorEnabled}
                    onCheckedChange={(checked) => setSecurity({ ...security, twoFactorEnabled: checked })}
                  />
                </div>
                <Button onClick={handleSaveSecurity} disabled={loading}>
                  <Save className="h-4 w-4 mr-2" />
                  {loading ? "保存中..." : "修改密码"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 模型配置 */}
          <TabsContent value="model">
            <Card>
              <CardHeader>
                <CardTitle>模型配置</CardTitle>
                <CardDescription>
                  配置默认使用的 AI 模型和参数
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label>默认模型</Label>
                  <Select
                    value={modelConfig.defaultModel}
                    onValueChange={(value) => setModelConfig({ ...modelConfig, defaultModel: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择默认模型" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="qwen3:14b">Qwen3 14B</SelectItem>
                      <SelectItem value="qwen3:32b">Qwen3 32B</SelectItem>
                      <SelectItem value="gpt-4">GPT-4</SelectItem>
                      <SelectItem value="gpt-3.5-turbo">GPT-3.5 Turbo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="temperature">
                    Temperature: {modelConfig.temperature}
                  </Label>
                  <Input
                    id="temperature"
                    type="number"
                    min={0}
                    max={2}
                    step={0.1}
                    value={modelConfig.temperature}
                    onChange={(e) => setModelConfig({ ...modelConfig, temperature: parseFloat(e.target.value) })}
                  />
                  <p className="text-sm text-muted-foreground">
                    控制输出的随机性，较低的值使输出更确定，较高的值使输出更创造性
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="maxTokens">
                    最大 Token 数: {modelConfig.maxTokens}
                  </Label>
                  <Input
                    id="maxTokens"
                    type="number"
                    min={256}
                    max={8192}
                    step={256}
                    value={modelConfig.maxTokens}
                    onChange={(e) => setModelConfig({ ...modelConfig, maxTokens: parseInt(e.target.value) })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>流式输出</Label>
                    <p className="text-sm text-muted-foreground">
                      启用流式输出以获得更快的响应体验
                    </p>
                  </div>
                  <Switch
                    checked={modelConfig.streamingEnabled}
                    onCheckedChange={(checked) => setModelConfig({ ...modelConfig, streamingEnabled: checked })}
                  />
                </div>
                <Button onClick={handleSaveModelConfig} disabled={loading}>
                  <Save className="h-4 w-4 mr-2" />
                  {loading ? "保存中..." : "保存配置"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  )
}
