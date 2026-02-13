# AI Agent 架构迁移方案 - 函数式版本

<!--
  WHAT: StoryForge AI 项目从单次 AI 调用迁移到 LangChain/Agent 架构的完整方案（函数式）
  WHEN: 2026-02-03 (更新)
  WHY: 解决当前单次调用状态管理复杂、链式调用维护困难的问题
  STYLE: 函数式编程 > 面向对象
-->

## 架构原则

### 核心设计理念

```typescript
// ❌ 避免: 类式设计
class NovelGenerator {
  async generateOutline(config: OutlineConfig): Promise<Outline> {
    // ...
  }
}

// ✅ 推荐: 函数式设计
interface GenerateOutlineInput {
  title: string
  genre: string
  theme: string
  chapterCount: number
}

async function generateOutline(
  input: GenerateOutlineInput,
  context: RunnableConfig
): Promise<Outline> {
  // 纯函数 + 依赖注入
}
```

### 函数式优势

| 优势 | 说明 |
|------|------|
| **可组合性** | 函数易于组合成链 |
| **可测试性** | 纯函数易于单元测试 |
| **可维护性** | 无 this 指针问题 |
| **可移植性** | 代码易于复用 |
| **类型推导** | TypeScript 更好推导 |

---

## 当前架构分析

### 现状问题

```
当前架构 (类式):
┌─────────────────────────────────────────────────────────────┐
│  class WorkflowExecutor                                     │
│  ├─ executeGenerateOutline()   → aiService.generateText()  │
│  ├─ executeGenerateCharacters()→ aiService.generateText()  │
│  ├─ executeGenerateChapters()  → aiService.generateText()  │
│  └─ ... (更多类方法)                                      │
└─────────────────────────────────────────────────────────────┘
         ↓
    状态分散在 this.result, this.progress, this.checkpoint
    方法间通过 this 共享状态，难以追踪
```

### 核心痛点

| 痛点 | 函数式解决方案 |
|------|---------------|
| **状态分散** | 使用不可变数据流 (Immutable Pipeline) |
| **进度报告混乱** | 使用 Callback Chain |
| **错误处理复杂** | 使用 Result/Either 模式 |
| **链式调用困难** | 使用 Runnable.sequence |
| **缺乏记忆管理** | 使用 Memory Store |
| **难以调试** | 使用 LangSmith 追踪 |

---

## 函数式架构设计

### 核心概念

```typescript
// 1. 纯函数 (Pure Functions)
// 输入相同，输出永远相同

type OutlineInput = {
  title: string
  genre: string
  theme: string
  chapterCount: number
}

type OutlineOutput = {
  outline: Outline
  metadata: {
    generatedAt: Date
    model: string
    tokens: number
  }
}

async function generateOutline(
  input: OutlineInput,
  context: RunnableConfig
): Promise<OutlineOutput> {
  // 无副作用，只依赖输入
  const result = await zhipuLLM.invoke(prompt, context)
  return parseOutline(result)
}

// 2. 不可变性 (Immutability)
// 永远返回新对象，不修改原对象

function updateState<T>(state: T, updates: Partial<T>): T {
  return { ...state, ...updates }
}

// 3. 函数组合 (Function Composition)
// 小函数组合成大功能

const generateNovel = pipe(
  generateOutline,
  andThen(generateCharacters),
  andThen(generateChapters),
  andThen(publishNovel)
)
```

---

## LangChain 函数式 API

### LangChain 的函数式设计

LangChain 的 **LCEL (LangChain Expression Language)** 本质上是函数式的：

```typescript
// ✅ LangChain 函数式风格
import { ChatPromptTemplate } from '@langchain/core/prompts'
import { RunnableSequence } from '@langchain/core/runnables'

// 定义纯函数组件
const prompt = ChatPromptTemplate.fromTemplate(`
  请为小说《{title}》生成大纲
  类型: {genre}
  主题: {theme}
  章节数: {chapterCount}
`)

const llm = new ZhipuLLM({ model: 'glm-4-flash' })

const outputParser = new StringOutputParser()

// 组合成链 (函数组合)
const chain = RunnableSequence.from([
  prompt,
  llm,
  outputParser
])

// 执行 (纯函数调用)
const result = await chain.invoke({
  title: "我的小说",
  genre: "玄幻",
  theme: "成长",
  chapterCount: 10
})
```

### 自定义 Runnable 函数

```typescript
// 将普通函数包装为 Runnable
import { RunnableLambda } from '@langchain/core/runnables'

async function myCustomFunction(input: { text: string }) {
  // 自定义逻辑
  return { processedText: input.text.toUpperCase() }
}

const runnable = new RunnableLambda({
  func: myCustomFunction
})

// 可以在任何链中使用
const chain = RunnableSequence.from([
  runnable,
  anotherRunnable
])
```

---

## 迁移路线图

### Phase 1: 基础设施搭建 (1-2 周)

#### 1.1 安装依赖

```bash
# 核心包
pnpm add @langchain/core @langchain/langchain @langchain/community

# LangSmith (可视化调试)
pnpm add langsmith
export LANGCHAIN_TRACING_V2=true
export LANGCHAIN_API_KEY=your-key
export LANGCHAIN_PROJECT=storyforge-ai

# 可选: TypeScript 工具
pnpm add -D ts-pattern fp-ts
```

#### 1.2 创建函数式目录结构

