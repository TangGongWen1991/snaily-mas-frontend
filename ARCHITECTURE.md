# Snaily-MAS 前端架构设计文档

## 1. 概述

Snaily-MAS 前端是基于 **Next.js 16** 构建的现代化 AI 助手界面，采用 App Router 架构，集成 Vercel AI SDK。

### 1.1 技术栈

| 技术 | 版本 | 用途 |
|------|------|------|
| Next.js | 16.0.1 | React 框架 |
| React | 19.2.0 | UI 库 |
| TypeScript | 5.x | 类型系统 |
| AI SDK | 6.0.0-beta | AI 集成 |
| AI Elements | latest | AI UI 组件 |
| shadcn/ui | latest | UI 组件库 |
| Tailwind CSS | 4.x | CSS 框架 |
| pnpm | - | 包管理器 |

### 1.2 核心特性

- 🤖 **AI 对话**: 流式输出、实时响应
- 💬 **多模式支持**: 基础/RAG/工作流/深度研究
- 📱 **响应式设计**: 适配各种屏幕尺寸
- 🌓 **主题切换**: 浅色/深色模式
- 💾 **会话管理**: 本地持久化
- 🔀 **消息分支**: 多版本切换
- 📚 **来源展示**: RAG 文档来源
- 🧠 **推理过程**: AI 思考展示
- 🛠️ **工具调用**: 可视化执行

---

## 2. 架构设计

### 2.1 整体架构

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend Architecture                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                    Next.js App Router                     │   │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐       │   │
│  │  │  /chat  │ │  /rag   │ │/workflow│ │ /deep   │       │   │
│  │  │         │ │         │ │         │ │ /research│       │   │
│  │  └─────────┘ └─────────┘ └─────────┘ └─────────┘       │   │
│  └──────────────────────────────────────────────────────────┘   │
│                              │                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                      Providers                             │   │
│  │  ┌─────────────┐  ┌──────────────┐  ┌─────────────┐     │   │
│  │  │ThemeProvider│  │SessionProvider│  │ AIProvider │     │   │
│  │  └─────────────┘  └──────────────┘  └─────────────┘     │   │
│  └──────────────────────────────────────────────────────────┘   │
│                              │                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                    Components                              │   │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐    │   │
│  │  │ai-elements│ │   chat   │ │  layout  │ │    ui    │    │   │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘    │   │
│  └──────────────────────────────────────────────────────────┘   │
│                              │                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                       Lib                                  │   │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐    │   │
│  │  │types.ts  │ │ session.ts│ │api-client│ │ utils.ts │    │   │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘    │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 2.2 数据流

```
User Input → PromptInput → API Route → Backend (LLM)
                                    ↓
                                  SSE Stream
                                    ↓
                    UI Update ← Message Response
```

---

## 3. 目录结构

