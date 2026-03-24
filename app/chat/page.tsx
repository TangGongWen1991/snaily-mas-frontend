"use client"

import { ChatEnhanced } from "@/components/chat/chat-enhanced"
import { AppLayout } from "@/components/layout/app-layout"
import AuthGuard from "@/components/auth-guard"

export default function ChatPage() {
  return (
    <AuthGuard>
      <AppLayout>
        <ChatEnhanced />
      </AppLayout>
    </AuthGuard>
  )
}