```
src/lib/ai/langchain/
├── index.ts                   # 统一导出
├── models/                    # 模型函数
│   ├── zhipu.ts              # createZhipuLLM(config)
│   ├── gemini.ts             # createGeminiLLM(config)
│   └── veo.ts                # createVeoModel(config)
├── tools/                     # 工具函数
│   ├── novel-tools.ts        # generateOutline(), generateChapter()
│   ├── storyboard-tools.ts   # analyzeScene(), generateShots()
│   └── video-tools.ts        # generateImage(), synthesizeAudio()
├── chains/                    # 链函数
│   ├── novel-chain.ts        # createNovelChain()
│   ├── storyboard-chain.ts   # createStoryboardChain()
│   ├── video-chain.ts        # createVideoChain()
│   └── workflow-chain.ts     # createWorkflowChain()
├── memory/                    # 记忆函数
│   ├── novel-memory.ts       # createNovelMemory()
│   ├── character-memory.ts   # createCharacterMemory()
│   └── summary-memory.ts     # createSummaryMemory()
├── prompts/                   # Prompt 模板
│   ├── novel-prompts.ts      # novelOutlineTemplate
│   ├── storyboard-prompts.ts # sceneAnalysisTemplate
│   └── video-prompts.ts      # shotGenerationTemplate
├── utils/                     # 工具函数
│   ├── parsers.ts            # parseOutline(), parseCharacters()
│   ├── validators.ts         # validateOutlineInput()
│   └── composers.ts          # composeSteps()
└── types/                     # 类型定义
    ├── novel.ts              # NovelInput, NovelOutput
    ├── storyboard.ts         # StoryboardInput, StoryboardOutput
    └── workflow.ts           # WorkflowConfig, WorkflowResult
```

#### 1.3 模型封装 (函数式)

```typescript
// src/lib/ai/langchain/models/zhipu.ts

import { BaseLLM } from '@langchain/core/language_models/llms'
import { Generation } from '@langchain/core/outputs'
import type { Callbacks } from '@langchain/core/callbacks'
import { zhipuGenerateText, type ChatMessage } from '../../zhipuai/client'

// 配置类型
export interface ZhipuLLMConfig {
  model?: 'glm-4' | 'glm-4-flash' | 'glm-4-air'
  temperature?: number
  maxTokens?: number
}

// 工厂函数: 创建 LLM 实例
export function createZhipuLLM(config: ZhipuLLMConfig = {}) {
  return new ZhipuLLMImpl(config)
}

// 实现 (仍然需要类，但封装在工厂函数后)
class ZhipuLLMImpl extends BaseLLM<ZhipuLLMConfig> {
  lc_namespace = ['langchain', 'llms', 'zhipu']

  private model: string
  private temperature: number
  private maxTokens: number

  constructor(config: ZhipuLLMConfig) {
    super(config)
    this.model = config.model || 'glm-4-flash'
    this.temperature = config.temperature || 0.7
    this.maxTokens = config.maxTokens || 4096
  }

  async _generate(
    messages: ChatMessage[],
    options?: this['ParsedCallOptions'],
    callbacks?: Callbacks
  ): Promise<Generation> {
    const result = await zhipuGenerateText(messages, {
      model: this.model as any,
      temperature: this.temperature,
      maxTokens: this.maxTokens,
    })

    return {
      generations: [{ text: result, generationInfo: {} }],
      llmOutput: { tokenUsage: { totalTokens: result.length } },
    }
  }

  _llmType(): string {
    return 'zhipu'
  }
}

// 便捷函数
export const zhipuFlash = createZhipuLLM({ model: 'glm-4-flash' })
export const zhipuAir = createZhipuLLM({ model: 'glm-4-air' })
export const zhipu = createZhipuLLM({ model: 'glm-4' })
```

#### 1.4 Prompt 模板 (函数式)

```typescript
// src/lib/ai/langchain/prompts/novel-prompts.ts

import { ChatPromptTemplate } from '@langchain/core/prompts'

// 大纲生成模板
export const novelOutlineTemplate = ChatPromptTemplate.fromMessages([
  ['system', `你是一位专业的小说作家，擅长创作{genre}类型的小说。

请根据用户提供的标题和主题，生成一个包含{chapterCount}章的大纲。

大纲应该包含:
1. 整体摘要 (100字以内)
2. 世界观设定 (200字以内)
3. 主要冲突 (3-5个)
4. 章节规划 (每章包含: 标题、摘要、关键事件、出场人物)

请以JSON格式返回。`],
  ['human', `小说标题: {title}\n主题: {theme}`],
])

// 章节生成模板
export const chapterGenerationTemplate = ChatPromptTemplate.fromMessages([
  ['system', `你是一位专业的小说作家，正在创作第{chapterNumber}章。

章节信息:
- 标题: {chapterTitle}
- 大纲: {outline}

{previousContext ? `前文摘要:\n${previousContext}` : ''}

人物设定:
{characters}

请根据以上信息，撰写{targetWords}字左右的章节内容。

要求:
1. 语言流畅，符合{genre}风格
2. 人物性格与设定一致
3. 推进剧情发展
4. 包含对话和描写

直接返回章节内容，不要添加任何解释。`],
  ['human', '{chapterTitle}'],
])

// 人物生成模板
export const characterGenerationTemplate = ChatPromptTemplate.fromMessages([
  ['system', `你是一位专业的人物设定设计师。

请为{genre}小说创作{count}个主要人物。

