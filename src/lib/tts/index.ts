/**
 * TTS (Text-to-Speech) 核心服务模块
 * 整合了 Edge TTS 调用、本地存储和对象存储上传功能
 */

import { EdgeTTS } from '@andresaya/edge-tts'
import { randomUUID } from 'crypto'
import { mkdir, writeFile } from 'fs/promises'
import { join } from 'path'
import {
  shouldSaveLocalMediaCopy,
  shouldUploadToObjectStorage,
  uploadBuffer,
} from '../storage/s3'

// ============ 类型定义 ============

export interface EdgeVoice {
  id: string
  name: string
  locale: string
  localeName: string
  gender: 'Male' | 'Female'
  age?: 'Adult' | 'Child' | 'Senior'
  description?: string
}

export interface TTSConfig {
  /** 声音 ID */
  voice?: string
  /** 语速 (0.5 ~ 2.0, 默认 1.0) */
  rate?: number
  /** 音调 (0.5 ~ 2.0, 默认 1.0) */
  pitch?: number
  /** 音量 (0 ~ 100, 默认 100) */
  volume?: number
}

export interface TTSResult {
  success: boolean
  url?: string        // 访问 URL (本地或对象存储)
  path?: string       // 本地文件路径 (如果有)
  duration?: number   // 音频时长(秒)
  error?: string
}

// ============ 常量定义 ============

export const CHINESE_VOICES: EdgeVoice[] = [
  { id: 'zh-CN-XiaoxiaoNeural', name: '晓晓', locale: 'zh-CN', localeName: '中文（中国）', gender: 'Female', description: '温柔女声，适合讲故事' },
  { id: 'zh-CN-YunxiNeural', name: '云希', locale: 'zh-CN', localeName: '中文（中国）', gender: 'Male', description: '温和男声，适合旁白' },
  { id: 'zh-CN-YunyangNeural', name: '云扬', locale: 'zh-CN', localeName: '中文（中国）', gender: 'Male', description: '沉稳男声，适合叙述' },
  { id: 'zh-CN-XiaoyiNeural', name: '晓伊', locale: 'zh-CN', localeName: '中文（中国）', gender: 'Female', description: '亲切女声，适合对话' },
  { id: 'zh-CN-YunjianNeural', name: '云健', locale: 'zh-CN', localeName: '中文（中国）', gender: 'Male', description: '有力男声，适合激昂场景' },
  { id: 'zh-CN-XiaochenNeural', name: '晓辰', locale: 'zh-CN', localeName: '中文（中国）', gender: 'Female', description: '活泼女声，适合年轻角色' },
  { id: 'zh-CN-XiaohanNeural', name: '晓涵', locale: 'zh-CN', localeName: '中文（中国）', gender: 'Female', description: '知性女声，适合知识类内容' },
  { id: 'zh-CN-XiaomengNeural', name: '晓梦', locale: 'zh-CN', localeName: '中文（中国）', gender: 'Female', description: '甜美女声，适合轻松内容' },
  { id: 'zh-CN-XiaomoNeural', name: '晓墨', locale: 'zh-CN', localeName: '中文（中国）', gender: 'Female', description: '冷静女声，适合悬疑内容' },
  { id: 'zh-CN-XiaoqiuNeural', name: '晓秋', locale: 'zh-CN', localeName: '中文（中国）', gender: 'Female', description: '成熟女声，适合稳重角色' },
  { id: 'zh-CN-XiaoshuangNeural', name: '晓双', locale: 'zh-CN', localeName: '中文（中国）', gender: 'Female', age: 'Child', description: '儿童女声，适合儿童角色' },
  { id: 'zh-CN-XiaoxuanNeural', name: '晓萱', locale: 'zh-CN', localeName: '中文（中国）', gender: 'Female', description: '温柔女声，适合温馨场景' },
  { id: 'zh-CN-XiaoyanNeural', name: '晓颜', locale: 'zh-CN', localeName: '中文（中国）', gender: 'Female', description: '清亮女声，适合清脆内容' },
  { id: 'zh-CN-XiaoyouNeural', name: '晓悠', locale: 'zh-CN', localeName: '中文（中国）', gender: 'Female', description: '悠扬女声，适合抒情内容' },
  { id: 'zh-CN-XiaozhenNeural', name: '晓甄', locale: 'zh-CN', localeName: '中文（中国）', gender: 'Female', description: '沉稳女声，适合严肃内容' },
]

