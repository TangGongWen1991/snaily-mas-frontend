"use client"

import { useState, useEffect } from "react"
import { getKnowledgeBases, getKnowledgeBaseRoles, getKnowledgeBaseUsers, getRoles, getUsers, assignRolesToKnowledgeBase, assignUsersToKnowledgeBase, syncKnowledgeBases } from "@/lib/api-client-admin"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { toast } from "sonner"
import { Database, Users, UserCheck, Settings } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"

type KnowledgeBase = {
  id: number
  name: string
  description: string | null
  ragflow_dataset_id: string
  is_active: boolean
  created_at: string
}

type Role = {
  id: number
  name: string
  code: string
}

type User = {
  id: number
  username: string
  nickname: string | null
}

export default function KnowledgeBasesPage() {
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([])
  const [roles, setRoles] = useState<Role[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [permissionDialog, setPermissionDialog] = useState<{
    open: boolean
    kbId: number | null
    kbName: string
    tab: 'roles' | 'users'
  }>({ open: false, kbId: null, kbName: '', tab: 'roles' })
  const [selectedRoles, setSelectedRoles] = useState<number[]>([])
  const [selectedUsers, setSelectedUsers] = useState<number[]>([])
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState(false)

  const fetchData = async () => {
    try {
      setLoading(true)
      const [kbData, roleData, userData] = await Promise.all([
        getKnowledgeBases(),
        getRoles(),
        getUsers(0, 100),
      ])
      setKnowledgeBases(kbData)
      setRoles(roleData)
      setUsers(userData)
    } catch (error) {
      console.error("获取数据失败:", error)
      toast.error("获取数据失败")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const openPermissionDialog = async (kb: KnowledgeBase, tab: 'roles' | 'users') => {
    setPermissionDialog({ open: true, kbId: kb.id, kbName: kb.name, tab })
    setSelectedRoles([])
    setSelectedUsers([])

    try {
      if (tab === 'roles') {
        const kbRoles = await getKnowledgeBaseRoles(kb.id)
        setSelectedRoles(kbRoles.map((r: Role) => r.id))
      } else {
        const kbUsers = await getKnowledgeBaseUsers(kb.id)
        setSelectedUsers(kbUsers.map((u: User) => u.id))
      }
    } catch (error) {
      console.error("获取权限失败:", error)
    }
  }

  const handleSavePermissions = async () => {
    if (!permissionDialog.kbId) return

    setSaving(true)
    try {
      if (permissionDialog.tab === 'roles') {
        await assignRolesToKnowledgeBase(permissionDialog.kbId, selectedRoles)
        toast.success("角色权限已更新")
      } else {
        await assignUsersToKnowledgeBase(permissionDialog.kbId, selectedUsers)
        toast.success("用户权限已更新")
      }
      setPermissionDialog({ open: false, kbId: null, kbName: '', tab: 'roles' })
    } catch (error) {
      console.error("保存权限失败:", error)
      toast.error("保存权限失败")
    } finally {
      setSaving(false)
    }
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('zh-CN')
  }

  return (
    <div className="container mx-auto py-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            <CardTitle>知识库管理</CardTitle>
          </div>
          <Button 
            variant="outline" 
            onClick={async () => {
              setSyncing(true)
              try {
                const data = await syncKnowledgeBases()
                setKnowledgeBases(data)
                toast.success("知识库同步成功")
              } catch (error) {
                console.error("同步失败:", error)
                toast.error("同步失败")
              } finally {
                setSyncing(false)
              }
            }}
            disabled={syncing}
          >
            {syncing ? "同步中..." : "同步"}
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-600"></div>
            </div>
          ) : knowledgeBases.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              暂无知识库，请先在 RAG Flow 创建知识库后同步
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>名称</TableHead>
                  <TableHead>描述</TableHead>
                  <TableHead>RAG Flow ID</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>创建时间</TableHead>
                  <TableHead>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {knowledgeBases.map((kb) => (
                  <TableRow key={kb.id}>
                    <TableCell>{kb.id}</TableCell>
                    <TableCell className="font-medium">{kb.name}</TableCell>
                    <TableCell>{kb.description || '-'}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{kb.ragflow_dataset_id}</TableCell>
                    <TableCell>
                      <Badge variant={kb.is_active ? "default" : "secondary"}>
                        {kb.is_active ? '启用' : '禁用'}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatDate(kb.created_at)}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openPermissionDialog(kb, 'roles')}
                        >
                          <Users className="h-4 w-4 mr-1" />
                          角色
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openPermissionDialog(kb, 'users')}
                        >
                          <UserCheck className="h-4 w-4 mr-1" />
                          用户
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

      <Dialog open={permissionDialog.open} onOpenChange={(open) => setPermissionDialog({ ...permissionDialog, open })}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              权限分配 - {permissionDialog.kbName}
            </DialogTitle>
          </DialogHeader>
          
          <div className="flex border-b mb-4">
            <button
              className={`px-4 py-2 ${permissionDialog.tab === 'roles' ? 'border-b-2 border-violet-600 font-medium' : 'text-muted-foreground'}`}
              onClick={() => setPermissionDialog({ ...permissionDialog, tab: 'roles' })}
            >
              角色权限
            </button>
            <button
              className={`px-4 py-2 ${permissionDialog.tab === 'users' ? 'border-b-2 border-violet-600 font-medium' : 'text-muted-foreground'}`}
              onClick={() => setPermissionDialog({ ...permissionDialog, tab: 'users' })}
            >
              用户权限
            </button>
          </div>

          <div className="max-h-64 overflow-y-auto">
            {permissionDialog.tab === 'roles' ? (
              <div className="space-y-2">
                {roles.map((role) => (
                  <div key={role.id} className="flex items-center gap-2">
                    <Checkbox
                      id={`role-${role.id}`}
                      checked={selectedRoles.includes(role.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedRoles([...selectedRoles, role.id])
                        } else {
                          setSelectedRoles(selectedRoles.filter(id => id !== role.id))
                        }
                      }}
                    />
                    <label htmlFor={`role-${role.id}`} className="text-sm">
                      {role.name} ({role.code})
                    </label>
                  </div>
                ))}
                {roles.length === 0 && (
                  <div className="text-center py-4 text-muted-foreground">暂无角色</div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {users.map((user) => (
                  <div key={user.id} className="flex items-center gap-2">
                    <Checkbox
                      id={`user-${user.id}`}
                      checked={selectedUsers.includes(user.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedUsers([...selectedUsers, user.id])
                        } else {
                          setSelectedUsers(selectedUsers.filter(id => id !== user.id))
                        }
                      }}
                    />
                    <label htmlFor={`user-${user.id}`} className="text-sm">
                      {user.nickname || user.username}
                    </label>
                  </div>
                ))}
                {users.length === 0 && (
                  <div className="text-center py-4 text-muted-foreground">暂无用户</div>
                )}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setPermissionDialog({ open: false, kbId: null, kbName: '', tab: 'roles' })}>
              取消
            </Button>
            <Button onClick={handleSavePermissions} disabled={saving}>
              {saving ? '保存中...' : '保存'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}