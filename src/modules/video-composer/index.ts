/**
 * 音视频合成器模块
 *
 * 提供完整的视频合成功能：
 * - 音频时间轴编辑
 * - 视频渲染引擎
 * - 多轨合成
 * - 特效处理
 * - 导出功能
 */

import {
  createVideoFromImages,
  composeTimeline,
  addSubtitles,
  addWatermark,
  getVideoInfo,
  convertVideo,
  type VideoConfig,
  type TimelineClip,
  type AudioTrack,
  type SubtitleEntry,
} from '@/lib/ffmpeg'
import { aiService } from '@/lib/ai'

// ============ 配置类型 ============

export interface VideoCompositionConfig {
  width: number
  height: number
  fps: number
  aspectRatio: string
  codec: string
  bitrate?: string
  audioCodec?: string
}

export interface Timeline {
  videoClips: TimelineClip[]
  audioTracks: AudioTrack[]
  duration: number
}

export interface SubtitleConfig {
  entries: SubtitleEntry[]
  fontSize?: number
  fontColor?: string
  position?: 'top' | 'center' | 'bottom'
  backgroundColor?: string
}

export interface ExportConfig {
  format: 'mp4' | 'webm' | 'mov'
  quality: 'low' | 'medium' | 'high'
  outputPath: string
  onProgress?: (progress: number) => void
}

// ============ 音视频合成器类 ============

export class VideoComposer {
  private timelines: Map<string, Timeline> = new Map()

  /**
   * 创建时间轴
   */
  createTimeline(id: string): Timeline {
    const timeline: Timeline = {
      videoClips: [],
      audioTracks: [],
      duration: 0,
    }
    this.timelines.set(id, timeline)
    return timeline
  }

  /**
   * 添加视频剪辑到时间轴
   */
  addVideoClip(
    timelineId: string,
    clip: Omit<TimelineClip, 'startTime'>
  ): Timeline {
    const timeline = this.timelines.get(timelineId)
    if (!timeline) throw new Error(`Timeline ${timelineId} not found`)

    // 找到最早的可用开始时间
    const startTime = this.findAvailableStartTime(timeline, clip.duration)

    const newClip: TimelineClip = {
      ...clip,
      startTime,
    }

    timeline.videoClips.push(newClip)
    this.updateTimelineDuration(timeline)

    return timeline
  }

  /**
   * 添加音频轨道到时间轴
   */
  addAudioTrack(
    timelineId: string,
    track: Omit<AudioTrack, 'startTime'>
  ): Timeline {
    const timeline = this.timelines.get(timelineId)
    if (!timeline) throw new Error(`Timeline ${timelineId} not found`)

    const startTime = this.findAvailableStartTime(timeline, track.duration || 10)

    const newTrack: AudioTrack = {
      ...track,
      startTime,
    }

    timeline.audioTracks.push(newTrack)
    this.updateTimelineDuration(timeline)

    return timeline
  }

  /**
   * 移除视频剪辑
   */
  removeVideoClip(timelineId: string, clipIndex: number): Timeline {
    const timeline = this.timelines.get(timelineId)
    if (!timeline) throw new Error(`Timeline ${timelineId} not found`)

    timeline.videoClips.splice(clipIndex, 1)
    this.updateTimelineDuration(timeline)

    return timeline
  }

  /**
   * 移除音频轨道
   */
  removeAudioTrack(timelineId: string, trackIndex: number): Timeline {
    const timeline = this.timelines.get(timelineId)
    if (!timeline) throw new Error(`Timeline ${timelineId} not found`)

    timeline.audioTracks.splice(trackIndex, 1)
    this.updateTimelineDuration(timeline)

    return timeline
  }

  /**
   * 生成音频TTS
   */
  async generateSpeech(
    text: string,
    options?: {
      voice?: string
      rate?: number
      volume?: number
    }
  ): Promise<{ audioBuffer: Buffer; duration: number }> {
    const arrayBuffer = await aiService.generateSpeech(text, {
      voice: options?.voice,
      rate: options?.rate,
    })

    const audioBuffer = Buffer.from(arrayBuffer)
    const duration = aiService.estimateSpeechDuration(text, options?.rate)

    return { audioBuffer, duration }
  }

  /**
   * 批量生成音频（分章节）
   */
  async generateSpeechBatch(
    texts: string[],
    onProgress?: (current: number, total: number) => void
  ): Promise<Array<{ audioBuffer: Buffer; duration: number; index: number }>> {
    const results: Array<{ audioBuffer: Buffer; duration: number; index: number }> = []

    for (let i = 0; i < texts.length; i++) {
      const result = await this.generateSpeech(texts[i])
      results.push({ ...result, index: i })

      if (onProgress) {
        onProgress(i + 1, texts.length)
      }
    }

    return results
  }

