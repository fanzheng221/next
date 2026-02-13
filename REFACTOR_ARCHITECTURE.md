# StoryForge AI 后端函数式重构架构文档（函数组合版）

> **设计原则**: 组合 > 继承，纯函数 > 有状态类

## 一、核心设计原则

### 1. 工厂函数模式
```typescript
// ❌ 之前：类设计
class AIService {
  constructor() { ... }
  async generate() { ... }
}

// ✅ 之后：工厂函数
interface AIServiceConfig {
  model?: string
  temperature?: number
}

function createAIService(config: AIServiceConfig) {
  return {
    generate: async (prompt) => { ... },
    analyze: async (text) => { ... },
  }
}

const aiService = createAIService({ model: 'glm-4' })
```

### 2. 纯函数 + 不可变状态
```typescript
// ❌ 之前：有状态类
class RateLimiter {
  private requests: Map<string, number[]> = new Map()

  canRequest(model: string): boolean {
    // 修改 this.requests
  }

  recordRequest(model: string): void {
    // 修改 this.requests
  }
}

// ✅ 之后：纯函数 + 不可变状态
interface RateLimiterState {
  requests: Record<string, number[]>
}

function createRateLimiter(): RateLimiterState {
  return { requests: {} }
}

function canRequest(
  state: RateLimiterState,
  model: string
): boolean {
  const timestamps = state.requests[model] || []
  const oneMinuteAgo = Date.now() - 60000
  const recentRequests = timestamps.filter(t => t > oneMinuteAgo)
  return recentRequests.length < MODEL_CONFIG[model].rpm
}

function recordRequest(
  state: RateLimiterState,
  model: string
): RateLimiterState {
  const now = Date.now()
  const timestamps = state.requests[model] || []
  return {
    ...state,
    requests: {
      ...state.requests,
      [model]: [...timestamps, now]
    }
  }
}
```

### 3. 函数组合（pipe/compose）
```typescript
// ✅ 函数组合模式
function pipe<T>(...fns: Array<(arg: T) => T>) {
  return (value: T) => fns.reduce((acc, fn) => fn(acc), value)
}

// 使用示例
const processText = pipe(
  trimText,
  normalizeSpaces,
  countWords
)

const wordCount = processText("  hello world  ")
```

---

## 二、类 → 函数组合映射

### 2.1 RateLimiter 重构

| 之前 | 之后 |
|------|------|
| `class RateLimiter` | `createRateLimiter()` 工厂函数 |
| `canRequest(model)` 方法 | `canRequest(state, model)` 纯函数 |
| `recordRequest(model)` 方法 | `recordRequest(state, model)` 纯函数 |
| 可变 Map 状态 | 不可变 Record 状态 |

**新文件结构**:
```
src/lib/ai/providers/gemini/
├── rate-limiter.ts       # 纯函数速率限制器
├── client.ts             # Gemini 客户端（已函数式）
└── veo.ts                # Veo 服务（待重构）
```

**实现示例**:
```typescript
// src/lib/ai/providers/gemini/rate-limiter.ts

/**
 * 速率限制器状态（不可变）
 */
export interface RateLimiterState {
  requests: Record<string, number[]>
}

/**
 * 创建初始速率限制器状态
 */
export function createRateLimiter(): RateLimiterState {
  return { requests: {} }
}

/**
 * 检查是否可以请求
 */
export function canRequest(
  state: RateLimiterState,
  model: GeminiModel
): boolean {
  const config = MODEL_CONFIG[model]
  const timestamps = state.requests[model] || []
  const oneMinuteAgo = Date.now() - 60000
  const recentRequests = timestamps.filter(t => t > oneMinuteAgo)
  return recentRequests.length < config.rpm
}

/**
 * 记录请求（返回新状态）
 */
export function recordRequest(
  state: RateLimiterState,
  model: GeminiModel
): RateLimiterState {
  const now = Date.now()
  const timestamps = state.requests[model] || []
  return {
    ...state,
    requests: {
      ...state.requests,
      [model]: [...timestamps, now]
    }
  }
}

/**
 * 清理过期记录（返回新状态）
 */
export function cleanup(state: RateLimiterState): RateLimiterState {
  const oneMinuteAgo = Date.now() - 60000
  const cleaned: Record<string, number[]> = {}

  for (const [model, timestamps] of Object.entries(state.requests)) {
    cleaned[model] = timestamps.filter(t => t > oneMinuteAgo)
  }

  return { ...state, requests: cleaned }
}
```

### 2.2 VeoService 重构

| 之前 | 之后 |
|------|------|
| `class VeoService` | `createVeoService(config)` 工厂函数 |
| 构造函数副作用 | 配置对象传递 |
| `this.client` 私有属性 | client 作为闭包变量 |

**实现示例**:
```typescript
// src/lib/ai/providers/gemini/veo.ts

import { GoogleGenAI } from '@google/genai'

export interface VeoConfig {
  apiKey?: string
  model?: string
}

export interface VeoService {
  generateVideo: (prompt: string, config?: VeoVideoConfig) => Promise<VeoGenerateResult>
  pollOperation: (operationName: string) => Promise<VeoGenerateResult>
  generateVideoAndWait: (prompt: string, config?: VeoVideoConfig) => Promise<VeoGenerateResult>
}

/**
 * 创建 Veo 服务
 */
export function createVeoService(config: VeoConfig = {}): VeoService {
  const apiKey = config.apiKey || process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is required')
  }

  const client = new GoogleGenAI({ apiKey })
  const model = config.model || 'veo-3.1-generate-preview'

  return {
    async generateVideo(prompt: string, videoConfig: VeoVideoConfig = {}) {
      // 实现逻辑
    },

    async pollOperation(operationName: string) {
      // 实现轮询逻辑
    },

    async generateVideoAndWait(prompt: string, videoConfig?: VeoVideoConfig) {
      // 组合 generateVideo + pollOperation
      const result = await this.generateVideo(prompt, videoConfig)
      if (!result.success || !result.operationName) {
        return result
      }
      return await this.pollOperation(result.operationName)
    },
  }
}

// 默认实例
export const veoService = createVeoService()
```

