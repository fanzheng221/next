/**
 * 分镜生成链 (函数式组合)
 */

import { RunnableSequence } from '@langchain/core/runnables'
import type { RunnableConfig } from '@langchain/core/runnables'
import { createGeminiChat } from '../models/gemini'
import {
  analyzeAndGenerateShots,
  generateAllImagePrompts,
  type AnalyzeChapterInput,
  type Scene,
  type Shot,
} from '../tools/storyboard-tools'

/**
 * 链输入类型
 */
export interface StoryboardChainInput {
  chapters: Array<{
    number: number
    title: string
    content: string
  }>
  visualStyle?: string
  shotDensity?: 'sparse' | 'medium' | 'dense'
}

/**
 * 链输出类型
 */
export interface StoryboardChainOutput {
  scenes: Scene[]
  shots: Shot[]
  imagePrompts?: Map<string, string>
}

/**
 * 工厂函数: 创建分镜生成链
 */
export function createStoryboardChain(config?: {
  model?: string
  visualStyle?: string
  shotDensity?: 'sparse' | 'medium' | 'dense'
  onProgress?: (step: string, progress: number) => void
}) {
  const visualStyle = config?.visualStyle || 'cinematic'
  const shotDensity = config?.shotDensity || 'medium'

  return {
    async invoke(
      input: StoryboardChainInput,
      options?: RunnableConfig
    ): Promise<StoryboardChainOutput> {
      config?.onProgress?.('分析场景', 10)

      // 分析场景并生成镜头
      const result = await analyzeAndGenerateShots(input.chapters, {
        visualStyle,
        shotDensity,
      })

      config?.onProgress?.('场景分析完成', 60)

      // 可选: 生成图像提示词
      const imagePrompts = await generateAllImagePrompts(
        result.shots,
        result.scenes,
        { visualStyle }
      )

      config?.onProgress?.('分镜生成完成', 100)

      return {
        ...result,
        imagePrompts,
      }
    },
  }
}

/**
 * 便捷函数
 */
export const storyboardChain = createStoryboardChain()
export const denseStoryboardChain = createStoryboardChain({ shotDensity: 'dense' })
export const sparseStoryboardChain = createStoryboardChain({ shotDensity: 'sparse' })

/**
 * 简化函数: 直接生成分镜
 */
export async function generateStoryboard(
  input: StoryboardChainInput & {
    onProgress?: (step: string, progress: number) => void
  }
): Promise<StoryboardChainOutput> {
  const chain = createStoryboardChain({
    onProgress: input.onProgress,
  })

  return await chain.invoke(input)
}
