"use client"

import { useState, useEffect } from "react"
import { getUsers, deleteUser, getKnowledgeBases, getUserKnowledgeBases, assignKnowledgeBasesToUser, createUser, getTenants, getStoredAdminUser } from "@/lib/api-client-admin"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { Plus, Trash2, Edit, RefreshCw, User as UserIcon, Database } from "lucide-react"

type User = {
  id: number
  username: string
  email: string | null
  phone: string | null
  nickname: string | null
  status: string
  created_at: string
  last_login_at: string | null
}

type KnowledgeBase = {
  id: number
  name: string
  description: string | null
  ragflow_dataset_id: string
}

type Tenant = {
  id: number
  name: string
  code: string
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([])
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [currentUser, setCurrentUser] = useState<{ is_superuser: boolean; tenant_id: number } | null>(null)
  const [loading, setLoading] = useState(true)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showKBDialog, setShowKBDialog] = useState(false)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [userKBs, setUserKBs] = useState<number[]>([])
  const [savingKB, setSavingKB] = useState(false)
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    email: "",
    nickname: "",
    tenant_id: null as number | null,
  })

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const data = await getUsers(0, 100)
      setUsers(data)
    } catch (error) {
      console.error("获取用户列表失败:", error)
      toast.error("获取用户列表失败")
    } finally {
      setLoading(false)
    }
  }

  const fetchKnowledgeBases = async () => {
    try {
      const kbs = await getKnowledgeBases()
      setKnowledgeBases(kbs)
    } catch (error) {
      console.error("获取知识库列表失败:", error)
    }
  }

  const fetchTenants = async () => {
    const user = getStoredAdminUser()
    if (!user?.is_superuser) return
    
    try {
      const data = await getTenants(0, 100)
      setTenants(data)
    } catch (error) {
      console.error("获取租户列表失败:", error)
    }
  }

  const loadCurrentUser = () => {
    const user = getStoredAdminUser()
    if (user) {
      setCurrentUser({ is_superuser: user.is_superuser, tenant_id: user.tenant_id })
    }
  }

  const openKBDialog = async (user: User) => {
    setSelectedUser(user)
    setShowKBDialog(true)
    await fetchKnowledgeBases()
    try {
      const userKBs = await getUserKnowledgeBases(user.id)
      setUserKBs(userKBs.map((kb: KnowledgeBase) => kb.id))
    } catch (error) {
      console.error("获取用户知识库失败:", error)
      setUserKBs([])
    }
  }

  const handleSaveKB = async () => {
    if (!selectedUser) return
    setSavingKB(true)
    try {
      await assignKnowledgeBasesToUser(selectedUser.id, userKBs)
      toast.success("知识库权限已更新")
      setShowKBDialog(false)
      setSelectedUser(null)
    } catch (error: any) {
      toast.error(error.message || "保存失败")
    } finally {
      setSavingKB(false)
    }
  }

  const handleKBToggle = (kbId: number) => {
    setUserKBs(prev => 
      prev.includes(kbId) 
        ? prev.filter(id => id !== kbId)
        : [...prev, kbId]
    )
  }

  useEffect(() => {
    fetchUsers()
    loadCurrentUser()
    fetchTenants()
  }, [])

  const handleDelete = async (userId: number) => {
    if (!confirm("确定要删除该用户吗？")) return
    
    try {
      await deleteUser(userId)
      toast.success("用户已删除")
      fetchUsers()
    } catch (error: any) {
      toast.error(error.message || "删除失败")
    }
  }

  const handleAddUser = async () => {
    if (!formData.username || !formData.password) {
      toast.error("请填写用户名和密码")
      return
    }
    
    try {
      await createUser({
        username: formData.username,
        password: formData.password,
        email: formData.email || undefined,
        nickname: formData.nickname || undefined,
        tenant_id: currentUser?.is_superuser ? formData.tenant_id || undefined : undefined,
      })
      toast.success("用户创建成功")
      setShowAddDialog(false)
      setFormData({ username: "", password: "", email: "", nickname: "", tenant_id: null })
      fetchUsers()
    } catch (error: any) {
      toast.error(error.message || "创建用户失败")
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge variant="default" className="bg-green-500">正常</Badge>
      case "inactive":
        return <Badge variant="secondary">未激活</Badge>
      case "banned":
        return <Badge variant="destructive">已禁用</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">用户管理</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchUsers}>
            <RefreshCw className="h-4 w-4 mr-2" />
            刷新
          </Button>
          <Button onClick={() => setShowAddDialog(true)}>
            <Plus className="h-4 w-4 mr-2" />
            添加用户
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserIcon className="h-5 w-5" />
            用户列表
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">加载中...</div>
          ) : users.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              暂无用户数据
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>用户名</TableHead>
                  <TableHead>昵称</TableHead>
                  <TableHead>邮箱</TableHead>
                  <TableHead>手机</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>最后登录</TableHead>
                  <TableHead>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>{user.id}</TableCell>
                    <TableCell className="font-medium">{user.username}</TableCell>
                    <TableCell>{user.nickname || "-"}</TableCell>
                    <TableCell>{user.email || "-"}</TableCell>
                    <TableCell>{user.phone || "-"}</TableCell>
                    <TableCell>{getStatusBadge(user.status)}</TableCell>
                    <TableCell>
                      {user.last_login_at 
                        ? new Date(user.last_login_at).toLocaleString("zh-CN")
                        : "从未登录"}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          title="管理知识库权限"
                          onClick={() => openKBDialog(user)}
                        >
                          <Database className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
          size="sm" 
                          className="text-red-500"
                          onClick={() => handleDelete(user.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>添加用户</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="username">用户名</Label>
              <Input
                id="username"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                placeholder="请输入用户名"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">密码</Label>
              <Input
                id="password"
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="请输入密码"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">邮箱</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="请输入邮箱（可选）"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="nickname">昵称</Label>
              <Input
                id="nickname"
                value={formData.nickname}
                onChange={(e) => setFormData({ ...formData, nickname: e.target.value })}
                placeholder="请输入昵称（可选）"
              />
            </div>
            {currentUser?.is_superuser && (
              <div className="space-y-2">
                <Label htmlFor="tenant">租户</Label>
                <Select
                  value={formData.tenant_id?.toString() || ""}
                  onValueChange={(value) => setFormData({ ...formData, tenant_id: value ? parseInt(value) : null })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择租户（可选）" />
                  </SelectTrigger>
                  <SelectContent>
                    {tenants.map((tenant) => (
                      <SelectItem key={tenant.id} value={tenant.id.toString()}>
                        {tenant.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>
              取消
            </Button>
            <Button onClick={handleAddUser}>确定</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showKBDialog} onOpenChange={setShowKBDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              管理知识库权限 - {selectedUser?.username}
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground mb-4">
              勾选用户可访问的知识库
            </p>
            <div className="space-y-2 max-h-[400px] overflow-y-auto border rounded-lg p-4">
              {knowledgeBases.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  暂无知识库，请先创建知识库
                </div>
              ) : (
                knowledgeBases.map((kb) => (
                  <div
                    key={kb.id}
                    className="flex items-start space-x-3 p-2 hover:bg-slate-50 rounded"
                  >
                    <Checkbox
                      id={`kb-${kb.id}`}
                      checked={userKBs.includes(kb.id)}
                      onCheckedChange={() => handleKBToggle(kb.id)}
                    />
                    <div className="flex-1">
                      <label
                        htmlFor={`kb-${kb.id}`}
                        className="font-medium cursor-pointer"
                      >
                        {kb.name}
                      </label>
                      {kb.description && (
                        <div className="text-sm text-muted-foreground">
                          {kb.description}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowKBDialog(false)}>
              取消
            </Button>
            <Button onClick={handleSaveKB} disabled={savingKB}>
              {savingKB ? "保存中..." : "保存"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}