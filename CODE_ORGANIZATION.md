# 代码组织规范 - StoryForge AI

## 目录结构规范

```
src/
├── app/                      # Next.js App Router (页面和API路由)
│   ├── api/                 # API 路由
│   │   ├── novels/         # 小说相关 API
│   │   ├── storyboards/    # 分镜相关 API
│   │   ├── videos/         # 视频相关 API
│   │   ├── workflow/       # 工作流执行 API
│   │   ├── workflows/      # 工作流管理 API
│   │   ├── auth/           # 认证 API
│   │   └── tts/            # TTS API
│   ├── dashboard/          # 控制台页面
│   │   ├── novels/         # 小说管理页面
│   │   ├── storyboards/    # 分镜管理页面
│   │   ├── videos/         # 视频管理页面
│   │   ├── workflow/       # 工作流执行页面
│   │   └── workflows/      # 工作流列表页面
│   ├── layout.tsx          # 根布局
│   └── page.tsx            # 首页
│
├── components/              # React 组件
│   ├── auth/               # 认证相关组件
│   ├── layout/             # 布局组件
│   ├── ui/                 # UI 组件库
│   │   ├── button/         # 按钮组件
│   │   ├── input/          # 输入组件
│   │   ├── card/           # 卡片组件
│   │   └── ...
│   └── index.ts            # 组件导出
│
├── hooks/                   # React Hooks
│   ├── use-ai.ts           # AI 相关 hooks
│   ├── use-auth-required.ts # 认证 hooks
│   ├── use-novels.ts       # 小说 hooks
│   ├── use-storyboards.ts  # 分镜 hooks
│   ├── use-videos.ts       # 视频 hooks
│   └── index.ts            # hooks 导出
│
├── lib/                     # 核心库代码
│   ├── ai/                  # AI 服务层
│   │   ├── index.ts         # AI 统一接口
│   │   ├── gemini/          # Gemini 客户端
│   │   ├── zhipuai/         # 智谱 AI 客户端
│   │   ├── tts/             # TTS 客户端
│   │   └── sdxl/            # SDXL 客户端（备用）
│   ├── services/            # 业务服务层
│   │   ├── novelService.ts  # 小说服务
│   │   ├── storyboardService.ts # 分镜服务
│   │   └── ttsService.ts    # TTS 服务
│   ├── db/                  # 数据库
│   │   └── prisma.ts        # Prisma 客户端
│   ├── storage/             # 存储服务
│   │   └── s3.ts            # AWS S3
│   ├── ffmpeg/              # FFmpeg 封装
│   │   ├── client.ts        # FFmpeg 客户端
│   │   └── index.ts         # 导出
│   ├── queue/               # 队列服务（TODO）
│   ├── auth.ts              # 认证工具
│   └── utils.ts             # 工具函数
│
├── modules/                 # 业务模块
│   ├── novel-generator/     # 小说生成器
│   ├── storyboard-generator/# 分镜生成器
│   ├── video-composer/      # 视频合成器
│   ├── workflow/            # 工作流引擎
│   └── index.ts             # 模块导出
│
├── stores/                  # 状态管理 (Zustand)
│   ├── novelStore.ts       # 小说状态
│   ├── storyboardStore.ts  # 分镜状态
│   ├── videoStore.ts       # 视频状态
│   ├── projectStore.ts     # 项目状态
│   ├── uiStore.ts          # UI 状态
│   └── index.ts            # store 导出
│
├── types/                   # TypeScript 类型定义
│   ├── novel.ts            # 小说类型
│   ├── storyboard.ts       # 分镜类型
│   ├── video.ts            # 视频类型
│   └── project.ts          # 项目类型
│
└── generated/              # 自动生成文件
    └── prisma/             # Prisma 生成文件
```

## 文件命名规范

### 组件文件

- 页面组件: `page.tsx` (Next.js App Router 约定)
- 布局组件: `layout.tsx`
- 加载组件: `loading.tsx`
- 错误组件: `error.tsx`
- 普通组件: PascalCase, 如 `NovelCard.tsx`
- Hook 文件: `use-` 前缀, 如 `useNovels.ts`

### API 路由文件

```
api/
├── [resource]/
│   ├── route.ts           # 集合路由 (GET/POST 列表, POST 创建)
│   └── [id]/
│       ├── route.ts       # 单项路由 (GET/PUT/DELETE)
│       └── [action]/
│           └── route.ts   # 动作路由 (POST 触发特定操作)
```

示例:
- `/api/novels/route.ts` - 获取列表、创建
- `/api/novels/[id]/route.ts` - 获取、更新、删除
- `/api/novels/[id]/outline/generate/route.ts` - 生成大纲
- `/api/workflows/list/route.ts` - 工作流列表
- `/api/workflows/[id]/resume/route.ts` - 恢复工作流

### 类型文件

