"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  Users,
  Shield,
  FolderTree,
  Settings,
  LayoutDashboard,
  LogOut,
  Database,
} from "lucide-react"
import { Button } from "@/components/ui/button"

const adminRoutes = [
  {
    label: "仪表盘",
    icon: LayoutDashboard,
    href: "/admin",
  },
  {
    label: "用户管理",
    icon: Users,
    href: "/admin/users",
  },
  {
    label: "角色管理",
    icon: Shield,
    href: "/admin/roles",
  },
  {
    label: "分组管理",
    icon: FolderTree,
    href: "/admin/groups",
  },
  {
    label: "知识库管理",
    icon: Database,
    href: "/admin/knowledge-bases",
  },
  {
    label: "系统设置",
    icon: Settings,
    href: "/admin/settings",
  },
]

export function AdminSidebar() {
  const pathname = usePathname()

  return (
    <div className="space-y-4 py-4 flex flex-col h-full bg-slate-900 text-white">
      <div className="px-3 py-2">
        <Link href="/admin" className="flex items-center mb-6">
          <h2 className="text-xl font-bold tracking-tight">
            管理后台
          </h2>
        </Link>
        
        <div className="space-y-1">
          {adminRoutes.map((route) => (
            <Link
              key={route.href}
              href={route.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                pathname === route.href
                  ? "bg-slate-800 text-white"
                  : "text-slate-400 hover:bg-slate-800 hover:text-white"
              )}
            >
              <route.icon className="h-5 w-5" />
              {route.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-auto px-3">
        <Button
          variant="ghost"
          className="w-full justify-start text-slate-400 hover:text-white hover:bg-slate-800"
          onClick={() => {
            // 退出登录逻辑
            window.location.href = "/"
          }}
        >
          <LogOut className="h-4 w-4 mr-2" />
          返回前台
        </Button>
      </div>
    </div>
  )
}