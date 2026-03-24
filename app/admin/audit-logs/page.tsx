"use client"

import { useState, useEffect } from "react"
import { 
  getAuditLogs, 
  getAuditLogStats,
  AuditLog,
  AuditAction,
  AuditResource
} from "@/lib/api-client-admin"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { 
  ScrollText, 
  RefreshCw, 
  Calendar,
  User,
  Monitor,
  Filter,
  ChevronLeft,
  ChevronRight,
  BarChart3
} from "lucide-react"

const actionLabels: Record<AuditAction, string> = {
  create: "创建",
  update: "更新",
  delete: "删除",
  login: "登录",
  logout: "登出",
  view: "查看",
  export: "导出",
  import: "导入",
}

const actionColors: Record<AuditAction, string> = {
  create: "bg-green-500",
  update: "bg-blue-500",
  delete: "bg-red-500",
  login: "bg-purple-500",
  logout: "bg-gray-500",
  view: "bg-slate-400",
  export: "bg-yellow-500",
  import: "bg-orange-500",
}

const resourceLabels: Record<AuditResource, string> = {
  user: "用户",
  role: "角色",
  group: "分组",
  permission: "权限",
  tenant: "租户",
  knowledge_base: "知识库",
  system: "系统",
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<any>(null)
  const [showStats, setShowStats] = useState(false)
  
  // Pagination
  const [skip, setSkip] = useState(0)
  const limit = 20
  
  // Filters
  const [actionFilter, setActionFilter] = useState<AuditAction | "">("")
  const [resourceFilter, setResourceFilter] = useState<AuditResource | "">("")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")

  const handleActionFilterChange = (value: string) => {
    setActionFilter(value === "all" ? "" as AuditAction : value as AuditAction)
  }
  const handleResourceFilterChange = (value: string) => {
    setResourceFilter(value === "all" ? "" as AuditResource : value as AuditResource)
  }

  const fetchLogs = async () => {
    try {
      setLoading(true)
      const query: any = { skip, limit }
      if (actionFilter) query.action = actionFilter
      if (resourceFilter) query.resource_type = resourceFilter
      if (startDate) query.start_date = startDate + "T00:00:00"
      if (endDate) query.end_date = endDate + "T23:59:59"
      
      const data = await getAuditLogs(query)
      setLogs(data.items)
      setTotal(data.total)
    } catch (error) {
      console.error("获取审计日志失败:", error)
      toast.error("获取审计日志失败")
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const data = await getAuditLogStats(7)
      setStats(data)
    } catch (error) {
      console.error("获取审计统计失败:", error)
    }
  }

  useEffect(() => {
    fetchLogs()
  }, [skip, actionFilter, resourceFilter, startDate, endDate])

  const handleRefresh = () => {
    fetchLogs()
    if (showStats) fetchStats()
  }

  const handlePrevPage = () => {
    if (skip >= limit) {
      setSkip(skip - limit)
    }
  }

  const handleNextPage = () => {
    if (skip + limit < total) {
      setSkip(skip + limit)
    }
  }

  const toggleStats = () => {
    if (!showStats) {
      fetchStats()
    }
    setShowStats(!showStats)
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">审计日志</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={toggleStats}>
            <BarChart3 className="h-4 w-4 mr-2" />
            {showStats ? "隐藏统计" : "显示统计"}
          </Button>
          <Button variant="outline" onClick={handleRefresh}>
            <RefreshCw className="h-4 w-4 mr-2" />
            刷新
          </Button>
        </div>
      </div>

      {showStats && stats && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              操作统计（最近{stats.period_days}天）
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-slate-50 p-4 rounded-lg">
                <div className="text-sm text-muted-foreground mb-1">总操作数</div>
                <div className="text-3xl font-bold">{stats.total}</div>
              </div>
              <div className="bg-slate-50 p-4 rounded-lg">
                <div className="text-sm text-muted-foreground mb-2">按操作类型</div>
                <div className="space-y-1">
                  {Object.entries(stats.action_stats).map(([action, count]) => (
                    <div key={action} className="flex justify-between text-sm">
                      <span>{actionLabels[action as AuditAction] || action}</span>
                      <span className="font-medium">{String(count)}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-slate-50 p-4 rounded-lg">
                <div className="text-sm text-muted-foreground mb-2">按资源类型</div>
                <div className="space-y-1">
                  {Object.entries(stats.resource_stats).map(([resource, count]) => (
                    <div key={resource} className="flex justify-between text-sm">
                      <span>{resourceLabels[resource as AuditResource] || resource}</span>
                      <span className="font-medium">{String(count)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            筛选条件
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>操作类型</Label>
              <Select value={actionFilter || "all"} onValueChange={handleActionFilterChange}>
                <SelectTrigger>
                  <SelectValue placeholder="全部" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部</SelectItem>
                  {Object.entries(actionLabels).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>资源类型</Label>
              <Select value={resourceFilter || "all"} onValueChange={handleResourceFilterChange}>
                <SelectTrigger>
                  <SelectValue placeholder="全部" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部</SelectItem>
                  {Object.entries(resourceLabels).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>开始日期</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>结束日期</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ScrollText className="h-5 w-5" />
            操作日志列表
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">加载中...</div>
          ) : logs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              暂无日志记录
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>时间</TableHead>
                    <TableHead>用户</TableHead>
                    <TableHead>操作</TableHead>
                    <TableHead>资源</TableHead>
                    <TableHead>资源名称</TableHead>
                    <TableHead>描述</TableHead>
                    <TableHead>IP地址</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-mono text-sm">{log.id}</TableCell>
                      <TableCell className="text-sm whitespace-nowrap">
                        {formatDate(log.created_at)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <User className="h-3 w-3 text-muted-foreground" />
                          <span className="text-sm">{log.username || "-"}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={actionColors[log.action as AuditAction] || "bg-gray-500"}>
                          {actionLabels[log.action as AuditAction] || log.action}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-muted-foreground">
                          {resourceLabels[log.resource_type as AuditResource] || log.resource_type}
                        </span>
                      </TableCell>
                      <TableCell className="font-medium text-sm">
                        {log.resource_name || "-"}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                        {log.description || "-"}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Monitor className="h-3 w-3 text-muted-foreground" />
                          <span className="text-sm font-mono">{log.ip_address || "-"}</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="flex items-center justify-between mt-4 pt-4 border-t">
                <div className="text-sm text-muted-foreground">
                  显示 {skip + 1} - {Math.min(skip + limit, total)} 条，共 {total} 条
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handlePrevPage}
                    disabled={skip === 0}
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    上一页
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleNextPage}
                    disabled={skip + limit >= total}
                  >
                    下一页
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
