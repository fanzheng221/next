# 技术栈说明 - StoryForge AI

## 技术栈总览

### 前端技术栈

```json
{
  "框架": "Next.js 16 (App Router)",
  "UI库": "Shadcn/ui (Radix UI) + Tailwind CSS",
  "样式": "Tailwind CSS v4 + CSS Variables",
  "状态": "Zustand + React Query",
  "动画": "Framer Motion",
  "表单": "React Hook Form + Zod",
  "图标": "Lucide React"
}
```

### 后端技术栈

```json
{
  "运行时": "Node.js 20+",
  "API框架": "Next.js API Routes",
  "数据库": "PostgreSQL 15+",
  "ORM": "Prisma 6",
  "缓存": "Redis 7+",
  "队列": "Bull (Redis-based)",
  "文件存储": "AWS S3 / Cloudflare R2",
  "实时通信": "Pusher / Socket.io",
  "认证": "NextAuth.js v5"
}
```

### AI服务栈

| 功能         | 技术选择               | 说明               |
| ------------ | ---------------------- | ------------------ |
| **小说生成** | 智谱AI GLM-4           | 中文优化的文本生成 |
| **分镜分析** | Gemini Flash系列       | 强大的视觉理解能力 |
| **图像生成** | Gemini Nano Banana系列 | 官方原生图片生成   |
| **语音合成** | Edge TTS               | 集成高质量中文语音 |
| **视频生成** | Gemini Veo 3.1         | 官方视频生成模型   |
| **视频渲染** | FFmpeg                 | 专业视频处理       |

---

## AI 编排架构

| 功能            | 技术选择            | 说明                 |
| --------------- | ------------------- | -------------------- |
| **AI 链式调用** | LangChain           | 统一的 AI 编排框架   |
| **提示词模板**  | LangChain Templates | 模板化提示词管理     |
| **记忆管理**    | LangChain Memory    | 创作记忆和上下文管理 |
| **Runnable**    | LangChain Runnable  | 可组合的 AI 执行单元 |

**关键组件**:

- `RunnableSequence`: 顺序执行多个 AI 步骤
- `ChatPromptTemplate`: 结构化提示词模板
- `ConversationBufferMemory`: 对话历史管理
- `StringOutputParser`: 文本输出解析

**文件位置**: `src/lib/ai/langchain/`

---

---

## 1. 前端技术详解

### 1.1 Next.js 16

**选择理由**:

- App Router 提供更好的性能和开发体验
- Server Components 减少客户端 JavaScript
- 内置图片优化和字体优化
- 强大的路由系统和中间件支持

**关键配置**:

```typescript
// next.config.ts
export default {
  reactStrictMode: true,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
```

### 1.2 Shadcn/ui (Radix UI)

**选择理由**:

- 基于 Radix UI 原语构建，性能优秀
- 无障碍友好，完全可访问
- 高度可定制，与 Tailwind CSS 完美集成
- 模块化设计，按需导入

**主要组件**:

- Button, Input, Dialog (Radix UI)
- Card, Tabs, Select, Slider, Progress (Radix UI)
- Label, Badge (Radix UI)
- 自定义组件: Modal (Ant Design 兼容 API), Spin, Empty, Tag

**设计系统**:

- Glassmorphism (玻璃态) 主要设计语言
- Cinema Dark + Play Red 色彩主题
- Tailwind CSS v4 样式配置 (`@theme inline`)
- CSS Variables 主题管理

### 1.3 Tailwind CSS

**选择理由**:

- 快速开发 UI
- 响应式设计简单
- 易于定制主题
- 生产环境体积小

**设计系统**:

```css
/* globals.css */
@layer base {
  :root {
    --color-bg-primary: #0a0a0f;
    --color-bg-secondary: #12121a;
    --color-bg-tertiary: #1a1a24;
    --color-text-primary: #ffffff;
    --color-text-secondary: #a0a0b0;
    --color-border: #2a2a3a;
    --color-primary: #3b82f6;
    --color-success: #22c55e;
    --color-warning: #f59e0b;
    --color-error: #ef4444;
  }
}
```

