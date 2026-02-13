/**
 * 工作流链 (函数式组合)
 *
 * 整合小说、分镜、视频三大模块
 */

import type { RunnableConfig } from '@langchain/core/runnables'
import { generateNovel, type NovelChainInput, type NovelChainOutput } from '@/lib/ai/langchain/chains/novel-chain'
import { generateStoryboard, type StoryboardChainInput } from '@/lib/ai/langchain/chains/storyboard-chain'
import { generateVideo, type VideoChainInput } from '@/lib/ai/langchain/chains/video-chain'

/**
 * 工作流配置
 */
export interface WorkflowConfig {
  // 小说配置
  novel: {
    title: string
    genre: string
    theme: string
    chapterCount: number
  }
  // 分镜配置
  storyboard?: {
    visualStyle?: string
    shotDensity?: 'sparse' | 'medium' | 'dense'
  }
  // 视频配置
  video?: {
    resolution?: '720p' | '1080p' | '4k'
    fps?: number
    format?: 'mp4' | 'webm'
    voice?: string
    useVeo?: boolean // 是否使用 Veo 生成
  }
}

/**
 * 工作流结果
 */
export interface WorkflowResult {
  novel: NovelChainOutput
  storyboard: any
  video: any
  metadata: {
    completedAt: Date
    duration: number
    langsmithUrl?: string
  }
}

/**
 * 进度回调类型
 */
export type ProgressCallback = (progress: {
  phase: 'novel' | 'storyboard' | 'video'
  step: string
  progress: number
  message: string
}) => void

/**
 * 工厂函数: 创建完整工作流链
 */
export function createWorkflowChain(config?: {
  onProgress?: ProgressCallback
}) {
  return {
    async invoke(
      input: WorkflowConfig,
      options?: RunnableConfig
    ): Promise<WorkflowResult> {
      const startTime = Date.now()

      // 阶段 1: 小说生成
      config?.onProgress?.({
        phase: 'novel',
        step: '开始',
        progress: 0,
        message: '开始生成小说',
      })

      const novel = await generateNovel({
        ...input.novel,
        onProgress: (step, progress) => {
          config?.onProgress?.({
            phase: 'novel',
            step,
            progress: Math.round(progress * 0.3), // 小说占 30%
            message: step,
          })
        },
      })

      config?.onProgress?.({
        phase: 'novel',
        step: '完成',
        progress: 30,
        message: '小说生成完成',
      })

      // 阶段 2: 分镜生成
      config?.onProgress?.({
        phase: 'storyboard',
        step: '开始',
        progress: 30,
        message: '开始生成分镜',
      })

      const storyboard = await generateStoryboard({
        chapters: novel.chapters,
        visualStyle: input.storyboard?.visualStyle,
        shotDensity: input.storyboard?.shotDensity,
        onProgress: (step, progress) => {
          config?.onProgress?.({
            phase: 'storyboard',
            step,
            progress: 30 + Math.round(progress * 0.4), // 分镜占 40%
            message: step,
          })
        },
      })

      config?.onProgress?.({
        phase: 'storyboard',
        step: '完成',
        progress: 70,
        message: '分镜生成完成',
      })

      // 阶段 3: 视频合成
      config?.onProgress?.({
        phase: 'video',
        step: '开始',
        progress: 70,
        message: '开始合成视频',
      })

      const video = await generateVideo({
        shots: storyboard.shots.map((shot: any, index: number) => ({
          imageUrl: shot.imageUrl || '',
          duration: shot.duration || 3,
          sceneId: shot.sceneId,
        })),
        chapters: novel.chapters,
        ...input.video,
        onProgress: (step, progress) => {
          config?.onProgress?.({
            phase: 'video',
            step,
            progress: 70 + Math.round(progress * 0.3), // 视频占 30%
            message: step,
          })
        },
      })

      config?.onProgress?.({
        phase: 'video',
        step: '完成',
        progress: 100,
        message: '视频生成完成',
      })

      const duration = Date.now() - startTime

      return {
        novel,
        storyboard,
        video,
        metadata: {
          completedAt: new Date(),
          duration,
          langsmithUrl: process.env.LANGCHAIN_PROJECT
            ? `https://smith.langchain.com/${process.env.LANGCHAIN_PROJECT}`
            : undefined,
        },
      }
    },
  }
}

/**
 * 便捷函数
 */
export const workflowChain = createWorkflowChain()

/**
 * 简化函数: 执行完整工作流
 */
export async function executeWorkflow(
  config: WorkflowConfig & {
    onProgress?: ProgressCallback
  }
): Promise<WorkflowResult> {
  const chain = createWorkflowChain({
    onProgress: config.onProgress,
  })

  return await chain.invoke(config)
}