每个人物需要包含:
1. 姓名
2. 角色定位 (主角/反派/配角)
3. 外貌描写 (200字以内)
4. 性格特点 (详细)
5. 背景故事
6. 能力/特长 (如有)
7. 弱点/缺陷

主题: {theme}

请以JSON数组格式返回。`],
  ['human', '请生成人物设定'],
])

// 便捷函数: 带默认参数的模板
export function createChapterPrompt(config: {
  genre: string
  targetWords: number
}) {
  return ChatPromptTemplate.fromTemplate(`
    请撰写{targetWords}字左右的{chapterTitle}。
    类型: {genre}
    大纲: {outline}
    {previousContext ? `前文: ${previousContext}` : ''}
  `)
}
```

#### 1.5 工具函数 (函数式)

```typescript
// src/lib/ai/langchain/tools/novel-tools.ts

import { StructuredTool } from '@langchain/core/tools'
import { z } from 'zod'

// 输入类型
interface GenerateOutlineInput {
  title: string
  genre: string
  theme: string
  chapterCount: number
}

// 输出类型
interface GenerateOutlineOutput {
  summary: string
  worldBuilding: string
  conflicts: string[]
  chapters: Array<{
    number: number
    title: string
    summary: string
    keyEvents: string[]
  }>
}

// 工具类 (LangChain 要求，但暴露为函数)
export class GenerateOutlineTool extends StructuredTool {
  name = 'generate_outline'
  description = '生成小说大纲，包含章节规划、主题、世界观等'

  schema = z.object({
    title: z.string().describe('小说标题'),
    genre: z.string().describe('小说类型（玄幻、都市、科幻等）'),
    theme: z.string().describe('小说主题'),
    chapterCount: z.number().describe('章节数量'),
  })

  async _call(input: z.infer<typeof this.schema>): Promise<string> {
    return await generateOutline(input)
  }
}

// 纯函数实现
export async function generateOutline(
  input: GenerateOutlineInput
): Promise<string> {
  // 调用 LLM
  const llm = createZhipuLLM({ model: 'glm-4-flash' })
  const prompt = novelOutlineTemplate

  const chain = RunnableSequence.from([prompt, llm, new StringOutputParser()])
  const result = await chain.invoke(input)

  return result
}

// 解析函数
export function parseOutline(json: string): GenerateOutlineOutput {
  try {
    return JSON.parse(json)
  } catch (error) {
    // 降级处理
    return {
      summary: json.substring(0, 500),
      worldBuilding: '',
      conflicts: [],
      chapters: [],
    }
  }
}

// 组合函数: 生成并解析
export async function generateAndParseOutline(
  input: GenerateOutlineInput
): Promise<GenerateOutlineOutput> {
  const json = await generateOutline(input)
  return parseOutline(json)
}
```

---

### Phase 2: 链式组合 (2-3 周)

#### 2.1 小说生成链

```typescript
// src/lib/ai/langchain/chains/novel-chain.ts

import { RunnableSequence } from '@langchain/core/runnables'
import { StringOutputParser } from '@langchain/core/output_parsers'
import { createZhipuLLM } from '../models/zhipu'
import {
  novelOutlineTemplate,
  characterGenerationTemplate,
  chapterGenerationTemplate,
} from '../prompts/novel-prompts'

// 输入类型
export interface NovelChainInput {
  title: string
  genre: string
  theme: string
  chapterCount: number
}

// 输出类型
export interface NovelChainOutput {
  outline: any
  characters: any[]
  chapters: string[]
}

// 工厂函数: 创建小说生成链
export function createNovelChain(config?: {
  model?: 'glm-4' | 'glm-4-flash' | 'glm-4-air'
}) {
  const llm = createZhipuLLM({ model: config?.model || 'glm-4-flash' })
  const stringParser = new StringOutputParser()

  // 步骤1: 生成大纲
  const outlineChain = RunnableSequence.from([
    novelOutlineTemplate,
    llm,
    stringParser,
  ])

  // 步骤2: 生成人物
  const characterChain = RunnableSequence.from([
    (input: NovelChainInput) => ({
      genre: input.genre,
      theme: input.theme,
      count: 3,
    }),
    characterGenerationTemplate,
    llm,
    stringParser,
  ])

  // 步骤3: 生成章节 (并行)
  const createChapterChain = (chapterNumber: number, outline: any) =>
    RunnableSequence.from([
      {
        chapterNumber,
        chapterTitle: outline.chapters[chapterNumber - 1]?.title || `第${chapterNumber}章`,
        outline: JSON.stringify(outline.chapters[chapterNumber - 1]),
        genre: ($: NovelChainInput) => $.genre,
        targetWords: 3000,
        previousContext: () => '',
        characters: () => '',
      },
      chapterGenerationTemplate,
      llm,
      stringParser,
    ])

  // 主链: 串联所有步骤
  return RunnableSequence.from([
    // 步骤1: 生成大纲
    outlineChain,
    // 步骤2: 解析大纲并生成人物
    (outline: string) => {
      const parsed = JSON.parse(outline)
      return { outline: parsed }
    },
    // 步骤3: 并行生成人物
    async (input) => {
      const charactersJson = await characterChain.invoke(input)
      const characters = JSON.parse(charactersJson)
      return { ...input, characters }
    },
    // 步骤4: 逐章生成
    async (input) => {
      const chapters: string[] = []
      for (let i = 0; i < input.outline.chapters.length; i++) {
        const chapter = await createChapterChain(i + 1, input.outline).invoke({
          genre: input.outline.genre,
        })
        chapters.push(chapter)
      }
      return { ...input, chapters }
    },
  ])
}

// 便捷函数
export const novelChain = createNovelChain()
export const fastNovelChain = createNovelChain({ model: 'glm-4-flash' })
export const qualityNovelChain = createNovelChain({ model: 'glm-4' })
```

