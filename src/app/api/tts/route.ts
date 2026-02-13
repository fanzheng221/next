/**
 * TTS (Text-to-Speech) API 路由
 *
 * 提供语音合成功能：
 * - 文本转语音
 * - 批量音频生成
 * - 音频文件保存
 */

import { NextRequest, NextResponse } from 'next/server'
import { textToSpeech, getChineseVoices, estimateDuration } from '@/lib/tts'
import { nanoid } from 'nanoid'
import { promises as fs } from 'fs'
import { join } from 'path'

const AUDIO_DIR = join(process.cwd(), 'public', 'generated-audio')

/**
 * 确保音频目录存在
 */
async function ensureAudioDir(): Promise<void> {
  try {
    await fs.access(AUDIO_DIR)
  } catch {
    await fs.mkdir(AUDIO_DIR, { recursive: true })
  }
}

/**
 * POST /api/tts - 生成语音
 */
export async function POST(request: NextRequest) {
  try {
    const { text, voice, rate = 1.0, pitch = 1.0 } = await request.json()

    if (!text || typeof text !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Invalid text parameter' },
        { status: 400 }
      )
    }

    // 使用默认语音（如果未指定）
    const selectedVoice = voice || 'zh-CN-XiaoxiaoNeural'

    // 生成音频
    const audioBuffer = await textToSpeech(text, {
      voice: selectedVoice,
      rate,
      pitch,
    })

    // 保存音频文件
    await ensureAudioDir()
    const filename = `tts-${nanoid()}.mp3`
    const filepath = join(AUDIO_DIR, filename)
    await fs.writeFile(filepath, Buffer.from(audioBuffer))

    // 计算音频时长
    const duration = estimateDuration(text, rate)

    return NextResponse.json({
      success: true,
      data: {
        audioUrl: `/generated-audio/${filename}`,
        duration,
        voice: selectedVoice,
      },
    })
  } catch (error) {
    console.error('TTS error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate speech',
      },
      { status: 500 }
    )
  }
}

/**
 * GET /api/tts - 获取可用语音列表
 */
export async function GET() {
  try {
    const voices = getChineseVoices()

    return NextResponse.json({
      success: true,
      data: voices,
    })
  } catch (error) {
    console.error('Failed to get voices:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to get available voices',
      },
      { status: 500 }
    )
  }
}
