/**
 * 音视频统一服务接口层（纯函数式 + 工厂函数模式）
 *
 * 为所有音视频相关功能提供统一的调用接口
 * 支持 TTS 语音合成、FFmpeg 视频渲染
 *
 * 注意：此模块仅限服务器端使用，客户端需要通过 API 路由调用
 */

// ============ 类型定义 ============

export interface TTSConfig {
  voice?: string
  rate?: number
  pitch?: number
  volume?: number
}

export interface TTSResult {
  success: boolean
  url?: string
  path?: string
  duration?: number
  error?: string
}

export interface TTSVoice {
  id: string
  name: string
  locale: string
  localeName: string
  gender: 'Male' | 'Female'
  description?: string
}

export interface TTSService {
  synthesize: (text: string, options?: TTSConfig) => Promise<TTSResult>
  estimateDuration: (text: string, rate?: number) => number
  getAvailableVoices: () => TTSVoice[]
}

export interface VideoClip {
  id: string
  path: string
  duration: number
  startTime?: number
}

export interface AudioTrack {
  id: string
  path: string
  duration: number
  volume?: number
  startTime?: number
}

export interface VideoExportConfig {
  format: 'mp4' | 'webm' | 'mov'
  quality: 'low' | 'medium' | 'high'
  outputPath: string
  onProgress?: (progress: number) => void
}

export interface VideoExportResult {
  outputPath: string
  duration: number
  size: number
}

export interface VideoComposer {
  createTimeline: (id: string) => any
  addVideoClip: (timelineId: string, clip: Omit<VideoClip, 'startTime'>) => any
  addAudioTrack: (timelineId: string, track: Omit<AudioTrack, 'startTime'>) => any
  export: (timelineId: string, config: VideoExportConfig) => Promise<VideoExportResult>
  previewTimeline: (timelineId: string) => any
}

// ============ TTS 服务工厂函数 ============

/**
 * 创建 TTS 服务实例
 *
 * @param config 默认配置
 * @returns TTS 服务对象
 *
 * @example
 * ```typescript
 * const ttsService = createTTSService({ voice: 'zh-CN-XiaoxiaoNeural' })
 * const result = await ttsService.synthesize('你好世界')
 * ```
 */
export function createTTSService(config: TTSConfig = {}): TTSService {
  // 延迟加载 TTS 服务
  let service: any = null

  const getService = () => {
    if (!service) {
      service = require('@/lib/tts').ttsService
    }
    return service
  }

  return {
    /**
     * 合成语音（文本转音频）
     * @param text 要转换的文本
     * @param options 配置选项
     * @returns 音频结果
     */
    async synthesize(
      text: string,
      options?: TTSConfig
    ): Promise<TTSResult> {
      try {
        const svc = getService()
        const mergedOptions = { ...config, ...options }
        const result = await svc.synthesize(text, mergedOptions)
        return result
      } catch (error) {
        console.error('TTS synthesis failed:', error)
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      }
    },

    /**
     * 估算语音时长
     * @param text 文本内容
     * @param rate 语速（默认使用配置值或 1.0）
     * @returns 估算的时长（秒）
     */
    estimateDuration(text: string, rate?: number): number {
      // 中文平均语速约 220 字/分钟
      const baseCharsPerMinute = 220
      const actualRate = rate ?? config.rate ?? 1.0
      const adjustedRate = baseCharsPerMinute * actualRate
      const durationMinutes = text.length / adjustedRate
      return Math.ceil(durationMinutes * 60)
    },

    /**
     * 获取可用中文声音列表
     */
    getAvailableVoices(): TTSVoice[] {
      const svc = getService()
      return svc.getAvailableVoices()
    },
  }
}

// ============ 视频合成服务工厂函数 ============

/**
 * 创建视频合成服务实例
 *
 * @returns 视频合成服务对象
 *
 * @example
 * ```typescript
 * const videoComposer = createVideoComposer()
 * const timeline = videoComposer.createTimeline('my-timeline')
 * ```
 */
export function createVideoComposer(): VideoComposer {
  // 延迟加载视频合成器
  let composer: any = null

  const getComposer = () => {
    if (!composer) {
      const { videoComposer: vc } = require('@/modules/video-composer')
      composer = vc
    }
    return composer
  }

  return {
    /**
     * 创建时间轴
     * @param id 时间轴 ID
     * @returns 时间轴对象
     */
    createTimeline(id: string) {
      return getComposer().createTimeline(id)
    },

    /**
     * 添加视频剪辑到时间轴
     * @param timelineId 时间轴 ID
     * @param clip 视频剪辑配置
     * @returns 更新后的时间轴
     */
    addVideoClip(
      timelineId: string,
      clip: Omit<VideoClip, 'startTime'>
    ) {
      return getComposer().addVideoClip(timelineId, clip)
    },

    /**
     * 添加音频轨道到时间轴
     * @param timelineId 时间轴 ID
     * @param track 音频轨道配置
     * @returns 更新后的时间轴
     */
    addAudioTrack(
      timelineId: string,
      track: Omit<AudioTrack, 'startTime'>
    ) {
      return getComposer().addAudioTrack(timelineId, track)
    },

    /**
     * 导出视频
     * @param timelineId 时间轴 ID
     * @param exportConfig 导出配置
     * @returns 导出结果
     */
    async export(
      timelineId: string,
      exportConfig: VideoExportConfig
    ): Promise<VideoExportResult> {
      return getComposer().export(timelineId, exportConfig)
    },

    /**
     * 预览时间轴
     * @param timelineId 时间轴 ID
     * @returns 时间轴信息
     */
    previewTimeline(timelineId: string) {
      return getComposer().previewTimeline(timelineId)
    },
  }
}

// ============ 默认实例 ============

/**
 * 默认 TTS 服务实例
 */
export const ttsService = createTTSService()

/**
 * 默认视频合成服务实例
 */
export const videoCompositionService = createVideoComposer()