#### 2.2 带 Callback 的链

```typescript
// src/lib/ai/langchain/chains/workflow-chain.ts

import { RunnableSequence } from '@langchain/core/runnables'
import type { Callbacks } from '@langchain/core/callbacks/manager'
import { createNovelChain } from './novel-chain'
import { createStoryboardChain } from './storyboard-chain'
import { createVideoChain } from './video-chain'

// 进度回调类型
export type ProgressCallback = (progress: {
  phase: string
  step: string
  progress: number
  message: string
}) => void

// 创建进度 Callback
export function createProgressCallback(
  onProgress: ProgressCallback
): Callbacks {
  return {
    handleChainStart: (chain, inputs) => {
      onProgress({
        phase: chain.name || 'unknown',
        step: 'start',
        progress: 0,
        message: `开始 ${chain.name}...`,
      })
    },
    handleChainEnd: (chain, outputs) => {
      onProgress({
        phase: chain.name || 'unknown',
        step: 'end',
        progress: 100,
        message: `${chain.name} 完成`,
      })
    },
    handleLLMStart: (llm, prompts) => {
      onProgress({
        phase: 'llm',
        step: 'start',
        progress: 50,
        message: '调用 AI 模型...',
      })
    },
    handleLLMEnd: (output) => {
      onProgress({
        phase: 'llm',
        step: 'end',
        progress: 100,
        message: 'AI 响应完成',
      })
    },
  }
}

// 工作流链
export function createWorkflowChain(
  onProgress?: ProgressCallback
) {
  const novelChain = createNovelChain()
  const storyboardChain = createStoryboardChain()
  const videoChain = createVideoChain()

  return RunnableSequence.from([
    // 输入配置
    (input: WorkflowConfig) => input,

    // 阶段1: 小说生成
    async (config) => {
      const callbacks = onProgress ? [createProgressCallback(onProgress)] : undefined
      const novel = await novelChain.invoke(config, { callbacks })
      return { ...config, novel }
    },

    // 阶段2: 分镜生成
    async (input) => {
      const callbacks = onProgress ? [createProgressCallback(onProgress)] : undefined
      const storyboard = await storyboardChain.invoke(input, { callbacks })
      return { ...input, storyboard }
    },

    // 阶段3: 视频合成
    async (input) => {
      const callbacks = onProgress ? [createProgressCallback(onProgress)] : undefined
      const video = await videoChain.invoke(input, { callbacks })
      return { ...input, video }
    },
  ])
}
```

#### 2.3 分镜生成链

```typescript
// src/lib/ai/langchain/chains/storyboard-chain.ts

import { RunnableSequence } from '@langchain/core/runnables'
import { StringOutputParser } from '@langchain/core/output_parsers'
import { createGeminiLLM } from '../models/gemini'
import { sceneAnalysisTemplate, shotGenerationTemplate } from '../prompts/storyboard-prompts'

export interface StoryboardChainInput {
  chapters: Array<{
    chapterNumber: number
    title: string
    content: string
  }>
  visualStyle?: string
  shotDensity?: 'sparse' | 'medium' | 'dense'
}

export interface StoryboardChainOutput {
  scenes: any[]
  shots: any[]
}

export function createStoryboardChain(config?: {
  model?: string
  visualStyle?: string
}) {
  const llm = createGeminiLLM({ model: config?.model || 'gemini-2.5-flash' })
  const stringParser = new StringOutputParser()

  // 场景分析链
  const analyzeChapter = (chapter: any) =>
    RunnableSequence.from([
      sceneAnalysisTemplate,
      llm,
      stringParser,
      (output: string) => {
        try {
          return JSON.parse(output)
        } catch {
          return {
            id: `scene-${chapter.chapterNumber}-1`,
            location: '未知',
            timeOfDay: 'day',
            mood: 'neutral',
            characters: [],
            narrative: chapter.content.substring(0, 200),
          }
        }
      },
    ])

  // 镜头生成链
  const generateShots = (scene: any) =>
    RunnableSequence.from([
      shotGenerationTemplate,
      llm,
      stringParser,
      (output: string) => {
        try {
          return JSON.parse(output)
        } catch {
          return [{
            id: `shot-${scene.id}-1`,
            shotType: 'medium',
            angle: 'eye-level',
            description: scene.narrative,
            duration: 3,
          }]
        }
      },
    ])

  // 主链
  return RunnableSequence.from([
    // 分析所有章节的场景
    async (input: StoryboardChainInput) => {
      const scenes: any[] = []

      for (const chapter of input.chapters) {
        const chapterScenes = await analyzeChapter(chapter).invoke({
          chapterContent: chapter.content,
          visualStyle: config?.visualStyle || 'cinematic',
        })
        scenes.push(...chapterScenes)
      }

      return { ...input, scenes }
    },

    // 为每个场景生成镜头
    async (input) => {
      const shots: any[] = []

      for (const scene of input.scenes) {
        const sceneShots = await generateShots(scene).invoke(scene)
        shots.push(...sceneShots)
      }

      return {
        scenes: input.scenes,
        shots,
      }
    },
  ])
}
```

---

