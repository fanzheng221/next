/**
 * 小说生成工具函数 (纯函数)
 *
 * 所有函数都是纯函数，无副作用，易于测试和组合
 */

import { RunnableSequence } from '@langchain/core/runnables'
import { StringOutputParser } from '@langchain/core/output_parsers'
import { createZhipuChat } from '../models/zhipuai'
import {
  novelOutlineTemplate,
  characterGenerationTemplate,
  chapterGenerationTemplate,
  polishContentTemplate,
} from '../prompts/novel-prompts'

/**
 * 类型定义
 */
export interface GenerateOutlineInput {
  title: string
  genre: string
  theme: string
  chapterCount: number
}

export interface GenerateOutlineOutput {
  summary: string
  worldBuilding: string
  conflicts: string[]
  chapters: Array<{
    number: number
    title: string
    summary: string
    keyEvents: string[]
    characters: string[]
    location: string
    emotionalArc: string
  }>
}

export interface GenerateCharactersInput {
  genre: string
  theme: string
  count?: number
}

export interface Character {
  name: string
  role: 'protagonist' | 'antagonist' | 'supporting'
  appearance: string
  personality: string
  background: string
  abilities?: string
  weaknesses?: string
}

export interface GenerateChapterInput {
  chapterTitle: string
  chapterNumber: number
  outline: string // JSON string
  genre: string
  targetWords: number
  previousContext?: string
  characters?: string // JSON string
}

export interface PolishContentInput {
  content: string
  scope?: 'opening' | 'full' | 'selection'
  focus?: 'grammar' | 'flow' | 'dialogue' | 'description' | 'all'
  style?: 'professional' | 'casual' | 'literary'
}

/**
 * 解析函数: 大纲 JSON
 */
export function parseOutline(json: string): GenerateOutlineOutput {
  try {
    const parsed = JSON.parse(json)
    return {
      summary: parsed.summary || '',
      worldBuilding: parsed.worldBuilding || '',
      conflicts: parsed.conflicts || [],
      chapters: parsed.chapters || [],
    }
  } catch (error) {
    console.error('Failed to parse outline JSON:', error)
    // 降级处理
    return {
      summary: json.substring(0, 500),
      worldBuilding: '',
      conflicts: [],
      chapters: [],
    }
  }
}

/**
 * 解析函数: 人物 JSON
 */
export function parseCharacters(json: string): Character[] {
  try {
    return JSON.parse(json)
  } catch (error) {
    console.error('Failed to parse characters JSON:', error)
    return []
  }
}

/**
 * 纯函数: 生成小说大纲
 *
 * @example
 * ```ts
 * const outline = await generateOutline({
 *   title: "我的小说",
 *   genre: "玄幻",
 *   theme: "成长",
 *   chapterCount: 10
 * })
 * ```
 */
export async function generateOutline(
  input: GenerateOutlineInput
): Promise<GenerateOutlineOutput> {
  const llm = createZhipuChat({ model: 'glm-4-flash' }) as any as any

  const chain = RunnableSequence.from([
    novelOutlineTemplate,
    llm,
    new StringOutputParser(),
  ])

  const result = await chain.invoke(input)
  return parseOutline(result)
}

/**
 * 纯函数: 生成人物设定
 */
export async function generateCharacters(
  input: GenerateCharactersInput
): Promise<Character[]> {
  const llm = createZhipuChat({ model: 'glm-4-flash' }) as any

  const chain = RunnableSequence.from([
    characterGenerationTemplate,
    llm,
    new StringOutputParser(),
  ])

  const result = await chain.invoke({
    genre: input.genre,
    theme: input.theme,
    count: input.count || 3,
  })

  return parseCharacters(result)
}

/**
 * 纯函数: 生成章节内容
 */
export async function generateChapter(
  input: GenerateChapterInput
): Promise<string> {
  const llm = createZhipuChat({ model: 'glm-4-flash' }) as any

  const chain = RunnableSequence.from([
    chapterGenerationTemplate,
    llm,
    new StringOutputParser(),
  ])

  return await chain.invoke(input)
}

/**
 * 纯函数: 润色内容
 */
export async function polishContent(
  input: PolishContentInput
): Promise<string> {
  const llm = createZhipuChat({ model: 'glm-4-flash', temperature: 0.5 }) as any

  const chain = RunnableSequence.from([
    polishContentTemplate,
    llm,
    new StringOutputParser(),
  ])

  return await chain.invoke({
    content: input.content,
    scope: input.scope || 'full',
    focus: input.focus || 'all',
    style: input.style,
  })
}

/**
 * 组合函数: 生成大纲并解析
 */
export async function generateAndParseOutline(
  input: GenerateOutlineInput
): Promise<GenerateOutlineOutput> {
  const json = await generateOutline({
    ...input,
  })
  return parseOutline(JSON.stringify(json))
}

/**
 * 组合函数: 批量生成章节
 */
export async function generateChapters(
  chapters: Array<{ number: number; title: string; outline: any }>,
  config: Omit<GenerateChapterInput, 'chapterTitle' | 'chapterNumber' | 'outline'>
): Promise<string[]> {
  const results: string[] = []

  for (const chapter of chapters) {
    const content = await generateChapter({
      ...config,
      chapterTitle: chapter.title,
      chapterNumber: chapter.number,
      outline: JSON.stringify(chapter.outline),
    })
    results.push(content)
  }

  return results
}