### 1.4 Zustand + React Query

**Zustand** (客户端状态):

- 简单的 API
- 无需 Provider 包装
- 支持 TypeScript
- 适合管理 UI 状态

**React Query** (服务端状态):

- 自动缓存和重新验证
- 乐观更新
- 分页和无限滚动支持
- 并行和依赖查询

---

## 2. 后端技术详解

### 2.1 Next.js API Routes

**设计原则**:

- RESTful API 设计
- 统一的错误处理
- 请求验证 (Zod)
- 用户认证和授权

**示例结构**:

```
/api
├── novels/
│   ├── route.ts           # GET/POST 列表/创建
│   └── [id]/
│       ├── route.ts       # GET/PUT/DELETE
│       └── outline/
│           └── route.ts   # POST 生成大纲
├── storyboards/
├── videos/
└── workflows/
```

### 2.2 Prisma ORM

**选择理由**:

- 类型安全的数据库访问
- 优秀的迁移管理
- 支持多种数据库
- 强大的关系查询

**核心模型**:

```prisma
model User {
  id           String   @id @default(cuid())
  email        String   @unique
  name         String?
  password     String?
  subscription Subscription @default(FREE)
  credits      Int      @default(100)
  novels       Novel[]
  videos       Video[]
  projects     Project[]
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
}

model Novel {
  id          String      @id @default(cuid())
  title       String
  genre       String
  style       String
  status      NovelStatus @default(DRAFT)
  userId      String
  user        User        @relation(fields: [userId], references: [id])
  outline     Outline?
  chapters    Chapter[]
  storyboard  Storyboard?
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt
}
```

### 2.3 NextAuth.js v5

**认证流程**:

```
用户访问 /dashboard
    ↓
检查登录状态 (useSession)
    ↓
未登录 → 显示登录弹窗 (Modal)
    ↓
用户输入邮箱密码
    ↓
POST /api/auth/signin
    ↓
验证成功 → 创建 Session
    ↓
重定向回 /dashboard
```

**配置**:

```typescript
// src/lib/auth.ts
import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { compare } from 'bcryptjs';

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      authorize: async (credentials) => {
        // 验证逻辑
      },
    }),
  ],
  pages: {
    signIn: '/auth/signin',
  },
  session: {
    strategy: 'jwt',
  },
});
```

---

## 3. AI 服务详解

### 3.1 智谱AI GLM-4

**模型选择**:

| 模型        | 用途       | 成本 (元/千tokens) |
| ----------- | ---------- | ------------------ |
| GLM-4-Flash | 快速生成   | 0.0001 / 0.0002    |
| GLM-4-Air   | 高质量生成 | 0.001 / 0.002      |
| GLM-4       | 复杂任务   | 0.01 / 0.01        |

**使用场景**:

- 小说大纲生成
- 章节内容创作
- 人物设定生成
- 内容润色优化

**配置**:

```bash
ZHIPUAI_API_KEY=your-api-key
ZHIPUAI_API_BASE=https://open.bigmodel.cn/api/paas/v4/
```

### 3.2 Gemini 系列

**文本生成模型**:

| 模型                  | RPM  | TPM | 优先级     |
| --------------------- | ---- | --- | ---------- |
| gemini-2.0-flash-lite | 4000 | 4M  | 1 (最快)   |
| gemini-2.0-flash      | 2000 | 4M  | 2          |
| gemini-2.5-flash      | 1000 | 1M  | 3          |
| gemini-2.5-pro        | 150  | 2M  | 4 (高质量) |

**图像生成模型**:

| 模型                       | 分辨率   | RPM | 特殊功能             |
| -------------------------- | -------- | --- | -------------------- |
| gemini-2.5-flash-image     | 1024px   | 15  | 快速批量             |
| gemini-3-pro-image-preview | 1K/2K/4K | 10  | 思考模式、Google搜索 |

