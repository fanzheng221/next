/**
 * 视频合成 API 路由
 *
 * 提供视频合成功能：
 * - 图像序列转视频
 * - 音视频合成
 * - 添加字幕和水印
 * - 视频导出
 */

import { NextRequest, NextResponse } from 'next/server'
import { composeVideoFromAssets } from '@/lib/ffmpeg/composer'
import { nanoid } from 'nanoid'
import { promises as fs } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'
import { shouldUploadToObjectStorage, uploadBuffer } from '@/lib/storage/s3'

const VIDEO_DIR = join(process.cwd(), 'public', 'generated-videos')

/**
 * 确保视频目录存在
 */
async function ensureVideoDir(): Promise<void> {
  try {
    await fs.access(VIDEO_DIR)
  } catch {
    await fs.mkdir(VIDEO_DIR, { recursive: true })
  }
}

async function resolveAudioPath(
  audioUrl?: string
): Promise<{ audioPath?: string; tempAudioPath?: string }> {
  if (!audioUrl) {
    return {}
  }

  if (audioUrl.startsWith('http://') || audioUrl.startsWith('https://')) {
    const response = await fetch(audioUrl)
    if (!response.ok) {
      throw new Error(`Failed to download remote audio: ${response.statusText}`)
    }

    const buffer = Buffer.from(await response.arrayBuffer())
    const tempAudioPath = join(tmpdir(), `audio-${nanoid()}.mp3`)
    await fs.writeFile(tempAudioPath, buffer)

    return { audioPath: tempAudioPath, tempAudioPath }
  }

  return { audioPath: join(process.cwd(), 'public', audioUrl) }
}

/**
 * POST /api/video/compose - 合成视频
 */
export async function POST(request: NextRequest) {
  let tempAudioPath: string | undefined

  try {
    const {
      shots,
      audioUrl,
      config = {
        resolution: '1080p',
        fps: 24,
        format: 'mp4',
      },
    } = await request.json()

    if (!shots || !Array.isArray(shots) || shots.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Invalid shots parameter' },
        { status: 400 }
      )
    }

    // 过滤有图像的镜头
    const validShots = shots.filter((shot: any) => shot.imageUrl)

    if (validShots.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No valid shots with images found' },
        { status: 400 }
      )
    }

    // 确保视频目录存在
    await ensureVideoDir()

    const audioResult = await resolveAudioPath(audioUrl)
    tempAudioPath = audioResult.tempAudioPath

    // 合成视频
    const result = await composeVideoFromAssets(
      {
        shots: validShots,
        audioPath: audioResult.audioPath,
        outputPath: join(VIDEO_DIR, `video-${nanoid()}.${config.format}`),
        config: {
          resolution: config.resolution,
          fps: config.fps,
          format: config.format,
        },
      }
    )

    const filename = result.outputPath.split('/').pop()
    const localVideoUrl = `/generated-videos/${filename}`
    let videoUrl = localVideoUrl

    if (filename && shouldUploadToObjectStorage()) {
      try {
        const videoBuffer = await fs.readFile(result.outputPath)
        const contentType = config.format === 'webm' ? 'video/webm' : 'video/mp4'
        videoUrl = await uploadBuffer(videoBuffer, `video/${filename}`, contentType)
      } catch (error) {
        console.error('Video upload failed, fallback to local video URL:', error)
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        videoUrl,
        duration: result.duration,
      },
    })
  } catch (error) {
    console.error('Video composition error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to compose video',
      },
      { status: 500 }
    )
  } finally {
    if (tempAudioPath) {
      try {
        await fs.unlink(tempAudioPath)
      } catch {
        // ignore cleanup errors
      }
    }
  }
}

/**
 * GET /api/video/status - 获取视频合成状态（预留）
 */
export async function GET() {
  return NextResponse.json({
    success: true,
    data: {
      status: 'ready',
      message: 'Video composition service is ready',
    },
  })
}