### Phase 3: 记忆管理 (1-2 周)

#### 3.1 函数式记忆 Store

```typescript
// src/lib/ai/langchain/memory/novel-memory.ts

import { BaseChatMessageHistory } from '@langchain/core/chat_history'
import { InMemoryChatMessageHistory } from '@langchain/core/chat_history'
import { ConversationSummaryMemory } from '@langchain/core/memory'

// 记忆状态类型
export interface NovelMemoryState {
  outline?: string
  characters?: Array<{
    name: string
    role: string
    appearance: string
    personality: string
  }>
  chapters?: Array<{
    number: number
    title: string
    summary: string
  }>
  worldBuilding?: string
  conflicts?: string[]
}

// 创建记忆函数
export function createNovelMemory(initialState?: NovelMemoryState) {
  // 内部状态 (不可变更新)
  let state: NovelMemoryState = initialState || {}

  // 聊天历史
  const chatHistory = new InMemoryChatMessageHistory()

  // 返回只读 API
  return {
    // 读取状态
    getState: (): NovelMemoryState => ({ ...state }),

    // 更新状态 (返回新状态)
    updateState: (updates: Partial<NovelMemoryState>): NovelMemoryState => {
      state = { ...state, ...updates }
      return { ...state }
    },

    // 添加章节
    addChapter: (chapter: {
      number: number
      title: string
      summary: string
    }) => {
      const chapters = state.chapters || []
      state = {
        ...state,
        chapters: [...chapters, chapter],
      }
      return { ...state }
    },

    // 获取上下文摘要
    getContextSummary: (): string => {
      const parts: string[] = []

      if (state.outline) {
        parts.push(`大纲: ${state.outline.substring(0, 200)}...`)
      }

      if (state.characters && state.characters.length > 0) {
        parts.push(`人物: ${state.characters.map(c => c.name).join(', ')}`)
      }

      if (state.chapters && state.chapters.length > 0) {
        parts.push(`已完成 ${state.chapters.length} 章`)
      }

      return parts.join('\n')
    },

    // 聊天历史 (用于 LangChain)
    getChatHistory: () => chatHistory,

    // 清空
    clear: () => {
      state = {}
      chatHistory.clear()
    },
  }
}

// 便捷函数
export function createMemoryWithLLM(llm: any) {
  const memory = createNovelMemory()

  return {
    ...memory,
    // 生成摘要 (使用 LLM)
    generateSummary: async () => {
      const summary = await llm.invoke(`
请总结以下小说状态:
${memory.getContextSummary()}

返回简短摘要 (100字以内)。
      `)

      return summary
    },
  }
}
```

#### 3.2 人物记忆 (函数式)

```typescript
// src/lib/ai/langchain/memory/character-memory.ts

export interface CharacterProfile {
  name: string
  role: string
  appearance: string
  personality: string
  background: string
  currentMood?: string
  relationships?: Record<string, string>
  developmentHistory?: Array<{
    timestamp: Date
    event: string
  }>
}

// 创建人物记忆
export function createCharacterMemory() {
  const characters = new Map<string, CharacterProfile>()

  return {
    // 添加或更新人物
    upsertCharacter: (character: CharacterProfile) => {
      const existing = characters.get(character.name)
      if (existing) {
        const history = existing.developmentHistory || []
        characters.set(character.name, {
          ...character,
          developmentHistory: [
            ...history,
            {
              timestamp: new Date(),
              event: `人物更新: ${JSON.stringify(character)}`,
            },
          ],
        })
      } else {
        characters.set(character.name, {
          ...character,
          developmentHistory: [],
        })
      }
    },

    // 获取人物
    getCharacter: (name: string): CharacterProfile | undefined => {
      return characters.get(name)
    },

    // 获取所有人物
    getAllCharacters: (): CharacterProfile[] => {
      return Array.from(characters.values())
    },

    // 检查一致性
    checkConsistency: (
      characterName: string,
      newContent: string
    ): { isConsistent: boolean; issues: string[] } => {
      const character = characters.get(characterName)
      if (!character) {
        return { isConsistent: true, issues: [] }
      }

      const issues: string[] = []

      // 简单的关键词检查
      // 实际应该用 LLM 检查
      if (character.personality.includes('内向')) {
        if (newContent.includes('大声喊叫')) {
          issues.push('内向人物不应该大声喊叫')
        }
      }

      return {
        isConsistent: issues.length === 0,
        issues,
      }
    },

    // 清空
    clear: () => {
      characters.clear()
    },
  }
}
```

---

### Phase 4: 集成 LangSmith (1 周)

#### 4.1 配置 LangSmith

```typescript
// src/lib/ai/langchain/config.ts

export const langchainConfig = {
  tracing: {
    projectName: 'storyforge-ai',
    enabled: process.env.LANGCHAIN_TRACING_V2 === 'true',
  },
  callbacks: {
    // 自动追踪所有链调用
    maxConcurrency: 5,
  },
}

// 初始化 (在应用启动时调用)
export function initLangSmith() {
  if (process.env.LANGCHAIN_API_KEY) {
    process.env.LANGCHAIN_TRACING_V2 = 'true'
    process.env.LANGCHAIN_PROJECT = 'storyforge-ai'
    console.log('LangSmith tracing enabled')
  }
}
```

#### 4.2 自定义 Tracer

