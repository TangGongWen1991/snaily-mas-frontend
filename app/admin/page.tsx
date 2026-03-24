"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Shield, FolderTree, Activity } from "lucide-react"

export default function AdminDashboard() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">管理后台</h1>
      
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">用户总数</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">+0 本月</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">角色数量</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">已配置角色</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">分组数量</CardTitle>
            <FolderTree className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">部门/团队</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">活跃会话</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">当前在线</p>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>系统状态</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm">后端服务</span>
                <span className="text-sm text-green-500">● 运行中</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">数据库连接</span>
                <span className="text-sm text-green-500">● 正常</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">AI 模型</span>
                <span className="text-sm text-green-500">● 可用</span>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>快速操作</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2">
              <a
                href="/admin/users"
                className="flex items-center justify-center p-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-sm font-medium transition"
              >
                管理用户
              </a>
              <a
                href="/admin/roles"
                className="flex items-center justify-center p-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-sm font-medium transition"
              >
                管理角色
              </a>
              <a
                href="/admin/groups"
                className="flex items-center justify-center p-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-sm font-medium transition"
              >
                管理分组
              </a>
              <a
                href="/admin/settings"
                className="flex items-center justify-center p-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-sm font-medium transition"
              >
                系统设置
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}