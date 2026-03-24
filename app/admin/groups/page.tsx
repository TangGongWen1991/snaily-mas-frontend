"use client"

import { useState, useEffect } from "react"
import { 
  getGroups, 
  getRoles,
  getGroupRoles,
  assignRolesToGroup,
  createGroup,
  updateGroup,
  deleteGroup,
  getCurrentAdmin,
  getTenants,
  getStoredAdminUser
} from "@/lib/api-client-admin"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { FolderTree, Plus, Edit, Trash2, Shield } from "lucide-react"

type Group = {
  id: number
  name: string
  code: string
  description: string | null
  parent_id: number | null
  is_active: boolean
}

type Role = {
  id: number
  name: string
  code: string
}

type Tenant = {
  id: number
  name: string
  code: string
}

export default function AdminGroupsPage() {
  const [groups, setGroups] = useState<Group[]>([])
  const [roles, setRoles] = useState<Role[]>([])
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showRoleDialog, setShowRoleDialog] = useState(false)
  const [assigningGroup, setAssigningGroup] = useState<Group | null>(null)
  const [editingGroup, setEditingGroup] = useState<Group | null>(null)
  const [groupRoles, setGroupRoles] = useState<number[]>([])
  const [editForm, setEditForm] = useState({
    name: "",
    code: "",
    description: "",
    is_active: true,
  })
  const [addForm, setAddForm] = useState({
    name: "",
    code: "",
    description: "",
    tenant_id: "",
  })

  const fetchGroups = async () => {
    try {
      setLoading(true)
      const data = await getGroups(0, 100)
      setGroups(data)
    } catch (error) {
      console.error("获取分组列表失败:", error)
      toast.error("获取分组列表失败")
    } finally {
      setLoading(false)
    }
  }

  const fetchRoles = async () => {
    try {
      const data = await getRoles(0, 100)
      setRoles(data)
    } catch (error) {
      console.error("获取角色列表失败:", error)
    }
  }

  const fetchCurrentUser = async () => {
    try {
      const user = await getCurrentAdmin()
      setCurrentUser(user)
    } catch (error) {
      console.error("获取当前用户失败:", error)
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

  useEffect(() => {
    fetchGroups()
    fetchRoles()
    fetchCurrentUser()
    fetchTenants()
  }, [])

  const handleAddGroup = async () => {
    if (!addForm.name || !addForm.code) {
      toast.error("名称和代码不能为空")
      return
    }
    
    const data: any = {
      name: addForm.name,
      code: addForm.code,
      description: addForm.description,
    }
    
    // 超级管理员必须选择租户
    if (currentUser?.is_superuser) {
      if (!addForm.tenant_id) {
        toast.error("请选择租户")
        return
      }
      data.tenant_id = parseInt(addForm.tenant_id)
    }
    
    try {
      await createGroup(data)
      toast.success("分组创建成功")
      setShowAddDialog(false)
      setAddForm({ name: "", code: "", description: "", tenant_id: "" })
      fetchGroups()
    } catch (error: any) {
      toast.error(error.message || "创建失败")
    }
  }

  const handleEditGroup = (group: Group) => {
    setEditingGroup(group)
    setEditForm({
      name: group.name,
      code: group.code,
      description: group.description || "",
      is_active: group.is_active,
    })
    setShowEditDialog(true)
  }

  const handleUpdateGroup = async () => {
    if (!editingGroup) return
    if (!editForm.name || !editForm.code) {
      toast.error("名称和代码不能为空")
      return
    }
    
    try {
      await updateGroup(editingGroup.id, {
        name: editForm.name,
        code: editForm.code,
        description: editForm.description,
        is_active: editForm.is_active,
      })
      toast.success("分组更新成功")
      setShowEditDialog(false)
      setEditingGroup(null)
      setEditForm({ name: "", code: "", description: "", is_active: true })
      fetchGroups()
    } catch (error: any) {
      toast.error(error.message || "更新失败")
    }
  }

  const handleDeleteGroup = async (group: Group) => {
    if (!confirm(`确定要删除分组 "${group.name}" 吗？此操作不可恢复。`)) {
      return
    }
    
    try {
      await deleteGroup(group.id)
      toast.success("分组删除成功")
      fetchGroups()
    } catch (error: any) {
      toast.error(error.message || "删除失败")
    }
  }

  const openRoleDialog = async (group: Group) => {
    setAssigningGroup(group)
    try {
      const roles = await getGroupRoles(group.id)
      setGroupRoles(roles.map((r: Role) => r.id))
      setShowRoleDialog(true)
    } catch (error: any) {
      toast.error(error.message || "获取分组角色失败")
    }
  }

  const handleSaveRoles = async () => {
    if (!assigningGroup) return
    try {
      await assignRolesToGroup(assigningGroup.id, groupRoles)
      toast.success("角色分配成功")
      setShowRoleDialog(false)
      setAssigningGroup(null)
      setGroupRoles([])
    } catch (error: any) {
      toast.error(error.message || "角色分配失败")
    }
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">分组管理</h1>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          添加分组
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FolderTree className="h-5 w-5" />
            分组列表
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">加载中...</div>
          ) : groups.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              暂无分组数据
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>名称</TableHead>
                  <TableHead>代码</TableHead>
                  <TableHead>描述</TableHead>
                  <TableHead>父分组</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {groups.map((group) => (
                  <TableRow key={group.id}>
                    <TableCell>{group.id}</TableCell>
                    <TableCell className="font-medium">{group.name}</TableCell>
                    <TableCell>
                      <code className="text-sm bg-slate-100 px-2 py-1 rounded">
                        {group.code}
                      </code>
                    </TableCell>
                    <TableCell>{group.description || "-"}</TableCell>
                    <TableCell>
                      {group.parent_id 
                        ? groups.find(g => g.id === group.parent_id)?.name || "未知"
                        : "-"}
                    </TableCell>
                    <TableCell>
                      {group.is_active ? (
                        <Badge className="bg-green-500">启用</Badge>
                      ) : (
                        <Badge variant="secondary">禁用</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openRoleDialog(group)}
                          title="分配角色"
                        >
                          <Shield className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleEditGroup(group)}
                          title="编辑分组"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-red-500"
                          onClick={() => handleDeleteGroup(group)}
                          title="删除分组"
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
            <DialogTitle>添加分组</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {currentUser?.is_superuser && (
              <div className="space-y-2">
                <Label htmlFor="tenant">所属租户 *</Label>
                <Select
                  value={addForm.tenant_id}
                  onValueChange={(value) => setAddForm({ ...addForm, tenant_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择租户" />
                  </SelectTrigger>
                  <SelectContent>
                    {tenants.map((tenant) => (
                      <SelectItem key={tenant.id} value={String(tenant.id)}>
                        {tenant.name} ({tenant.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="name">分组名称 *</Label>
              <Input
                id="name"
                value={addForm.name}
                onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                placeholder="请输入分组名称"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="code">分组代码 *</Label>
              <Input
                id="code"
                value={addForm.code}
                onChange={(e) => setAddForm({ ...addForm, code: e.target.value })}
                placeholder="小写字母、数字、下划线"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">描述</Label>
              <Input
                id="description"
                value={addForm.description}
                onChange={(e) => setAddForm({ ...addForm, description: e.target.value })}
                placeholder="分组描述（可选）"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>
              取消
            </Button>
            <Button 
              onClick={handleAddGroup} 
              disabled={!addForm.name || !addForm.code || (currentUser?.is_superuser && !addForm.tenant_id)}
            >
              创建
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>编辑分组</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">分组名称 *</Label>
              <Input
                id="edit-name"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                placeholder="请输入分组名称"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-code">分组代码 *</Label>
              <Input
                id="edit-code"
                value={editForm.code}
                onChange={(e) => setEditForm({ ...editForm, code: e.target.value })}
                placeholder="小写字母、数字、下划线"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description">描述</Label>
              <Input
                id="edit-description"
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                placeholder="分组描述（可选）"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-status">状态</Label>
              <Select
                value={editForm.is_active ? "active" : "inactive"}
                onValueChange={(value) => setEditForm({ ...editForm, is_active: value === "active" })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">启用</SelectItem>
                  <SelectItem value="inactive">禁用</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              取消
            </Button>
            <Button 
              onClick={handleUpdateGroup} 
              disabled={!editForm.name || !editForm.code}
            >
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showRoleDialog} onOpenChange={setShowRoleDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>分配角色 - {assigningGroup?.name}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground mb-4">
              选择要分配给该分组的角色
            </p>
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {roles.length === 0 ? (
                <div className="text-center py-4 text-muted-foreground">
                  暂无角色数据
                </div>
              ) : (
                roles.map((role) => (
                  <div
                    key={role.id}
                    className="flex items-center space-x-3 p-2 hover:bg-slate-50 rounded"
                  >
                    <Checkbox
                      id={`group-role-${role.id}`}
                      checked={groupRoles.includes(role.id)}
                      onCheckedChange={() => {
                        setGroupRoles(prev =>
                          prev.includes(role.id)
                            ? prev.filter(id => id !== role.id)
                            : [...prev, role.id]
                        )
                      }}
                    />
                    <div className="flex-1">
                      <label
                        htmlFor={`group-role-${role.id}`}
                        className="font-medium cursor-pointer"
                      >
                        {role.name}
                      </label>
                      <div className="text-xs text-muted-foreground">
                        <code>{role.code}</code>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="mt-4 text-sm text-muted-foreground">
              已选择 {groupRoles.length} 个角色
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRoleDialog(false)}>
              取消
            </Button>
            <Button onClick={handleSaveRoles}>
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
