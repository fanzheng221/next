# 架构设计文档 - StoryForge AI

## 系统架构

### 整体架构图

```
┌─────────────────────────────────────────────────────────────┐
│                      StoryForge AI 架构                       │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐   ┌──────────────┐   ┌──────────────┐    │
│  │  Web前端     │   │  API服务     │   │  任务队列    │    │
│  │  Next.js 16  │──▶│  Next.js API │──▶│  Bull Queue  │    │
│  │  App Router  │   │  Routes      │   │  Redis       │    │
│  └──────────────┘   └──────────────┘   └──────────────┘    │
│         │                  │                   │            │
│         └──────────────────┴───────────────────┘            │
│                            ▼                                │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                    业务模块层                          │  │
│  ├──────────────────────────────────────────────────────┤  │
│  │ NovelGenerator │ StoryboardGen │ VideoComposer       │  │
│  │ 小说生成器      │ 分镜生成器    │ 视频合成器          │  │
│  └──────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │            WorkflowEngine 工作流引擎                   │  │
│  │  端到端编排 - 进度追踪 - 断点续传 - 状态持久化        │  │
│  └──────────────────────────────────────────────────────┘  │
│                            ▼                                │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                    AI服务层                            │  │
│  ├──────────────────────────────────────────────────────┤  │
│  │ 小说生成: 智谱AI GLM-4                                │  │
│  │ 分镜分析: Gemini Flash系列                            │  │
│  │ 图像生成: Gemini Nano Banana系列                      │  │
│  │ 语音合成: Edge TTS                                    │  │
│  │ 视频渲染: FFmpeg                                     │  │
│  └──────────────────────────────────────────────────────┘  │
│                            ▼                                │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                    数据存储层                          │  │
│  ├──────────────────────────────────────────────────────┤  │
│  │ PostgreSQL (业务数据)                                 │  │
│  │ Redis (缓存/队列)                                     │  │
│  │ S3/R2 (文件存储)                                      │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

---

## 数据模型设计

### 核心实体关系

```
User (用户)
  │
  ├── Novel (小说)
  │     ├── Outline (大纲)
  │     ├── Chapter[] (章节)
  │     │   └── Scene[] (场景)
  │     │       └── Shot[] (镜头)
  │     ├── Character[] (人物)
  │     └── Storyboard (分镜)
  │
  ├── Video (视频)
  │     └── AudioTrack[] (音频轨)
  │
  ├── Project (项目)
  │
  └── WorkflowExecution (工作流执行记录)
