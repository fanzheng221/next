/**
 * Veo 3.1 Video Generation Service
 *
 * Google Veo 3.1 API 封装（纯函数式 + 工厂函数模式）
 * 支持功能：
 * - 文生视频（带原生音频）
 * - 图片转视频（支持首尾帧插值）
 * - 参考图片（最多3张，用于人物/场景一致性）
 * - 视频延长（每次延长7秒，最多20次）
 * - 多分辨率（720p/1080p/4K）
 * - 多宽高比（16:9/9:16）
 *
 * 文档: https://ai.google.dev/gemini-api/docs/video
 */

import { GoogleGenAI, GenerateVideosOperation } from '@google/genai'
import { shouldUploadToObjectStorage, uploadBuffer } from '@/lib/storage/s3'

// ============ 类型定义 ============

export interface VeoVideoConfig {
  duration?: '4' | '6' | '8'
  resolution?: '720p' | '1080p' | '4k'
  aspectRatio?: '16:9' | '9:16'
  negativePrompt?: string
  personGeneration?: 'allow_all' | 'allow_adult' | 'dont_allow'
}

export interface VeoReferenceImage {
  image: string | Buffer // URL or image bytes
  referenceType: 'asset' // 素材参考
}

export interface VeoGenerateResult {
  success: boolean
  videoUrl?: string
  videoBytes?: Buffer
  duration?: number
  error?: string
  operationName?: string // 用于轮询
}

const getNumberEnv = (key: string, fallback: number) => {
  const parsed = Number(process.env[key])
  if (!Number.isFinite(parsed)) return fallback
  return Math.max(0, parsed)
}

const getGenerateRetryConfig = () => ({
  maxRetries: getNumberEnv('VEO_GENERATE_MAX_RETRIES', 2),
  retryDelayMs: getNumberEnv('VEO_GENERATE_RETRY_DELAY_MS', 1000),
})

const RETRYABLE_ERROR_PATTERNS = [
  /fetch failed/i,
  /network/i,
  /socket hang up/i,
  /ECONNRESET/i,
  /ETIMEDOUT/i,
  /EAI_AGAIN/i,
  /ENOTFOUND/i,
]

const getErrorMessage = (error: unknown) => {
  if (!error) return ''
  if (typeof error === 'string') return error
  const anyError = error as { message?: string; cause?: { message?: string } }
  return anyError.message || anyError.cause?.message || ''
}

const isRetryableGenerateError = (error: unknown) => {
  const message = getErrorMessage(error)
  return RETRYABLE_ERROR_PATTERNS.some((pattern) => pattern.test(message))
}

const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms))

export interface VeoConfig {
  apiKey?: string
  model?: string
}

export interface VeoService {
  generateVideo: (prompt: string, config?: VeoVideoConfig) => Promise<VeoGenerateResult>
  generateVideoFromImage: (
    prompt: string,
    image: Buffer,
    config?: VeoVideoConfig,
    lastFrame?: Buffer
  ) => Promise<VeoGenerateResult>
  generateVideoWithReferences: (
    prompt: string,
    referenceImages: VeoReferenceImage[],
    config?: VeoVideoConfig
  ) => Promise<VeoGenerateResult>
  extendVideo: (
    videoUrl: string,
    prompt: string,
    config?: Omit<VeoVideoConfig, 'duration'> & { resolution?: '720p' }
  ) => Promise<VeoGenerateResult>
  pollOperation: (
    operationName: string,
    pollInterval?: number,
    timeout?: number
  ) => Promise<VeoGenerateResult>
  generateVideoAndWait: (
    prompt: string,
    config?: VeoVideoConfig,
    pollConfig?: { pollInterval?: number; timeout?: number }
  ) => Promise<VeoGenerateResult>
  generateVideoWithReferencesAndWait: (
    prompt: string,
    referenceImages: VeoReferenceImage[],
    config?: VeoVideoConfig,
    pollConfig?: { pollInterval?: number; timeout?: number }
  ) => Promise<VeoGenerateResult>
  generateVideoFromImageAndWait: (
    prompt: string,
    image: Buffer,
    config?: VeoVideoConfig,
    lastFrame?: Buffer,
    pollConfig?: { pollInterval?: number; timeout?: number }
  ) => Promise<VeoGenerateResult>
}

// ============ 工厂函数 ============

/**
 * 创建 Veo 服务实例
 *
 * @param config 服务配置
 * @returns Veo 服务对象
 *
 * @example
 * ```typescript
 * const veoService = createVeoService({ model: 'veo-3.1-generate-preview' })
 * const result = await veoService.generateVideo('A beautiful sunset')
 * ```
 */