- 与 Prisma Model 同名: `novel.ts`, `video.ts` 等
- 包含导出的枚举和接口定义

## 代码分层原则

### 1. 表现层 (Components/Pages)

**职责**: UI 渲染、用户交互、状态展示

**规则**:
- 不直接调用 AI 服务
- 通过 API Routes 或 Hooks 获取数据
- 使用 Zustand store 管理本地状态

**示例**:
```typescript
// ✅ 正确
const { data } = useSWR('/api/novels')
const createNovel = useNovelStore(state => state.createNovel)

// ❌ 错误
const result = await aiService.generateText(...)
```

### 2. API 路由层 (app/api)

**职责**: 请求验证、权限检查、调用业务逻辑

**规则**:
- 验证用户认证 (session)
- 验证请求参数
- 调用业务模块
- 返回标准化响应

**示例**:
```typescript
// ✅ 正确
export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user) return unauthorized()

  const body = await req.json()
  const result = await workflowEngine.executeNovelToVideoWorkflow({
    ...body,
    userId: session.user.id
  })
  return NextResponse.json(result)
}

// ❌ 错误 (直接在 API 中写业务逻辑)
const outline = await zhipuai.generateText(...)
```

### 3. 业务逻辑层 (Modules/Services)

**职责**: 核心业务流程、AI 调用编排

**规则**:
- 模块化、可复用
- 通过 `AIService` 调用 AI
- 不包含 Next.js 特定代码

**示例**:
```typescript
// ✅ 正确 (在 module 中)
class NovelGenerator {
  async generateOutline(config) {
    const result = await aiService.generateNovelOutline(config)
    return result
  }
}

// ❌ 错误 (直接调用底层 AI)
const result = await zhipuai.chat.completions.create(...)
```

### 4. AI 服务层 (lib/ai)

**职责**: 统一 AI 调用接口、屏蔽厂商差异

**规则**:
- 每个厂商独立文件夹
- 统一的错误处理
- 速率限制管理

**示例**:
```typescript
// ✅ 正确 (通过统一接口)
const result = await aiService.generateNovelOutline({...})

// ❌ 错误 (直接调用厂商 API)
const result = await zhipuai.chat.completions.create(...)
```

## 数据流规范

### 请求流向

```
用户操作 → 组件 → API 路由 → 业务模块 → AI 服务 → 外部 API
                ↓           ↓          ↓          ↓
              更新 Store   数据持久化   进度回调   返回结果
```

### 示例: 创建小说工作流

1. **用户点击创建** → `components/novels/NovelForm.tsx`
2. **调用 Hook** → `hooks/use-novels.ts` → `createNovel()`
3. **发送请求** → `app/api/novels/route.ts` → POST
4. **调用业务** → `modules/novel-generator/` → `generateOutline()`
5. **调用 AI** → `lib/ai/index.ts` → `generateNovelOutline()`
6. **调用厂商** → `lib/ai/zhipuai/client.ts` → `generateText()`
7. **保存数据** → `prisma.novel.create()`
8. **更新状态** → `stores/novelStore.ts` → `addNovel()`
9. **返回响应** → 逐层返回到组件

## 错误处理规范

### 分层错误处理

| 层级 | 错误类型 | 处理方式 |
|------|---------|---------|
| AI 服务层 | API 错误、超时 | 重试、降级、返回友好错误 |
| 业务模块 | 业务逻辑错误 | 抛出业务异常、记录日志 |
| API 路由 | 验证错误、权限错误 | 返回 4xx 状态码和错误信息 |
| 组件层 | 显示错误 | Toast 通知、错误边界 |

### 统一错误响应格式

```typescript
// 成功响应
{ success: true, data: T }

// 错误响应
{ success: false, error: string, code?: string }
```

## 性能优化建议

### 1. AI 调用优化

- 使用流式生成 (Stream) 提升响应速度
- 批量处理时控制并发数
- 实现请求缓存和结果复用

### 2. 数据库优化

- 使用 Prisma 的 `select` 只查询需要的字段
- 大文本字段 (章节内容) 延迟加载
- 添加适当索引

### 3. 前端优化

- 使用 SWR/React Query 进行数据缓存
- 大列表使用虚拟滚动
- 图片懒加载和缩略图

## 测试规范

### 单元测试

- 业务模块: 不依赖外部 API
- 工具函数: 纯函数逻辑测试
- Mock AI 服务返回

### 集成测试

- API 路由: 测试请求/响应
- 数据库: 使用测试数据库
- AI 服务: Mock 或使用测试密钥

### E2E 测试

- 核心工作流: 小说创建 → 分镜 → 视频
- 用户认证: 登录/注册流程

---

## 版本更新记录

### v1.0.0 (2026-01-26)
- 初始版本
- 基础目录结构和命名规范
- 数据流和错误处理规范
- 性能优化建议

---

*遵循此规范可确保代码的可维护性和可扩展性*