```

### 核心数据表

| 表名                | 用途           | 关键字段                                         |
| ------------------- | -------------- | ------------------------------------------------ |
| `User`              | 用户账户       | email, password, subscription, credits           |
| `Project`           | 项目管理       | name, description, userId                        |
| `Novel`             | 小说元信息     | title, genre, style, status                      |
| `Outline`           | 小说大纲       | summary, theme, chapters (JSON)                  |
| `Chapter`           | 章节内容       | title, content, wordCount, status                |
| `Character`         | 人物设定       | name, role, appearance, personality              |
| `Scene`             | 场景信息       | location, timeOfDay, mood, description           |
| `Shot`              | 镜头信息       | shotType, angle, movement, duration, imagePrompt |
| `Storyboard`        | 分镜信息       | visualStyle, aspectRatio, shots (JSON)           |
| `Video`             | 视频信息       | title, resolution, fps, status, videoUrl         |
| `WorkflowExecution` | 工作流执行记录 | config, status, currentStep, result (JSON)       |

---

## 功能模块详解

### 1. 小说生成模块 (`NovelGenerator`)

**位置**: `/src/modules/novel-generator/index.ts`

**功能清单**:

| 功能         | 方法                          | 输入                     | 输出             |
| ------------ | ----------------------------- | ------------------------ | ---------------- |
| 生成大纲     | `generateOutline()`           | 标题、类型、主题、章节数 | `Outline` 对象   |
| 生成章节     | `generateChapter()`           | 大纲、章节号、前文       | `Chapter` 对象   |
| 生成人物     | `generateCharacter()`         | 角色、性别、年龄、背景   | `Character` 对象 |
| 批量生成人物 | `generateMainCharacters()`    | 类型、主题               | `Character[]`    |
| 内容润色     | `polishContent()`             | 原文、风格、焦点         | 润色后文本       |
| 检查一致性   | `checkCharacterConsistency()` | 人物设定、新内容         | 一致性报告       |

---

### 2. 分镜生成模块 (`StoryboardGenerator`)

**位置**: `/src/modules/storyboard-generator/index.ts`

**功能清单**:

| 功能           | 方法                          | 输入           | 输出              |
| -------------- | ----------------------------- | -------------- | ----------------- |
| 分析场景       | `analyzeScenes()`             | 章节数组       | `AnalyzedScene[]` |
| 生成镜头       | `generateShots()`             | 场景、视觉风格 | `Shot[]`          |
| 生成分镜图     | `generateImages()`            | 镜头列表       | 图片 URL[]        |
| 角色一致性检查 | `checkCharacterConsistency()` | 人物描述       | 一致性报告        |

---

### 3. 视频合成模块 (`VideoComposer`)

**位置**: `/src/modules/video-composer/index.ts`

**FFmpeg 功能封装**:

| 功能           | 方法                      | 参数                               | 说明                 |
| -------------- | ------------------------- | ---------------------------------- | -------------------- |
| 图像序列转视频 | `createVideoFromImages()` | images[], outputPath, config       | 支持指定分辨率、帧率 |
| 时间轴合成     | `composeTimeline()`       | clips[], audioTracks[], outputPath | 合并视频+音频        |
| 添加字幕       | `addSubtitles()`          | videoPath, subtitles[], outputPath | 支持 SRT 格式        |
| 添加水印       | `addWatermark()`          | videoPath, watermark, outputPath   | 支持位置和透明度     |
| 视频裁剪       | `trimVideo()`             | videoPath, startTime, duration     | 截取片段             |
| 视频拼接       | `concatVideos()`          | videoPaths[], outputPath           | 首尾连接             |
| 格式转换       | `convertVideo()`          | inputPath, format, quality         | MP4/WEBM/MOV         |

---

### 4. 工作流引擎 (`WorkflowEngine`)

**位置**: `/src/modules/workflow/index.ts`

**工作流步骤**:

```typescript
enum WorkflowStep {
  IDLE = 'idle',
  GENERATE_OUTLINE = 'generate_outline', // 生成大纲
  GENERATE_CHARACTERS = 'generate_characters', // 生成人物
  GENERATE_CHAPTERS = 'generate_chapters', // 生成章节
  ANALYZE_SCENES = 'analyze_scenes', // 分析场景
  GENERATE_SHOTS = 'generate_shots', // 生成镜头
  GENERATE_IMAGES = 'generate_images', // 生成图像
  GENERATE_AUDIO = 'generate_audio', // 生成音频
  COMPOSE_VIDEO = 'compose_video', // 合成视频
  EXPORT_VIDEO = 'export_video', // 导出视频
  COMPLETE = 'complete', // 完成
}
```

**核心特性**:

1. **断点续传**: 每个步骤完成后保存检查点，失败后可从断点恢复
2. **进度追踪**: 实时报告当前步骤和整体进度
3. **错误重试**: 自动重试失败的步骤（最多 3 次，指数退避）
4. **增量模式**: 支持从已有小说/分镜继续生成后续内容
5. **状态持久化**: 工作流状态自动保存到数据库，页面刷新后可恢复
6. **历史管理**: 支持查看所有工作流历史记录并从中恢复

---

## AI 服务配置

### 服务职责分工

| AI 服务               | 主要用途             | 模型                | API                         |
| --------------------- | -------------------- | ------------------- | --------------------------- |
| **智谱 AI (ZhipuAI)** | 小说创作（中文优化） | GLM-4 系列          | `/lib/ai/zhipuai/client.ts` |
| **Gemini (Google)**   | 图像生成、场景分析   | Flash + Nano Banana | `/lib/ai/gemini/client.ts`  |
| **Edge TTS**          | 语音合成（中文）     | Neural Voices       | `/lib/ai/tts/client.ts`     |
| **视频渲染**          | FFmpeg               | 专业视频处理        | `/lib/ffmpeg/client.ts`     |
| **视频生成**          | Gemini Veo           | 视频生成模型        | `/lib/ai/gemini/veo.ts`     |
| **AI 编排**           | LangChain            | 统一AI链式调用      | `/lib/ai/langchain/`        |

---

## AI 编排架构

### LangChain 集成架构

**位置**: `src/lib/ai/langchain/`

**核心组件**:

| 组件           | 说明                 | 文件                                                        |
| -------------- | -------------------- | ----------------------------------------------------------- |
| **LLM Models** | LangChain LLM 包装器 | `models/zhipu.ts`, `models/gemini.ts`                       |
| **Chains**     | AI 执行链            | `chains/novel-chain.ts`, `chains/storyboard-chain.ts`       |
| **Prompts**    | 提示词模板           | `prompts/novel-prompts.ts`, `prompts/storyboard-prompts.ts` |
| **Tools**      | 工具函数             | `tools/novel-tools.ts`, `tools/video-tools.ts`              |
| **Memory**     | 记忆管理             | `memory/novel-memory.ts`, `memory/character-memory.ts`      |
| **Tracers**    | 执行追踪             | `tracers.ts`                                                |
| **Config**     | LangChain 配置       | `config.ts`                                                 |

**主要功能**:

- 小说生成链 (outline → characters → chapters)
- 分镜生成链 (scenes → shots → images)
- 视频生成链 (audio → video → export)
- 模板化提示词管理
- 创作记忆和上下文管理
- 流程追踪和调试

**设计原则**:

- 链式编排：多个 AI 调用按顺序执行
- 模板化：使用 PromptTemplate 管理提示词
- 可组合：使用 RunnableSequence 组合组件
- 可复用：独立的链可单独使用
- 类型安全：完整的 TypeScript 支持

---

## 速率限制管理

### RateLimiter 类

系统实现了完整的速率限制追踪器 (`RateLimiter`)，用于管理所有 Gemini 模型的 API 请求配额。

#### 核心功能

```typescript
class RateLimiter {
  // 检查模型是否可以请求
  canRequest(model: GeminiModel): boolean;