export function createVeoService(config: VeoConfig = {}): VeoService {
  const apiKey = config.apiKey || process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is required for Veo service')
  }

  const client = new GoogleGenAI({ apiKey })
  const model = config.model || 'veo-3.1-generate-preview'

  return {
    /**
     * 生成视频（文生视频）
     *
     * @param prompt 视频描述（支持对话、音效、环境音提示）
     * @param videoConfig 视频配置
     * @returns 生成结果
     *
     * @example
     * ```typescript
     * const result = await veoService.generateVideo(
     *   `A cinematic shot of a majestic lion in the savannah.
     *    The lion roars loudly: "I am the king of this land."
     *    Background: birds chirping, wind rustling through grass.`
     * )
     * ```
     */
    async generateVideo(
      prompt: string,
      videoConfig: VeoVideoConfig = {}
    ): Promise<VeoGenerateResult> {
      console.log(`🎬 [VeoService] 开始生成视频`, { prompt, config: videoConfig })

      const request = {
        model,
        prompt,
        config: {
          durationSeconds: parseInt(videoConfig.duration || '8'),
          resolution: videoConfig.resolution || '1080p',
          aspectRatio: videoConfig.aspectRatio || '16:9',
          negativePrompt: videoConfig.negativePrompt,
          personGeneration: videoConfig.personGeneration,
        },
      }

      const { maxRetries, retryDelayMs } = getGenerateRetryConfig()

      for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
        try {
          if (attempt > 0) {
            console.log(`🔁 [VeoService] 重试生成视频`, { attempt })
          }

          // 启动视频生成任务
          const operation = await client.models.generateVideos(request)

          console.log(`✅ [VeoService] 任务已启动`, { operationName: operation.name })

          // 返回 operationName，用于后续轮询
          return {
            success: true,
            operationName: operation.name,
          }
        } catch (error: any) {
          const shouldRetry =
            attempt < maxRetries && isRetryableGenerateError(error)

          if (shouldRetry) {
            const delay = retryDelayMs * (attempt + 1)
            console.warn(`⚠️ [VeoService] 生成视频失败，准备重试`, {
              attempt: attempt + 1,
              delay,
              error: getErrorMessage(error),
            })
            if (delay > 0) {
              await sleep(delay)
            }
            continue
          }

          console.error(`❌ [VeoService] 生成视频失败`, error)
          return {
            success: false,
            error: getErrorMessage(error) || 'Failed to generate video',
          }
        }
      }

      return {
        success: false,
        error: 'Failed to generate video',
      }
    },

    /**
     * 图片转视频（使用参考图片）
     *
     * @param prompt 视频描述
     * @param image 输入图片（作为首帧）
     * @param videoConfig 视频配置
     * @param lastFrame 可选的尾帧（用于插值）
     * @returns 生成结果
     *
     * @example
     * ```typescript
     * const result = await veoService.generateVideoFromImage(
     *   'The cat walks through the door and jumps on the sofa.',
     *   catImageBuffer
     * )
     * ```
     */
    async generateVideoFromImage(
      prompt: string,
      image: Buffer,
      videoConfig: VeoVideoConfig = {},
      lastFrame?: Buffer
    ): Promise<VeoGenerateResult> {
      try {
        console.log(`🎬 [VeoService] 开始图片转视频`, { prompt, hasLastFrame: !!lastFrame })

        const operation = await client.models.generateVideos({
          model,
          prompt,
          image: {
            imageBytes: image.toString('base64'),
            mimeType: 'image/png',
          },
          config: {
            ...videoConfig,
            lastFrame: lastFrame
              ? {
                  imageBytes: lastFrame.toString('base64'),
                  mimeType: 'image/png',
                }
              : undefined,
          },
        })

        console.log(`✅ [VeoService] 图片转视频任务已启动`, { operationName: operation.name })

        return {
          success: true,
          operationName: operation.name,
        }
      } catch (error: any) {
        console.error(`❌ [VeoService] 图片转视频失败`, error)
        return {
          success: false,
          error: error.message || 'Failed to generate video from image',
        }
      }
    },

    /**
     * 使用参考图片生成视频（人物/场景一致性）
     *
     * @param prompt 视频描述
     * @param referenceImages 参考图片列表（最多3张）
     * @param videoConfig 视频配置
     * @returns 生成结果
     *
     * @example
     * ```typescript
     * // 保持人物一致性
     * const result = await veoService.generateVideoWithReferences(
     *   'A woman in a red dress walks through the forest.',
     *   [
     *     { image: womanPortraitUrl, referenceType: 'asset' },
     *     { image: redDressUrl, referenceType: 'asset' },
     *   ]
     * )
     * ```
     */
    async generateVideoWithReferences(
      prompt: string,
      referenceImages: VeoReferenceImage[],
      videoConfig: VeoVideoConfig = {}
    ): Promise<VeoGenerateResult> {
      if (referenceImages.length > 3) {
        throw new Error('Veo supports maximum 3 reference images')
      }

      try {
        console.log(`🎬 [VeoService] 开始使用参考图片生成视频`, {
          prompt,
          referenceImageCount: referenceImages.length,
          config: videoConfig,
        })

        // Convert reference images to the expected format
        const apiReferenceImages = referenceImages.map(ref => ({
          referenceType: ref.referenceType,
          image: ref.image, // API accepts string URL or Buffer
        })) as any

        const operation = await client.models.generateVideos({
          model,
          prompt,
          config: {
            ...videoConfig,
            referenceImages: apiReferenceImages,
          },
        })

        console.log(`✅ [VeoService] 参考图片视频任务已启动`, { operationName: operation.name })

        return {
          success: true,
          operationName: operation.name,
        }
      } catch (error: any) {
        console.error(`❌ [VeoService] 参考图片视频生成失败`, error)
        return {
          success: false,
          error: error.message || 'Failed to generate video with references',
        }
      }
    },

    /**
     * 延长视频
     *
     * @param videoUrl 已生成的视频 URL（必须是 Veo 生成的）
     * @param prompt 延长部分的描述
     * @param videoConfig 视频配置
     * @returns 生成结果
     *
     * @example
     * ```typescript
     * const result = await veoService.extendVideo(
     *   '/veo-videos/scene-1.mp4',
     *   'The camera continues to pan right, revealing more of the landscape.'
     * )
     * ```
     */
    async extendVideo(
      videoUrl: string,
      prompt: string,
      videoConfig: Omit<VeoVideoConfig, 'duration'> & { resolution?: '720p' } = {}
    ): Promise<VeoGenerateResult> {
      try {
        console.log(`🎬 [VeoService] 开始延长视频`, { videoUrl, prompt })

        // 读取视频文件
        const fs = await import('fs/promises')
        const path = await import('path')

        let videoBuffer: Buffer
        if (videoUrl.startsWith('/')) {
          // 相对路径 → 绝对路径
          const absolutePath = path.join(process.cwd(), 'public', videoUrl)
          videoBuffer = await fs.readFile(absolutePath)
        } else if (videoUrl.startsWith('http')) {
          // URL → 下载
          const response = await fetch(videoUrl)
          videoBuffer = Buffer.from(await response.arrayBuffer())
        } else {
          videoBuffer = await fs.readFile(videoUrl)
        }

        const operation = await client.models.generateVideos({
          model,
          prompt,
          video: {
            videoBytes: videoBuffer.toString('base64'),
            mimeType: 'video/mp4',
          },
          config: {
            numberOfVideos: 1,
            resolution: videoConfig.resolution || '720p',
          },
        })

        console.log(`✅ [VeoService] 视频延长任务已启动`, { operationName: operation.name })

        return {
          success: true,
          operationName: operation.name,
        }
      } catch (error: any) {
        console.error(`❌ [VeoService] 延长视频失败`, error)
        return {
          success: false,
          error: error.message || 'Failed to extend video',
        }
      }
    },

    /**
     * 轮询操作状态并下载视频
     *
     * @param operationName 操作名称
     * @param pollInterval 轮询间隔（毫秒）
     * @param timeout 超时时间（毫秒）
     * @returns 生成结果（包含视频 URL）
     *
     * @example
     * ```typescript
     * // 启动生成
     * const { operationName } = await veoService.generateVideo(prompt)
     *
     * // 轮询直到完成
     * const result = await veoService.pollOperation(operationName)
     * if (result.success) {
     *   console.log('视频已生成:', result.videoUrl)
     * }
     * ```
     */
    async pollOperation(
      operationName: string,
      pollInterval: number = 10000,
      timeout: number = 360000 // 6 minutes
    ): Promise<VeoGenerateResult> {
      const startTime = Date.now()
      let operation = new GenerateVideosOperation()
      operation.name = operationName

      console.log(`⏳ [VeoService] 开始轮询操作`, { operationName, pollInterval })

      try {
        while (Date.now() - startTime < timeout) {
          // 检查操作状态
          operation = await client.operations.getVideosOperation({
            operation,
          })

          if (operation.done) {
            console.log(`✅ [VeoService] 操作完成`, { operationName })

            // 下载视频
            const response = operation.response
            if (!response || !response.generatedVideos || response.generatedVideos.length === 0) {
              throw new Error('No video in response')
            }
            const generatedVideo = response.generatedVideos[0]
            const video = generatedVideo.video

            // 保存视频到本地
            const fs = await import('fs/promises')
            const path = await import('path')
            const { randomUUID } = await import('crypto')

            const outputDir = path.join(process.cwd(), 'public', 'veo-videos')
            await fs.mkdir(outputDir, { recursive: true })

            const filename = `veo-${randomUUID()}.mp4`
            const outputPath = path.join(outputDir, filename)

            let videoBuffer: Buffer
            if (video?.videoBytes) {
              // Convert base64 string to Buffer
              videoBuffer = Buffer.from(video.videoBytes, 'base64')
              await fs.writeFile(outputPath, videoBuffer)
            } else if (video?.uri) {
              await client.files.download({
                file: video,
                downloadPath: outputPath,
              })
              videoBuffer = await fs.readFile(outputPath)
            } else {
              throw new Error('Video data is missing')
            }

            console.log(`💾 [VeoService] 视频已保存`, { filename, size: videoBuffer.length })
            let videoUrl = `/veo-videos/${filename}`

            if (shouldUploadToObjectStorage()) {
              try {
                videoUrl = await uploadBuffer(videoBuffer, `video/veo/${filename}`, 'video/mp4')
              } catch (error) {
                console.error('❌ [VeoService] 上传对象存储失败，已回退本地地址', error)
              }
            }

            return {
              success: true,
              videoUrl,
              videoBytes: videoBuffer,
              duration: 8, // Veo 默认 8 秒
            }
          }

          // 等待后继续轮询
          console.log(`⏳ [VeoService] 等待中... (${Math.floor((Date.now() - startTime) / 1000)}s)`)
          await new Promise((resolve) => setTimeout(resolve, pollInterval))
        }

        // 超时
        console.error(`❌ [VeoService] 操作超时`, { operationName, timeout })
        return {
          success: false,
          error: `Operation timeout after ${timeout}ms`,
        }
      } catch (error: any) {
        console.error(`❌ [VeoService] 轮询操作失败`, error)
        return {
          success: false,
          error: error.message || 'Failed to poll operation',
        }
      }
    },

    /**
     * 生成视频并轮询（便捷方法）
     *
     * @param prompt 视频描述
     * @param videoConfig 视频配置
     * @param pollConfig 轮询配置
     * @returns 生成结果
     *
     * @example
     * ```typescript
     * const result = await veoService.generateVideoAndWait(
     *   'A beautiful sunset over the ocean.',
     *   { resolution: '1080p' }
     * )
     * ```
     */
    async generateVideoAndWait(
      prompt: string,
      videoConfig: VeoVideoConfig = {},
      pollConfig: { pollInterval?: number; timeout?: number } = {}
    ): Promise<VeoGenerateResult> {
      // Step 1: 启动生成
      const initResult = await this.generateVideo(prompt, videoConfig)
      if (!initResult.success || !initResult.operationName) {
        return initResult
      }

      // Step 2: 轮询直到完成
      return this.pollOperation(
        initResult.operationName,
        pollConfig.pollInterval,
        pollConfig.timeout
      )
    },

    /**
     * 使用参考图片生成视频并轮询（便捷方法）
     */
    async generateVideoWithReferencesAndWait(
      prompt: string,
      referenceImages: VeoReferenceImage[],
      videoConfig: VeoVideoConfig = {},
      pollConfig: { pollInterval?: number; timeout?: number } = {}
    ): Promise<VeoGenerateResult> {
      const initResult = await this.generateVideoWithReferences(
        prompt,
        referenceImages,
        videoConfig
      )
      if (!initResult.success || !initResult.operationName) {
        return initResult
      }

      return this.pollOperation(
        initResult.operationName,
        pollConfig.pollInterval,
        pollConfig.timeout
      )
    },

    /**
     * 图片转视频并轮询（便捷方法）
     */
    async generateVideoFromImageAndWait(
      prompt: string,
      image: Buffer,
      videoConfig: VeoVideoConfig = {},
      lastFrame?: Buffer,
      pollConfig: { pollInterval?: number; timeout?: number } = {}
    ): Promise<VeoGenerateResult> {
      const initResult = await this.generateVideoFromImage(
        prompt,
        image,
        videoConfig,
        lastFrame
      )
      if (!initResult.success || !initResult.operationName) {
        return initResult
      }

      return this.pollOperation(
        initResult.operationName,
        pollConfig.pollInterval,
        pollConfig.timeout
      )
    },
  }
}

// ============ 默认实例 ============

/**
 * 默认 Veo 服务实例
 * 使用环境变量 GEMINI_API_KEY
 */
export const veoService = createVeoService()
