"use client"

import { useState, useEffect } from "react"
import { 
  getRoles, 
  getPermissions, 
  createRole, 
  updateRole, 
  deleteRole,
  getRolePermissions,
  assignPermissionsToRole,
  importRoles,
  exportRolesUrl
} from "@/lib/api-client-admin"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { Shield, Plus, Edit, Trash2, RefreshCw, Key, Database, Search, Upload, Download } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"

type Role = {
  id: number
  name: string
  code: string
  description: string | null
  is_system: boolean
  is_active: boolean
}

type Permission = {
  id: number
  name: string
  code: string
  permission_type: string
  category: string
  description: string | null
}

export default function AdminRolesPage() {
  const [roles, setRoles] = useState<Role[]>([])
  const [allPermissions, setAllPermissions] = useState<Permission[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showPermissionDialog, setShowPermissionDialog] = useState(false)
  const [editingRole, setEditingRole] = useState<Role | null>(null)
  const [assigningRole, setAssigningRole] = useState<Role | null>(null)
  const [rolePermissions, setRolePermissions] = useState<number[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [page, setPage] = useState(1)
  const pageSize = 20
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    description: "",
  })

  const fetchData = async () => {
    try {
      setLoading(true)
      const [rolesData, perms] = await Promise.all([
        getRoles(0, 100),
        getPermissions(),
      ])
      setRoles(rolesData)
      setAllPermissions(perms)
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

  const handleAdd = async () => {
    try {
      await createRole(formData)
      toast.success("角色创建成功")
      setShowAddDialog(false)
      setFormData({ name: "", code: "", description: "" })
      fetchData()
    } catch (error: any) {
      toast.error(error.message || "创建失败")
    }
  }

  const handleEdit = (role: Role) => {
    setEditingRole(role)
    setFormData({
      name: role.name,
      code: role.code,
      description: role.description || "",
    })
    setShowEditDialog(true)
  }

  const handleUpdate = async () => {
    if (!editingRole) return
    try {
      await updateRole(editingRole.id, {
        name: formData.name,
        description: formData.description,
      })
      toast.success("角色更新成功")
      setShowEditDialog(false)
      setEditingRole(null)
      fetchData()
    } catch (error: any) {
      toast.error(error.message || "更新失败")
    }
  }

  const handleDelete = async (role: Role) => {
    if (!confirm(`确定要删除角色 "${role.name}" 吗？`)) return
    try {
      await deleteRole(role.id)
      toast.success("角色已删除")
      fetchData()
    } catch (error: any) {
      toast.error(error.message || "删除失败")
    }
  }

  const handleToggleStatus = async (role: Role) => {
    try {
      await updateRole(role.id, { is_active: !role.is_active })
      toast.success("状态更新成功")
      fetchData()
    } catch (error: any) {
      toast.error(error.message || "更新失败")
    }
  }

  const openPermissionDialog = async (role: Role) => {
    setAssigningRole(role)
    try {
      const perms = await getRolePermissions(role.id)
      setRolePermissions(perms.map((p: Permission) => p.id))
      setShowPermissionDialog(true)
    } catch (error: any) {
      toast.error(error.message || "获取角色权限失败")
    }
  }

  const handlePermissionToggle = (permId: number) => {
    setRolePermissions(prev =>
      prev.includes(permId)
        ? prev.filter(id => id !== permId)
        : [...prev, permId]
    )
  }

  const handleSavePermissions = async () => {
    if (!assigningRole) return
    try {
      await assignPermissionsToRole(assigningRole.id, rolePermissions)
      toast.success("权限分配成功")
      setShowPermissionDialog(false)
      setAssigningRole(null)
      setRolePermissions([])
    } catch (error: any) {
      toast.error(error.message || "权限分配失败")
    }
  }

  const filteredRoles = roles.filter(role => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      role.name.toLowerCase().includes(query) ||
      role.code.toLowerCase().includes(query) ||
      (role.description && role.description.toLowerCase().includes(query))
    )
  })

  const paginatedRoles = filteredRoles.slice((page - 1) * pageSize, page * pageSize)

  const handleExport = () => {
    const url = exportRolesUrl();
    const token = localStorage.getItem('auth_token');
    fetch(url, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    })
      .then(response => response.blob())
      .then(blob => {
        const link = document.createElement('a');
        link.href = window.URL.createObjectURL(blob);
        link.download = `roles_${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
        toast.success('导出成功');
      })
      .catch(() => toast.error('导出失败'));
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const result = await importRoles(file);
      toast.success(`导入成功: ${result.success} 条, 失败: ${result.failed} 条`);
      if (result.errors.length > 0) {
        console.error('导入错误:', result.errors);
      }
      fetchData();
    } catch (error: any) {
      toast.error(error.message || '导入失败');
    }
    e.target.value = '';
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">角色权限管理</h1>
        <div className="flex gap-2">
          <input
            type="file"
            accept=".csv"
            onChange={handleImport}
            style={{ display: 'none' }}
            id="import-roles-input"
          />
          <Button variant="outline" onClick={() => document.getElementById('import-roles-input')?.click()}>
            <Upload className="h-4 w-4 mr-2" />
            导入
          </Button>
          <Button variant="outline" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            导出
          </Button>
          <Button variant="outline" onClick={fetchData} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            刷新
          </Button>
          <Button onClick={() => setShowAddDialog(true)}>
            <Plus className="h-4 w-4 mr-2" />
            添加角色
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              角色列表 ({filteredRoles.length})
            </CardTitle>
            <div className="w-64 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="搜索角色..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-8 pl-9"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">加载中...</div>
          ) : filteredRoles.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {searchQuery ? "没有找到匹配的角色" : "暂无角色数据"}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="min-w-[120px]">名称</TableHead>
                      <TableHead className="min-w-[100px]">代码</TableHead>
                      <TableHead className="min-w-[80px]">系统</TableHead>
                      <TableHead className="min-w-[80px]">状态</TableHead>
                      <TableHead className="min-w-[100px]">权限</TableHead>
                      <TableHead className="min-w-[120px]">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedRoles.map((role) => (
                      <TableRow key={role.id}>
                        <TableCell className="font-medium">
                          <div>
                            <div>{role.name}</div>
                            {role.description && (
                              <div className="text-xs text-muted-foreground truncate max-w-[200px]">{role.description}</div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <code className="text-sm bg-slate-100 px-2 py-1 rounded whitespace-nowrap">
                            {role.code}
                          </code>
                        </TableCell>
                        <TableCell>
                          {role.is_system && (
                            <Badge variant="secondary">系统</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <button
                            onClick={() => !role.is_system && handleToggleStatus(role)}
                            className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap ${
                              role.is_active
                                ? "bg-green-100 text-green-700 hover:bg-green-200"
                                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                            } ${role.is_system ? "cursor-default" : "cursor-pointer"}`}
                          >
                            {role.is_active ? "启用" : "禁用"}
                          </button>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openPermissionDialog(role)}
                            disabled={role.is_system}
                            title={role.is_system ? "系统角色不能修改权限" : "分配权限"}
                          >
                            <Key className="h-4 w-4 mr-1" />
                            权限
                          </Button>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(role)}
                              disabled={role.is_system}
                              title={role.is_system ? "系统角色不能编辑" : "编辑"}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            {!role.is_system && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-red-500 hover:text-red-700"
                                onClick={() => handleDelete(role)}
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
              </div>

                <div className="flex items-center justify-between mt-4 pt-4 border-t">
                  <div className="text-sm text-muted-foreground">
                    共 {filteredRoles.length} 条记录，每页 {pageSize} 条
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page <= 1}
                    >
                      上一页
                    </Button>
                    <span className="px-3 py-1 text-sm">
                      第 {page} 页
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(p => p + 1)}
                      disabled={page * pageSize >= filteredRoles.length}
                    >
                      下一页
                    </Button>
                  </div>
                </div>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>添加角色</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">角色名称</Label>
              <Input
                id="name"
                placeholder="请输入角色名称"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="code">角色代码</Label>
              <Input
                id="code"
                placeholder="请输入角色代码（如：editor）"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">角色代码唯一，创建后不能修改</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">描述</Label>
              <Input
                id="description"
                placeholder="请输入角色描述（可选）"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>
              取消
            </Button>
            <Button onClick={handleAdd} disabled={!formData.name || !formData.code}>
              创建
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>编辑角色</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">角色名称</Label>
              <Input
                id="edit-name"
                placeholder="请输入角色名称"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-code">角色代码</Label>
              <Input
                id="edit-code"
                value={formData.code}
                disabled
                className="bg-gray-100"
              />
              <p className="text-xs text-muted-foreground">角色代码不能修改</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description">描述</Label>
              <Input
                id="edit-description"
                placeholder="请输入角色描述（可选）"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              取消
            </Button>
            <Button onClick={handleUpdate} disabled={!formData.name}>
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showPermissionDialog} onOpenChange={setShowPermissionDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>
              分配权限 - {assigningRole?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground mb-4">
              勾选权限以分配给该角色，取消勾选则移除权限
            </p>
            <div className="space-y-2 max-h-[400px] overflow-y-auto border rounded-lg p-4">
              {allPermissions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  暂无权限数据
                </div>
              ) : (
                allPermissions.map((perm) => (
                  <div
                    key={perm.id}
                    className="flex items-start space-x-3 p-2 hover:bg-slate-50 rounded"
                  >
                    <Checkbox
                      id={`perm-${perm.id}`}
                      checked={rolePermissions.includes(perm.id)}
                      onCheckedChange={() => handlePermissionToggle(perm.id)}
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <label
                          htmlFor={`perm-${perm.id}`}
                          className="font-medium cursor-pointer"
                        >
                          {perm.name}
                        </label>
                        <Badge variant="outline" className="text-xs">
                          {perm.permission_type}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        <code>{perm.code}</code>
                      </div>
                      {perm.description && (
                        <div className="text-xs text-muted-foreground mt-1">
                          {perm.description}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="mt-4 text-sm text-muted-foreground">
              已选择 {rolePermissions.length} 个权限
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPermissionDialog(false)}>
              取消
            </Button>
            <Button onClick={handleSavePermissions}>
              保存权限
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