```
frontend/
├── app/                          # Next.js App Router
│   ├── api/chat/                # AI Chat API 路由
│   │   └── route.ts            # POST /api/chat
│   ├── chat/                    # 聊天页面
│   │   └── page.tsx            # 主页
│   ├── rag/                     # RAG 页面
│   │   └── page.tsx
│   ├── workflows/               # 工作流页面
│   │   └── page.tsx
│   ├── deep-research/           # 深度研究页面
│   │   └── page.tsx
│   ├── admin/                   # 管理后台
│   │   ├── layout.tsx          # 管理后台布局
│   │   ├── login/              # 登录页
│   │   │   └── page.tsx
│   │   ├── page.tsx            # 仪表盘
│   │   ├── users/              # 用户管理
│   │   │   └── page.tsx
│   │   ├── roles/              # 角色管理
│   │   │   └── page.tsx
│   │   ├── groups/             # 分组管理
│   │   │   └── page.tsx
│   │   ├── tenants/            # 租户管理
│   │   │   └── page.tsx
│   │   ├── settings/           # 系统设置
│   │   │   └── page.tsx
│   │   └── audit-logs/         # 审计日志
│   │       └── page.tsx
│   ├── layout.tsx              # 根布局
│   ├── page.tsx                # 首页重定向
│   └── globals.css             # 全局样式
│
├── components/
│   ├── ai-elements/            # AI Elements 组件
│   │   ├── conversation/        # 对话容器
│   │   ├── message/            # 消息组件
│   │   ├── prompt-input/       # 输入框
│   │   ├── suggestion/         # 建议提示
│   │   ├── sources/            # 来源展示
│   │   ├── reasoning/          # 推理过程
│   │   ├── model-selector/     # 模型选择
│   │   └── ...
│   │
│   ├── chat/                    # 聊天组件
│   │   ├── chat-panel.tsx      # 主面板
│   │   ├── chat-header.tsx     # 头部
│   │   ├── chat-mode-selector.tsx  # 模式选择
│   │   └── chat-right-panel.tsx   # 右侧面板
│   │
│   ├── layout/                  # 布局组件
│   │   ├── app-layout.tsx      # 全局布局
│   │   ├── app-header.tsx      # 顶部导航
│   │   └── app-sidebar.tsx     # 侧边栏
│   │
│   ├── admin/                   # 管理后台组件
│   │   ├── admin-sidebar.tsx   # 管理侧边栏
│   │   ├── admin-header.tsx    # 管理头部
│   │   ├── data-table.tsx      # 数据表格
│   │   ├── user-form.tsx       # 用户表单
│   │   ├── role-form.tsx       # 角色表单
│   │   ├── group-form.tsx      # 分组表单
│   │   └── stats-card.tsx      # 统计卡片
│   │
│   └── ui/                      # shadcn/ui 组件
│       ├── button.tsx
│       ├── input.tsx
│       ├── dialog.tsx
│       └── ...
│
├── lib/                         # 工具库
│   ├── types.ts                # 类型定义
│   ├── session.ts              # 会话管理
│   ├── api-client.ts           # API 客户端
│   └── utils.ts                # 工具函数
│
├── providers/                   # React Context
│   ├── theme-provider.tsx      # 主题 Provider
│   └── session-provider.tsx    # 会话 Provider
│
├── public/                     # 静态资源
│
├── package.json
├── next.config.ts
├── tailwind.config.ts
└── tsconfig.json
```

---

## 4. 核心组件

### 4.1 AI Elements 组件

**已集成组件：**

| 组件 | 路径 | 功能 |
|------|------|------|
| Conversation | ai-elements/conversation | 对话容器 |
| Message | ai-elements/message | 消息展示 |
| MessageBranch | ai-elements/message-branch | 消息分支 |
| PromptInput | ai-elements/prompt-input | 输入框 |
| Suggestion | ai-elements/suggestion | 建议提示 |
| Sources | ai-elements/sources | 来源展示 |
| Reasoning | ai-elements/reasoning | 推理过程 |
| ModelSelector | ai-elements/model-selector | 模型选择 |

### 4.2 聊天组件

```tsx
// 使用示例
import { ChatPanel } from "@/components/chat/chat-panel"
import { ChatModeSelector } from "@/components/chat/chat-mode-selector"

export default function ChatPage() {
  return (
    <AppLayout>
      <ChatModeSelector />
      <ChatPanel />
    </AppLayout>
  )
}
```

### 4.3 Providers

```tsx
// 根布局使用
import { ThemeProvider } from "@/providers/theme-provider"
import { SessionProvider } from "@/providers/session-provider"

export default function RootLayout({ children }) {
  return (
    <ThemeProvider>
      <SessionProvider>
        {children}
      </SessionProvider>
    </ThemeProvider>
  )
}
```

---

## 5. 状态管理

### 5.1 会话管理 (`lib/session.ts`)

```typescript
interface ChatSession {
  id: string
  messages: Message[]
  mode: AgentMode
  createdAt: Date
  updatedAt: Date
}

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  reasoning?: string
  sources?: string[]
  timestamp: Date
}
```

### 5.2 API 客户端 (`lib/api-client.ts`)

**用户端 API：**

```typescript
// 聊天
const response = await sendChatMessage(message, mode)

// RAG
const result = await queryRAG(kbIds, question)
```

**管理端 API：**

```typescript
// 用户管理
const users = await fetchUsers()
const user = await createUser(userData)
await updateUser(userId, userData)
await deleteUser(userId)

// 角色管理
const roles = await fetchRoles()
const role = await createRole(roleData)
await updateRole(roleId, roleData)
await deleteRole(roleId)

// 分组管理
const groups = await fetchGroups()
const group = await createGroup(groupData)

// 租户管理
const tenants = await fetchTenants()
const tenant = await createTenant(tenantData)

// 系统设置
const config = await getSystemConfig()
await updateSystemConfig(configData)

// 审计日志
const logs = await getAuditLogs(query)
const stats = await getAuditLogStats(days)
```

---

## 6. 页面路由

### 6.1 用户端路由 (`/`)

