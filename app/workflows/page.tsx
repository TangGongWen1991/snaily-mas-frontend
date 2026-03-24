import { AppLayout } from "@/components/layout/app-layout"
import AuthGuard from "@/components/auth-guard"
import { Construction } from "lucide-react"

export default function WorkflowsPage() {
  return (
    <AuthGuard>
      <AppLayout>
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <Construction className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-2xl font-semibold mb-2">工作流模块</h2>
            <p className="text-muted-foreground">正在建设中，敬请期待...</p>
          </div>
        </div>
      </AppLayout>
    </AuthGuard>
  )
}