export const DEFAULT_CONFIG: Required<TTSConfig> = {
  voice: 'zh-CN-XiaoxiaoNeural',
  rate: 1.0,
  pitch: 1.0,
  volume: 100,
}

// ============ TTS 服务类 ============

export class TTSService {
  private localOutputDir: string
  private useObjectStorage: boolean
  private saveLocalCopy: boolean

  constructor() {
    this.localOutputDir = join(process.cwd(), 'public', 'generated-audio')
    this.useObjectStorage = shouldUploadToObjectStorage()
    this.saveLocalCopy = shouldSaveLocalMediaCopy()
  }

  /**
   * 确保本地输出目录存在
   */
  private async ensureOutputDir(): Promise<void> {
    await mkdir(this.localOutputDir, { recursive: true })
  }

  /**
   * 生成语音 Buffer
   */
  async generateBuffer(text: string, config: TTSConfig = {}): Promise<Buffer> {
    const finalConfig = { ...DEFAULT_CONFIG, ...config }

    try {
      // EdgeTTS API 需先 synthesize 再 toBuffer，避免临时文件读写竞态导致 ENOENT
      const tts = new EdgeTTS()

      const ratePercent = Math.round((finalConfig.rate - 1) * 100)
      const pitchHz = Math.round((finalConfig.pitch - 1) * 100)
      const volumePercent = Math.round(finalConfig.volume - 100)

      // 生成音频数据并直接读取内存 Buffer
      await tts.synthesize(text, finalConfig.voice, {
        rate: ratePercent,
        pitch: pitchHz,
        volume: volumePercent,
      })

      return tts.toBuffer()
    } catch (error) {
      console.error('Edge TTS execution failed:', error)
      throw new Error(`TTS synthesis failed: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  /**
   * 合成语音并返回访问地址 (URL)
   * 根据配置自动选择本地存储或对象存储
   */
  async synthesize(text: string, config: TTSConfig = {}): Promise<TTSResult> {
    try {
      const buffer = await this.generateBuffer(text, config)
      const filename = `${randomUUID()}.mp3`
      let url = ''
      let path: string | undefined
      const shouldWriteLocal = this.saveLocalCopy || !this.useObjectStorage

      if (shouldWriteLocal) {
        // 保存到本地 public 目录（本地开发默认）
        await this.ensureOutputDir()
        path = join(this.localOutputDir, filename)
        await writeFile(path, buffer)
        if (!this.useObjectStorage) {
          url = `/generated-audio/${filename}`
        }
      }

      if (this.useObjectStorage) {
        try {
          // 上传到对象存储（腾讯云 COS）
          url = await uploadBuffer(buffer, `audio/${filename}`, 'audio/mpeg')
        } catch (error) {
          // 如果同时保留本地副本，则回退本地地址，避免流程整体失败
          if (shouldWriteLocal) {
            console.error('Object storage upload failed, fallback to local audio:', error)
            url = `/generated-audio/${filename}`
          } else {
            throw error
          }
        }
      }

      // 获取时长
      const duration = this.estimateDuration(text, config.rate)

      return {
        success: true,
        url,
        path,
        duration,
      }
    } catch (error) {
      console.error('TTS synthesis error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  }

  /**
   * 估算时长 (回退方案)
   */
  estimateDuration(text: string, rate: number = 1.0): number {
    // 中文平均语速约 220 字/分钟
    const baseCharsPerMinute = 220
    const adjustedRate = baseCharsPerMinute * (rate || 1.0)
    const durationMinutes = text.length / adjustedRate
    return Math.ceil(durationMinutes * 60)
  }

  /**
   * 获取可用中文声音
   */
  getAvailableVoices(): EdgeVoice[] {
    return CHINESE_VOICES
  }
}

// 导出单例
export const ttsService = new TTSService()

// 导出为了兼容性或直接使用的辅助函数
export const getChineseVoices = () => CHINESE_VOICES
export const estimateDuration = (text: string, rate: number = 1.0) => ttsService.estimateDuration(text, rate)
export const textToSpeech = async (text: string, config?: TTSConfig) => ttsService.generateBuffer(text, config)