| 路径 | 组件 | 功能 | 描述 |
|------|------|------|------|
| `/` | page.tsx | 首页重定向 | 自动跳转到 /chat |
| `/chat` | chat/page.tsx | AI 对话 | 基础 Agent 聊天界面 |
| `/rag` | rag/page.tsx | RAG 问答 | 知识库检索问答 |
| `/deep-research` | deep-research/page.tsx | 深度研究 | 多智能体协作研究 |

### 6.2 管理后台路由 (`/admin`)

| 路径 | 组件 | 功能 | 描述 |
|------|------|------|------|
| `/admin` | admin/page.tsx | 仪表盘 | 系统概览统计 |
| `/admin/login` | admin/login/page.tsx | 登录页 | 管理员登录 |
| `/admin/users` | admin/users/page.tsx | 用户管理 | 用户 CRUD 操作 |
| `/admin/roles` | admin/roles/page.tsx | 角色管理 | 角色 CRUD + 权限 |
| `/admin/groups` | admin/groups/page.tsx | 分组管理 | 用户分组 |
| `/admin/tenants` | admin/tenants/page.tsx | 租户管理 | 多租户管理 |
| `/admin/settings` | admin/settings/page.tsx | 系统设置 | 系统配置 |
| `/admin/audit-logs` | admin/audit-logs/page.tsx | 审计日志 | 操作日志记录 |

### 6.3 用户端功能模块

#### 6.3.1 聊天模块 (`/chat`)

**功能特性：**
- 🤖 智能对话：基于 LangChain Agent 的 AI 聊天
- 🔄 流式输出：实时显示 AI 响应
- 🛠️ 工具调用：时间、计算器、网络搜索
- 💬 多模式切换：基础模式、RAG 模式
- 💾 会话管理：本地持久化保存会话历史
- 🔀 消息分支：支持消息版本切换
- 📚 来源展示：RAG 模式显示引用来源
- 🧠 推理过程：显示 AI 思考过程
- 📎 附件上传：支持文件上传
- 🎯 建议提示：快捷输入建议

**核心组件：**
- `ChatPanel` - 主对话面板
- `ChatHeader` - 头部（模式选择）
- `ChatModeSelector` - 模式选择器
- `PromptInput` - 输入框
- `Message` - 消息展示
- `Reasoning` - 推理过程
- `Sources` - 来源展示
- `ModelSelector` - 模型选择

#### 6.3.2 RAG 知识库模块 (`/rag`)

**功能特性：**
- 📚 知识库选择：多知识库同时检索
- 🔍 智能问答：基于向量相似度
- 📄 文档来源：显示引用文档
- 🔢 多知识库：支持同时检索多个知识库

**核心组件：**
- `KnowledgeBaseSelector` - 知识库选择器
- `RAGChatPanel` - RAG 对话面板
- `Sources` - 来源展示

#### 6.3.3 深度研究模块 (`/deep-research`)

**功能特性：**
- 🔬 多智能体协作：Web 研究员 + 文档分析师 + 报告撰写
- 🌐 网络搜索：自动搜索相关资源
- 📊 报告生成：结构化研究报告
- 📁 文件下载：导出研究成果

**核心组件：**
- `DeepResearchPanel` - 研究面板
- `ResearchProgress` - 研究进度
- `ResearchReport` - 研究报告

### 6.4 管理后台功能模块

#### 6.4.1 仪表盘 (`/admin`)

**功能特性：**
- 📊 系统统计：用户数、角色数、分组数
- 📈 数据可视化：图表展示
- 🔔 审计统计：操作日志概览

#### 6.4.2 用户管理 (`/admin/users`)

**功能特性：**
- 👥 用户列表：分页展示
- ➕ 添加用户：创建新用户
- ✏️ 编辑用户：修改用户信息
- 🗑️ 删除用户：删除用户
- 🔑 角色分配：分配用户角色
- 👥 分组管理：用户分组
- 📥 导入导出：批量导入导出用户
- 🔍 搜索筛选：按条件搜索

#### 6.4.3 角色管理 (`/admin/roles`)

**功能特性：**
- 🎭 角色列表：展示所有角色
- ➕ 创建角色：新建角色
- ✏️ 编辑角色：修改角色
- 🗑️ 删除角色：删除角色
- 🔐 权限分配：配置角色权限
- 📥 导入导出：批量导入导出

#### 6.4.4 分组管理 (`/admin/groups`)