  // 记录请求
  recordRequest(model: GeminiModel): void;

  // 获取当前请求计数
  getRequestCount(model: GeminiModel): number;

  // 等待直到可以请求
  async waitForAvailability(model: GeminiModel, maxWait?: number): Promise<boolean>;
}
```

#### 工作原理

1. **请求追踪**: 为每个模型维护请求时间戳列表
2. **滑动窗口**: 自动清理超过 1 分钟的旧记录
3. **RPM 限制检查**: 在发起请求前验证是否超过配额
4. **智能等待**: 支持阻塞式等待模型可用（最多 60 秒）

### 智能模型选择

系统实现了智能模型选择器 (`selectBestModel`)，根据任务类型和速率限制自动选择最合适的模型。

#### 选择策略

| 策略       | 说明                    | 适用场景           |
| ---------- | ----------------------- | ------------------ |
| `speed`    | 优先选择 RPM 最高的模型 | 批量处理、快速响应 |
| `quality`  | 优先选择高质量的模型    | 精细任务、重要内容 |
| `balanced` | 平衡速度和质量（默认）  | 日常任务           |

---

## API 路由设计

### 小说相关 API

| 路由                                    | 方法           | 功能               |
| --------------------------------------- | -------------- | ------------------ |
| `/api/novels`                           | GET/POST       | 获取/创建小说列表  |
| `/api/novels/[id]`                      | GET/PUT/DELETE | 获取/更新/删除小说 |
| `/api/novels/[id]/outline`              | GET/POST       | 获取/生成大纲      |
| `/api/novels/[id]/outline/generate`     | POST           | 触发大纲生成       |
| `/api/novels/[id]/chapters`             | GET/POST       | 获取/创建章节      |
| `/api/novels/[id]/chapters/[chapterId]` | GET/PUT        | 获取/更新章节      |
| `/api/novels/[id]/characters`           | GET/POST       | 获取/创建人物      |
| `/api/novels/[id]/storyboard`           | GET/POST       | 获取/创建分镜      |

### 分镜相关 API

| 路由                                    | 方法           | 功能               |
| --------------------------------------- | -------------- | ------------------ |
| `/api/storyboards`                      | GET/POST       | 获取/创建分镜      |
| `/api/storyboards/[id]`                 | GET/PUT/DELETE | 获取/更新/删除分镜 |
| `/api/storyboards/[id]/analyze`         | POST           | 分析场景           |
| `/api/storyboards/[id]/shots`           | GET/POST       | 获取/生成镜头      |
| `/api/storyboards/[id]/generate-images` | POST           | 批量生成图像       |

### 视频相关 API

| 路由               | 方法     | 功能           |
| ------------------ | -------- | -------------- |
| `/api/videos`      | GET/POST | 获取/创建视频  |
| `/api/videos/[id]` | GET/PUT  | 获取/更新视频  |
| `/api/workflow`    | POST     | 执行完整工作流 |

### 工作流管理 API

| 路由                         | 方法   | 功能             |
| ---------------------------- | ------ | ---------------- |
| `/api/workflows/list`        | GET    | 获取工作流列表   |
| `/api/workflows/[id]`        | DELETE | 删除工作流记录   |
| `/api/workflows/[id]/resume` | POST   | 从指定工作流恢复 |

---

## 状态管理

### Store 结构

```typescript
// 小说状态
novelStore {
  novels: Novel[]
  currentNovel: Novel | null
  outline: Outline | null
  chapters: Chapter[]
  characters: Character[]
}

// 分镜状态
storyboardStore {
  storyboards: Storyboard[]
  currentStoryboard: Storyboard | null
  shots: Shot[]
  scenes: AnalyzedScene[]
}

// 视频状态
videoStore {
  videos: Video[]
  currentVideo: Video | null
  progress: number
}

// UI 状态
uiStore {
  sidebarOpen: boolean
  theme: 'light' | 'dark'
  notifications: Notification[]
}

// 项目状态
projectStore {
  projects: Project[]
  currentProject: Project | null
}
```

---

## 部署架构

### 推荐配置

```
┌─────────────────────────────────────────┐
│              CDN (CloudFront)            │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│         Load Balancer (ALB)             │
└─────────────────────────────────────────┘
                    ↓
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ Next.js App 1 │  │ Next.js App 2 │  │ Next.js App 3 │  │
│   (Node.js)   │  │   (Node.js)   │  │   (Node.js)   │  │
└──────────────┘  └──────────────┘  └──────────────┘
        ↓                  ↓                  ↓
┌─────────────────────────────────────────────────────┐
│              PostgreSQL (RDS)                      │
└─────────────────────────────────────────────────────┘
        ↓
┌─────────────────────────────────────────────────────┐
│                 S3 Object Storage                     │
│  (AI生成的图像、音频、视频文件)                        │
└─────────────────────────────────────────────────────┘
```

---

_文档版本: 1.0.0_
_最后更新: 2026-01-26_