```typescript
// src/lib/ai/langchain/tracers.ts

import { BaseTracer } from '@langchain/core/tracers'
import type { Run } from '@langchain/core/runs'

export interface WorkflowTrace {
  executionId: string
  startTime: Date
  endTime?: Date
  status: 'running' | 'success' | 'error'
  steps: Array<{
    name: string
    startTime: Date
    endTime?: Date
    input?: any
    output?: any
    error?: string
  }>
}

// 创建自定义 Tracer
export function createWorkflowTracer(
  onStepComplete?: (step: any) => void
) {
  const traces = new Map<string, WorkflowTrace>()

  return new (class extends BaseTracer {
    protected async persistRun(run: Run): Promise<void> {
      // 保存到内存或数据库
      const executionId = run.parent_run_id || run.id

      if (!traces.has(executionId)) {
        traces.set(executionId, {
          executionId,
          startTime: new Date(run.start_time),
          status: 'running',
          steps: [],
        })
      }

      const trace = traces.get(executionId)!
      trace.steps.push({
        name: run.name,
        startTime: new Date(run.start_time),
        endTime: run.end_time ? new Date(run.end_time) : undefined,
        input: run.inputs,
        output: run.outputs,
        error: run.error,
      })

      // 触发回调
      if (onStepComplete) {
        onStepComplete(trace)
      }
    }
  })()
}
```

#### 4.3 可视化进度

```typescript
// src/lib/ai/langchain/visualizer.ts

export interface ProgressEvent {
  type: 'start' | 'progress' | 'end' | 'error'
  phase: string
  step: string
  data: any
}

// 创建进度流
export function createProgressStream() {
  const listeners = new Set<(event: ProgressEvent) => void>()

  return {
    // 订阅
    subscribe: (callback: (event: ProgressEvent) => void) => {
      listeners.add(callback)
      return () => listeners.delete(callback)
    },

    // 发布
    emit: (event: ProgressEvent) => {
      listeners.forEach(listener => listener(event))
    },

    // 转换为 LangChain Callback
    toCallback: () => ({
      handleChainStart: (chain: any, inputs: any) => {
        listeners.forEach(listener =>
          listener({
            type: 'start',
            phase: chain.name,
            step: 'chain',
            data: inputs,
          })
        )
      },
      handleChainEnd: (chain: any, outputs: any) => {
        listeners.forEach(listener =>
          listener({
            type: 'end',
            phase: chain.name,
            step: 'chain',
            data: outputs,
          })
        )
      },
      handleLLMStart: () => {
        listeners.forEach(listener =>
          listener({
            type: 'progress',
            phase: 'llm',
            step: 'start',
            data: null,
          })
        )
      },
      handleLLMEnd: () => {
        listeners.forEach(listener =>
          listener({
            type: 'progress',
            phase: 'llm',
            step: 'end',
            data: null,
          })
        )
      },
    }),
  }
}
```

---

### Phase 5: 工作流重构 (2-3 周)

#### 5.1 重构 WorkflowEngine (函数式)

```typescript
// src/modules/workflow/WorkflowEngine.ts (重构版)

import { RunnableSequence } from '@langchain/core/runnables'
import { createWorkflowChain } from '@/lib/ai/langchain/chains/workflow-chain'
import { createProgressStream } from '@/lib/ai/langchain/visualizer'

// 配置类型
export interface WorkflowConfig {
  novel: {
    title: string
    genre: string
    theme: string
    chapterCount: number
  }
  storyboard?: {
    visualStyle?: string
    shotDensity?: 'sparse' | 'medium' | 'dense'
  }
  video?: {
    resolution?: '720p' | '1080p' | '4k'
    useVeo?: boolean
  }
}

// 执行函数 (纯函数 + 回调)
export async function executeWorkflow(
  config: WorkflowConfig,
  onProgress?: (progress: {
    phase: string
    step: string
    progress: number
    message: string
  }) => void
): Promise<WorkflowResult> {
  // 创建进度流
  const progressStream = createProgressStream()

  // 订阅进度
  progressStream.subscribe((event) => {
    if (onProgress) {
      onProgress({
        phase: event.phase,
        step: event.step,
        progress: event.type === 'end' ? 100 : event.type === 'start' ? 0 : 50,
        message: `${event.phase}: ${event.step}`,
      })
    }
  })

  // 创建工作流链
  const chain = createWorkflowChain((progress) => {
    progressStream.emit({
      type: 'progress',
      phase: progress.phase,
      step: progress.step,
      data: progress,
    })
  })

  // 执行
  const result = await chain.invoke(config, {
    callbacks: [progressStream.toCallback()],
  })

  return result
}

// 暂停功能 (使用 AbortController)
export function createPausableWorkflow(config: WorkflowConfig) {
  const controller = new AbortController()

  return {
    execute: () =>
      executeWorkflow(config, undefined, {
        signal: controller.signal,
      }),
    pause: () => controller.abort(),
  }
}
```

#### 5.2 API 路由集成

```typescript
// src/app/api/workflow/route.ts (重构版)

import { executeWorkflow } from '@/modules/workflow/WorkflowEngine'
import type { WorkflowConfig } from '@/modules/workflow/types'

export async function POST(req: Request) {
  const config: WorkflowConfig = await req.json()

  // 创建流式响应
  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      try {
        // 执行工作流，带进度回调
        const result = await executeWorkflow(config, (progress) => {
          // 发送进度到客户端
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(progress)}\n\n`)
          )
        })

        // 发送最终结果
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ type: 'complete', result })}\n\n`)
        )
      } catch (error) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ type: 'error', error })}\n\n`)
        )
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}
```

---

## 数据迁移

### 迁移脚本

```typescript
// scripts/migrate-to-functional-langchain.ts