**功能特性：**
- 👥 分组列表：展示所有分组
- ➕ 创建分组：新建用户分组
- ✏️ 编辑分组：修改分组
- 🗑️ 删除分组：删除分组
- 👥 成员管理：管理分组用户
- 🎭 角色分配：配置分组角色

#### 6.4.5 租户管理 (`/admin/tenants`)

**功能特性：**
- 🏢 租户列表：多租户管理
- ➕ 创建租户：新建租户
- ✏️ 编辑租户：修改租户
- 🗑️ 删除租户：删除租户
- 👥 租户用户：查看租户用户

#### 6.4.6 系统设置 (`/admin/settings`)

**功能特性：**
- ⚙️ 配额设置：用户数、分组数、角色数限制
- 🔓 注册设置：开放/关闭用户注册
- 👤 访客设置：是否允许访客聊天
- 📧 通知设置：邮件通知开关
- 📝 审计设置：审计日志开关

#### 6.4.7 审计日志 (`/admin/audit-logs`)

**功能特性：**
- 📝 操作日志：记录所有管理操作
- 🔍 筛选查询：按时间、类型、资源筛选
- 📊 统计分析：操作统计图表
- 📥 日志导出：导出日志记录

### 6.2 创建新页面

```bash
# 1. 创建页面目录
mkdir -p app/new-feature

# 2. 创建页面文件
touch app/new-feature/page.tsx

# 3. 使用 AppLayout
import { AppLayout } from "@/components/layout/app-layout"

export default function NewFeaturePage() {
  return (
    <AppLayout>
      <div>新功能内容</div>
    </AppLayout>
  )
}

# 4. 添加导航
# 编辑 components/layout/app-sidebar.tsx
```

---

## 7. AI SDK 集成

### 7.1 Chat API 路由

```typescript
// app/api/chat/route.ts
import { openai } from '@ai-sdk/openai'
import { generateText } from 'ai'

export async function POST(req: Request) {
  const { message, mode } = await req.json()
  
  const result = await generateText({
    model: openai('gpt-4o'),
    prompt: message,
    temperature: 0.7
  })
  
  return Response.json({ 
    message: result.text 
  })
}
```

### 7.2 流式响应

```typescript
export async function POST(req: Request) {
  const stream = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: message }],
    stream: true
  })
  
  return new Response(stream.toReadableStream(), {
    headers: { 'Content-Type': 'text/event-stream' }
  })
}
```

---

## 8. 样式系统

### 8.1 Tailwind CSS

```tsx
// 使用 Tailwind 类名
<div className="flex flex-col h-screen">
  <header className="border-b px-4 py-3">
    应用头部
  </header>
  <main className="flex-1 overflow-auto">
    内容区域
  </main>
</div>
```

### 8.2 主题支持

```tsx
// 使用深色模式
<div className="dark:bg-gray-900 dark:text-white">
  内容
</div>
```

---

## 9. 配置

### 9.1 环境变量

```bash
# .env.local
NEXT_PUBLIC_API_URL=http://localhost:8000

# 可选
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
```

### 9.2 Next.js 配置

```typescript
// next.config.ts
export default defineNextConfig({
  reactStrictMode: true,
  images: {
    domains: ['api.openai.com']
  }
})
```

---

## 10. 开发指南

### 10.1 添加新组件

```bash
# 1. 在 components 目录创建
touch components/ui/my-component.tsx

# 2. 定义组件
export function MyComponent({ title }) {
  return <div>{title}</div>
}

# 3. 在页面中使用
import { MyComponent } from "@/components/ui/my-component"
```

### 10.2 添加新功能模式

```typescript
// 1. 在 lib/types.ts 添加类型
export type AgentMode = 
  | 'basic-agent'
  | 'rag'
  | 'workflow'
  | 'deep-research'
  | 'guarded'
  | 'new-mode'

// 2. 在 lib/session.ts 添加配置
const modeConfig: Record<AgentMode, ModeConfig> = {
  'new-mode': {
    label: '新模式',
    description: '描述',
    icon: NewIcon
  }
}

// 3. 在 chat-mode-selector.tsx 添加 UI
```

---

## 11. 部署

### 11.1 开发环境

```bash
pnpm dev
# 访问 http://localhost:3000
```

### 11.2 生产构建

```bash
pnpm build
pnpm start
```

### 11.3 Docker 部署

详见 `Dockerfile` 和 `docker-compose.yml`

---

*文档版本: 1.1.0*  
*最后更新: 2026-03-15*