  /**
   * 合成时间轴
   */
  async composeTimeline(
    timelineId: string,
    outputPath: string,
    config: Partial<VideoConfig> = {}
  ): Promise<void> {
    const timeline = this.timelines.get(timelineId)
    if (!timeline) throw new Error(`Timeline ${timelineId} not found`)

    await composeTimeline(
      timeline.videoClips,
      timeline.audioTracks,
      outputPath,
      config
    )
  }

  /**
   * 从图像序列创建视频
   */
  async createFromImages(
    images: string[],
    outputPath: string,
    config: Partial<VideoCompositionConfig> = {}
  ): Promise<void> {
    const finalConfig: VideoConfig = {
      width: config.width || 1920,
      height: config.height || 1080,
      fps: config.fps || 24,
      aspectRatio: config.aspectRatio || '16:9',
      codec: config.codec || 'libx264',
      bitrate: config.bitrate || '5M',
      audioCodec: config.audioCodec || 'aac',
    }

    await createVideoFromImages(images, outputPath, finalConfig)
  }

  /**
   * 添加字幕
   */
  async addSubtitles(
    videoPath: string,
    subtitles: SubtitleEntry[],
    outputPath: string,
    config?: SubtitleConfig
  ): Promise<void> {
    await addSubtitles(videoPath, subtitles, outputPath, {
      fontSize: config?.fontSize,
      fontColor: config?.fontColor,
      position: config?.position,
      backgroundColor: config?.backgroundColor,
    })
  }

  /**
   * 添加水印
   */
  async addWatermark(
    videoPath: string,
    watermarkPath: string,
    outputPath: string,
    options?: {
      position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center'
      opacity?: number
      scale?: number
    }
  ): Promise<void> {
    await addWatermark(videoPath, {
      source: watermarkPath,
      position: options?.position || 'bottom-right',
      opacity: options?.opacity,
      scale: options?.scale,
    }, outputPath)
  }

  /**
   * 导出视频
   */
  async export(
    timelineId: string,
    config: ExportConfig
  ): Promise<{ outputPath: string; duration: number; size: number }> {
    const timeline = this.timelines.get(timelineId)
    if (!timeline) throw new Error(`Timeline ${timelineId} not found`)

    // 模拟进度更新
    if (config.onProgress) {
      config.onProgress(0)
    }

    // 合成时间轴
    await this.composeTimeline(timelineId, config.outputPath)

    if (config.onProgress) {
      config.onProgress(70)
    }

    // 转换格式
    const finalPath = config.outputPath.replace(/\.[^.]+$/, `.${config.format}`)
    await convertVideo(config.outputPath, finalPath, config.format, config.quality)

    if (config.onProgress) {
      config.onProgress(100)
    }

    // 获取视频信息
    const info = await getVideoInfo(finalPath)

    return {
      outputPath: finalPath,
      duration: info.duration,
      size: info.size,
    }
  }

  /**
   * 预览时间轴
   */
  previewTimeline(timelineId: string): {
    videoClips: TimelineClip[]
    audioTracks: AudioTrack[]
    duration: number
  } {
    const timeline = this.timelines.get(timelineId)
    if (!timeline) throw new Error(`Timeline ${timelineId} not found`)

    return {
      videoClips: timeline.videoClips,
      audioTracks: timeline.audioTracks,
      duration: timeline.duration,
    }
  }

  /**
   * 清空时间轴
   */
  clearTimeline(timelineId: string): Timeline {
    const timeline = this.timelines.get(timelineId)
    if (!timeline) throw new Error(`Timeline ${timelineId} not found`)

    timeline.videoClips = []
    timeline.audioTracks = []
    timeline.duration = 0

    return timeline
  }

  // ============ 辅助方法 ============

  private findAvailableStartTime(timeline: Timeline, duration: number): number {
    // 简单实现：追加到末尾
    // 实际实现中可以考虑重叠和间隙
    const videoEnd = timeline.videoClips.length > 0
      ? Math.max(...timeline.videoClips.map(c => c.startTime + c.duration))
      : 0
    const audioEnd = timeline.audioTracks.length > 0
      ? Math.max(...timeline.audioTracks.map(t => t.startTime + (t.duration || 0)))
      : 0

    return Math.max(videoEnd, audioEnd)
  }

  private updateTimelineDuration(timeline: Timeline): void {
    const videoEnd = timeline.videoClips.length > 0
      ? Math.max(...timeline.videoClips.map(c => c.startTime + c.duration))
      : 0
    const audioEnd = timeline.audioTracks.length > 0
      ? Math.max(...timeline.audioTracks.map(t => t.startTime + (t.duration || 0)))
      : 0

    timeline.duration = Math.max(videoEnd, audioEnd)
  }
}

// ============ 默认实例 ============

export const videoComposer = new VideoComposer()