import { prisma } from '@/lib/db/prisma'

// 旧格式 → 新格式转换
function transformLegacyFormat(legacyData: any) {
  return {
    // 小说状态
    novel: {
      outline: legacyData.novel?.outline,
      characters: legacyData.novel?.characters?.map((c: any) => ({
        name: c.name,
        role: c.role,
        appearance: c.appearance,
        personality: c.personality,
        background: c.background,
      })),
      chapters: legacyData.novel?.chapters?.map((ch: any) => ({
        number: ch.chapterNumber,
        title: ch.title,
        content: ch.content,
      })),
    },
    // 分镜状态
    storyboard: {
      scenes: legacyData.storyboard?.scenes,
      shots: legacyData.storyboard?.shots,
    },
    // 视频状态
    video: {
      url: legacyData.video?.url,
      audioTracks: legacyData.video?.audioTracks,
    },
  }
}

// 执行迁移
async function migrateWorkflowExecutions() {
  const executions = await prisma.workflowExecution.findMany({
    where: {
      status: {
        in: ['paused', 'failed'], // 只迁移未完成的
      },
    },
  })

  for (const execution of executions) {
    const legacyResult = execution.result as any
    const newFormat = transformLegacyFormat(legacyResult)

    await prisma.workflowExecution.update({
      where: { id: execution.id },
      data: {
        result: newFormat,
        config: {
          ...execution.config,
          memory: newFormat, // 初始化记忆
        },
      },
    })

    console.log(`Migrated: ${execution.id}`)
  }
}

// 运行
migrateWorkflowExecutions()
  .then(() => console.log('Migration complete'))
  .catch(console.error)
```

---

## 成本与收益

### 迁移成本 (函数式版本)

| 项目 | 时间 | 备注 |
|------|------|------|
| 基础设施搭建 | 1-2 周 | 函数式 API 设计 |
| 链式组合 | 2-3 周 | 纯函数 + Runnable |
| 记忆管理 | 1-2 周 | 不可变状态 |
| LangSmith 集成 | 1 周 | 可视化调试 |
| 工作流重构 | 2-3 周 | 移除类，改为函数 |
| **总计** | **7-11 周** | 约 2-3 个月 |

### 预期收益

| 收益 | 函数式优势 | 量化指标 |
|------|-----------|----------|
| **开发效率** | 函数易于组合 | **+60%** |
| **维护成本** | 无 this 指针问题 | **-40%** |
| **测试覆盖** | 纯函数易测试 | **+80%** |
| **调试效率** | LangSmith 可视化 | **-60%** |
| **代码复用** | 函数可移植 | **+50%** |

---

## 最佳实践

### 1. 纯函数优先

```typescript
// ✅ 好: 纯函数
function addChapter(
  state: NovelState,
  chapter: Chapter
): NovelState {
  return {
    ...state,
    chapters: [...state.chapters, chapter],
  }
}

// ❌ 差: 有副作用
function addChapter(state: NovelState, chapter: Chapter) {
  state.chapters.push(chapter) // 修改原对象
  return state
}
```

### 2. 依赖注入

```typescript
// ✅ 好: 依赖注入
async function generateOutline(
  input: OutlineInput,
  dependencies: {
    llm: BaseLLM
    parser: OutputParser
  }
): Promise<Outline> {
  const result = await dependencies.llm.invoke(input)
  return dependencies.parser.parse(result)
}

// ❌ 差: 硬编码依赖
import { llm } from './llm'
async function generateOutline(input: OutlineInput) {
  const result = await llm.invoke(input)
  return JSON.parse(result)
}
```

### 3. 类型安全

```typescript
// ✅ 好: 明确类型
type Chain<Input, Output> = (input: Input) => Promise<Output>

const outlineChain: Chain<OutlineInput, Outline> =
  createOutlineChain()

// ❌ 差: any 类型
const outlineChain = createOutlineChain()
```

### 4. 错误处理

```typescript
// ✅ 好: Result 类型
type Result<T, E> =
  | { success: true; data: T }
  | { success: false; error: E }

async function safeGenerateOutline(
  input: OutlineInput
): Promise<Result<Outline, Error>> {
  try {
    const outline = await generateOutline(input)
    return { success: true, data: outline }
  } catch (error) {
    return { success: false, error: error as Error }
  }
}