### 2.3 Media 服务重构（函数组合）

```typescript
// src/lib/media/index.ts

/**
 * TTS 配置
 */
export interface TTSConfig {
  voice?: string
  rate?: number
  pitch?: number
}

/**
 * 创建 TTS 服务
 */
export function createTTSService(config: TTSConfig = {}) {
  const { ttsService } = require('@/lib/tts')

  return {
    /**
     * 合成语音
     */
    async synthesize(text: string, options?: TTSConfig) {
      return ttsService.synthesize(text, { ...config, ...options })
    },

    /**
     * 估算时长
     */
    estimateDuration(text: string, rate = 1.0): number {
      const baseCharsPerMinute = 220
      const adjustedRate = baseCharsPerMinute * rate
      return Math.ceil((text.length / adjustedRate) * 60)
    },

    /**
     * 获取可用声音
     */
    getAvailableVoices() {
      return ttsService.getAvailableVoices()
    },
  }
}

/**
 * 视频合成配置
 */
export interface VideoComposerConfig {
  fps?: number
  resolution?: string
  format?: string
}

/**
 * 创建视频合成服务
 */
export function createVideoComposer(config: VideoComposerConfig = {}) {
  const { videoComposer } = require('@/lib/ffmpeg/composer')

  return {
    /**
     * 创建时间轴
     */
    createTimeline() {
      return videoComposer.createTimeline()
    },

    /**
     * 渲染视频
     */
    async render(timeline: any) {
      return videoComposer.render(timeline)
    },
  }
}

// 默认实例
export const ttsService = createTTSService()
export const videoComposer = createVideoComposer()
```

---

## 三、函数组合模式应用

### 3.1 Pipeline 模式（用于 AI 服务链）

```typescript
// src/lib/ai/chains/pipeline.ts

/**
 * 函数组合工具
 */
export function pipe<T, R>(
  ...fns: Array<(arg: T) => R>
): (arg: T) => R {
  return (value: T) => fns.reduce((acc, fn) => fn(acc), value) as R
}

/**
 * 异步函数组合
 */
export function pipeAsync<T, R>(
  ...fns: Array<(arg: T) => Promise<R>>
): (arg: T) => Promise<R> {
  return async (value: T) => {
    let result = value
    for (const fn of fns) {
      result = await fn(result)
    }
    return result as R
  }
}

// 使用示例：创建小说生成管道
const novelPipeline = pipeAsync(
  generateOutline,
  generateCharacters,
  generateChapters
)

const result = await novelPipeline(config)
```

### 3.2 Option 模式（用于错误处理）

```typescript
// src/lib/core/option.ts

/**
 * Option 类型（类似 Rust/Scala）
 */
export type Option<T> = Some<T> | None

interface Some<T> {
  type: 'some'
  value: T
}

interface None {
  type: 'none'
}

export const some = <T>(value: T): Option<T> => ({ type: 'some', value })
export const none: Option<never> = { type: 'none' }

export function map<T, R>(option: Option<T>, fn: (value: T) => R): Option<R> {
  return option.type === 'some' ? some(fn(option.value)) : none
}

export function chain<T, R>(option: Option<T>, fn: (value: T) => Option<R>): Option<R> {
  return option.type === 'some' ? fn(option.value) : none
}
```

---

## 四、重构执行步骤

### 阶段 1: RateLimiter 纯函数化
**文件**: `src/lib/ai/providers/gemini/rate-limiter.ts`
- 创建 `RateLimiterState` 类型
- 实现纯函数：`createRateLimiter()`, `canRequest()`, `recordRequest()`
- 更新 `client.ts` 使用新接口

### 阶段 2: VeoService 工厂函数化
**文件**: `src/lib/ai/providers/gemini/veo.ts`
- 重构为 `createVeoService(config)` 工厂函数
- 移除类方法，使用对象方法
- 保持向后兼容

### 阶段 3: Media 服务函数组合化
**文件**: `src/lib/media/index.ts`
- 重构 `TTSService` 为 `createTTSService()`
- 重构 `VideoCompositionService` 为 `createVideoComposer()`
- 使用函数组合模式

### 阶段 4: 删除旧的类式服务
**删除文件**:
- `src/lib/services/novelService.ts`
- `src/lib/services/storyboardService.ts`
- `src/modules/novel-generator/index.ts`（类部分）

---

## 五、验证标准

### 函数式检查清单

- [ ] 无 `class` 关键字（除工具类型）
- [ ] 无 `this` 关键字
- [ ] 所有函数都是纯函数或返回新状态
- [ ] 使用工厂函数创建服务
- [ ] 使用函数组合（pipe）串联操作

### 类型检查

```bash
pnpm type-check  # 应该 0 错误
pnpm lint         # 应该 0 错误
pnpm test          # 所有测试通过
```

---

## 六、参考资源

- **函数组合**: https://mostly-adequate.gitbooks.io/mostly-adequate-guide/ch10.html
- **不可变数据**: https://immutable-js.com/
- **Option 模式**: https://riccardoora.io/2018/12/10/functional-typescript-option/
- **工厂模式**: https://refactoring.guru/design-patterns/factory-pattern