**配置**:

```bash
GEMINI_API_KEY=your-api-key
```

### 3.3 Edge TTS

**中文语音列表**:

| 语音名称             | 性别 | 适用场景   |
| -------------------- | ---- | ---------- |
| zh-CN-XiaoxiaoNeural | 女   | 通用、年轻 |
| zh-CN-YunxiNeural    | 男   | 通用、年轻 |
| zh-CN-YunjianNeural  | 男   | 叙述、沉稳 |
| zh-CN-XiaoyiNeural   | 女   | 童声、活泼 |
| zh-CN-YunyangNeural  | 男   | 成熟、稳重 |

**配置**:

```bash
EDGE_TTS_VOICE=zh-CN-XiaoxiaoNeural
EDGE_TTS_RATE=0
EDGE_TTS_PITCH=0
EDGE_TTS_VOLUME=0
```

### 3.4 FFmpeg

**核心功能**:

- 图像序列转视频
- 音视频合成
- 字幕添加
- 水印添加
- 视频裁剪和拼接
- 格式转换

**配置**:

```bash
FFMPEG_PATH=/usr/bin/ffmpeg
FFPROBE_PATH=/usr/bin/ffprobe
```

### 3.5 AI 编排架构

| 功能            | 技术选择            | 说明                 |
| --------------- | ------------------- | -------------------- |
| **AI 链式调用** | LangChain           | 统一的 AI 编排框架   |
| **提示词模板**  | LangChain Templates | 模板化提示词管理     |
| **记忆管理**    | LangChain Memory    | 创作记忆和上下文管理 |
| **Runnable**    | LangChain Runnable  | 可组合的 AI 执行单元 |

**关键组件**:

- `RunnableSequence`: 顺序执行多个 AI 步骤
- `ChatPromptTemplate`: 结构化提示词模板
- `ConversationBufferMemory`: 对话历史管理
- `StringOutputParser`: 文本输出解析

**文件位置**: `src/lib/ai/langchain`

---

## 4. 开发工具

### 4.1 TypeScript

**配置**:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

### 4.2 ESLint + Prettier

**ESLint 配置**:

```json
{
  "extends": ["next/core-web-vitals", "prettier"],
  "rules": {
    "react/no-unescaped-entities": "off",
    "@next/next/no-page-custom-font": "off"
  }
}
```

**Prettier 配置**:

```json
{
  "semi": false,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "es5",
  "printWidth": 100
}
```

---

## 5. 部署技术

### 5.1 Vercel

**优势**:

- Next.js 官方平台
- 零配置部署
- 全球 CDN
- 自动 HTTPS
- 边缘函数支持

**环境变量**:

```bash
DATABASE_URL=
ZHIPUAI_API_KEY=
GEMINI_API_KEY=
NEXTAUTH_SECRET=
NEXTAUTH_URL=
```

### 5.2 Docker

**Dockerfile**:

```dockerfile
FROM node:20-alpine AS base

# 安装依赖
FROM base AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN corepack enable pnpm && pnpm install --frozen-lockfile

# 构建
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN corepack enable pnpm && pnpm build

# 运行
FROM base AS runner
WORKDIR /app
ENV NODE_ENV production
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000
CMD ["node", "server.js"]
```

---

## 6. 性能优化

### 6.1 前端优化

- 图片优化 (Next.js Image)
- 代码分割 (动态导入)
- 懒加载 (React.lazy)
- 虚拟滚动 (react-window)
- 缓存策略 (React Query)

### 6.2 后端优化

- 数据库索引
- 查询优化 (Prisma select)
- 连接池配置
- Redis 缓存
- CDN 静态资源

### 6.3 AI 优化

- 请求批处理
- 流式生成
- 结果缓存
- 速率限制管理
- 自动重试和降级

---

_文档版本: 1.0.0_
_最后更新: 2026-01-26_