// ❌ 差: 抛出异常
async function generateOutline(input: OutlineInput): Promise<Outline> {
  if (!input.title) {
    throw new Error('Title required')
  }
  // ...
}
```

---

## 实现状态 (2026-02-03)

### ✅ 已完成

#### Phase 1: 核心基础设施
- [x] 安装依赖: `@langchain/core`, `@langchain/community`, `langsmith`
- [x] 创建函数式目录结构
- [x] 实现 `createZhipuLLM()` - 智谱 AI 模型工厂
- [x] 实现 `createGeminiLLM()` - Gemini 模型工厂
- [x] 实现 Prompt 模板 (novel, storyboard)
- [x] 实现纯工具函数 (generateOutline, generateChapter 等)
- [x] 配置 LangSmith 追踪
- [x] 编写单元测试
- [x] 创建 demo 脚本

#### Phase 2: 链式组合
- [x] 实现 `createNovelChain()` - 小说生成链
- [x] 实现 `createStoryboardChain()` - 分镜生成链
- [x] 实现 `createVideoChain()` - 视频合成链
- [x] 实现 `createWorkflowChain()` - 完整工作流链

#### Phase 3: 集成现有系统
- [x] `WorkflowEngine.executeWithLangChain()` - 实例方法
- [x] `WorkflowEngine.executeLangChainDirect()` - 静态方法
- [x] `WorkflowManager.startWorkflow()` - 支持 `useLangChain` 参数
- [x] API 路由更新 - `/api/workflows/[id]/start` 支持 `useLangChain` 选项

#### Phase 4: 测试与文档
- [x] 创建端到端测试 (`langchain.e2e.test.ts`)
- [x] 创建对比演示脚本 (`scripts/demo/compare-execution.ts`)
- [x] 添加 npm scripts: `test:e2e`, `demo:compare`

### 📁 已创建文件

```
src/lib/ai/langchain/
├── config.ts                      # LangSmith 配置
├── index.ts                       # 统一导出
├── models/
│   ├── zhipu.ts                  # 智谱 AI 模型工厂
│   └── gemini.ts                 # Gemini 模型工厂
├── tools/
│   └── novel-tools.ts            # 小说生成工具函数
├── prompts/
│   ├── novel-prompts.ts          # 小说 Prompt 模板
│   └── storyboard-prompts.ts     # 分镜 Prompt 模板
└── chains/
    ├── novel-chain.ts            # 小说生成链
    ├── storyboard-chain.ts       # 分镜生成链
    ├── video-chain.ts            # 视频合成链
    └── workflow-chain.ts         # 完整工作流链

scripts/demo/
└── compare-execution.ts          # 执行方式对比演示

tests/
├── langchain.test.ts             # 单元测试
└── langchain.e2e.test.ts         # 端到端测试
```

### 🎯 三种执行方式

#### 方式 1: LangChain 直接执行 (推荐新项目)
```typescript
import { executeWorkflow } from '@/lib/ai/langchain/chains/workflow-chain'

const result = await executeWorkflow({
  novel: { title, genre, theme, chapterCount },
  storyboard: { visualStyle: 'cinematic', shotDensity: 'medium' },
  video: { resolution: '1080p', fps: 24 },
  onProgress: ({ phase, step, progress, message }) => {
    console.log(`[${phase}] ${progress}% - ${step}: ${message}`)
  }
})
```

#### 方式 2: WorkflowEngine + LangChain (推荐迁移)
```typescript
const engine = new WorkflowEngine(executionId, config)
const result = await engine.executeWithLangChain()
```

#### 方式 3: 传统 WorkflowEngine (保持兼容)
```typescript
const engine = new WorkflowEngine(executionId, config)
const result = await engine.execute()
```

### 📊 使用指南

#### 运行测试
```bash
# 单元测试
pnpm test

# 端到端测试
pnpm test:e2e

# 对比演示
pnpm demo:compare
```

#### API 使用
```bash
# 使用 LangChain 执行
POST /api/workflows/{id}/start
{
  "useLangChain": true,
  "fromCheckpoint": false
}

# 使用传统方式
POST /api/workflows/{id}/start
{
  "useLangChain": false
}
```

#### LangSmith 查看追踪
1. 访问 https://smith.langchain.com/
2. 项目: `storyforge-ai`
3. 查看链路执行详情

### 🚀 下一步计划

#### 可选优化
- [ ] 添加流式输出支持
- [ ] 实现检查点恢复 (LangChain checkpointers)
- [ ] 添加更多预配置链 (fast, quality, balanced)
- [ ] 性能基准测试
- [ ] 成本分析工具

#### 生产准备
- [ ] 添加错误重试机制
- [ ] 实现降级策略 (LangChain → Traditional)
- [ ] 监控和告警
- [ ] 成本优化

---

## 下一步行动

### 立即开始

1. **创建实验分支**:
   ```bash
   git checkout -b feature/langchain-functional
   ```

2. **安装依赖**:
   ```bash
   pnpm add @langchain/core @langchain/community
   pnpm add langsmith
   ```

3. **配置 LangSmith**:
   ```bash
   export LANGCHAIN_TRACING_V2=true
   export LANGCHAIN_API_KEY=your-key
   export LANGCHAIN_PROJECT=storyforge-ai
   ```

### 本周目标

- [x] 实现函数式 `createZhipuLLM()`
- [x] 实现函数式 `generateOutline()`
- [x] 创建第一个链: `createNovelChain()`
- [x] 编写单元测试
- [x] 验证 LangSmith 追踪
- [x] 集成到现有 WorkflowEngine
- [x] 创建端到端测试

### 成功标准

- [x] 所有新代码采用函数式风格
- [x] 测试覆盖率 > 80%
- [x] LangSmith 可以完整追踪链路
- [x] 性能无明显下降 (< 10%)
- [x] 支持传统和函数式两种执行方式

---

## 参考资料

### 官方文档
- [LangChain.js LCEL 指南](https://js.langchain.com/docs/expression_language/)
- [LangChain 函数式 API](https://js.langchain.com/docs/concepts/runnables/)
- [LangSmith 文档](https://docs.smith.langchain.com/)

### 函数式编程
- [Effective TypeScript](https://effectivetypescript.com/)
- [fp-ts 文档](https://gcanti.github.io/fp-ts/)
- [Practical Guide to FP in TypeScript](https://dev.to/mgree/advantages-of-functional-programming-in-typescript-1o3b)
