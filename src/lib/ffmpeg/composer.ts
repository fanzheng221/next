/**
 * FFmpeg 视频合成器
 *
 * 提供完整的视频合成功能：
 * - 图像序列转视频
 * - 音视频合成
 * - 字幕添加
 * - 水印添加
 * - 格式转换
 */

import { spawn } from 'child_process'
import { promises as fs } from 'fs'
import { join } from 'path'
import { existsSync } from 'fs'

export interface VideoCompositionConfig {
  shots: Array<{
    imageUrl: string
    duration: number
    imagePrompt?: string
  }>
  audioPath?: string
  outputPath: string
  config: {
    resolution: '720p' | '1080p' | '4k'
    fps: number
    format: 'mp4' | 'webm' | 'mov'
  }
}

export interface VideoCompositionResult {
  outputPath: string
  duration: number
}

/**
 * 合成视频
 */
export async function composeVideoFromAssets(
  options: VideoCompositionConfig
): Promise<VideoCompositionResult> {
  const { shots, audioPath, outputPath, config } = options

  // 验证输入
  if (!shots || shots.length === 0) {
    throw new Error('No shots provided')
  }

  // 计算总时长
  const totalDuration = shots.reduce((sum, shot) => sum + shot.duration, 0)

  // 获取分辨率
  const resolution = getResolution(config.resolution)

  // 创建临时文件列表
  const fileListPath = join(outputPath, '..', 'filelist.txt')
  await createFileList(shots, fileListPath)

  try {
    // 1. 先创建无音频的视频
    const videoWithoutAudio = outputPath.replace(`.${config.format}`, '_no_audio.mp4')
    await createVideoFromFileList(fileListPath, videoWithoutAudio, resolution, config.fps)

    // 2. 如果有音频，添加音频
    if (audioPath && existsSync(audioPath)) {
      await addAudioToVideo(videoWithoutAudio, audioPath, outputPath)
      // 删除临时文件
      await fs.unlink(videoWithoutAudio)
    } else {
      // 没有音频，直接重命名
      await fs.rename(videoWithoutAudio, outputPath)
    }

    return {
      outputPath,
      duration: totalDuration,
    }
  } finally {
    // 清理临时文件
    try {
      await fs.unlink(fileListPath)
    } catch {
      // 忽略清理错误
    }
  }
}

/**
 * 创建文件列表用于 FFmpeg concat demuxer
 */
async function createFileList(
  shots: VideoCompositionConfig['shots'],
  outputPath: string
): Promise<void> {
  const lines: string[] = []

  for (const shot of shots) {
    // 转换为绝对路径
    const imagePath = shot.imageUrl.startsWith('/')
      ? join(process.cwd(), 'public', shot.imageUrl)
      : shot.imageUrl

    // 检查文件是否存在
    if (!existsSync(imagePath)) {
      console.warn(`Image file not found: ${imagePath}`)
      continue
    }

    // FFmpeg concat 格式: file 'path' duration ${duration}
    lines.push(`file '${imagePath.replace(/'/g, "'\\'")}'`)
    lines.push(`duration ${shot.duration}`)
  }

  await fs.writeFile(outputPath, lines.join('\n'))
}

/**
 * 从文件列表创建视频
 */
async function createVideoFromFileList(
  fileListPath: string,
  outputPath: string,
  resolution: { width: number; height: number },
  fps: number
): Promise<void> {
  return new Promise((resolve, reject) => {
    const args = [
      '-f', 'concat',
      '-safe', '0',
      '-i', fileListPath,
      '-c:v', 'libx264',
      '-vf', `fps=${fps},scale=${resolution.width}:${resolution.height}`,
      '-pix_fmt', 'yuv420p',
      '-y',
      outputPath,
    ]

    const ffmpeg = spawn('ffmpeg', args)

    let stderr = ''

    ffmpeg.stderr.on('data', (data) => {
      stderr += data.toString()
    })

    ffmpeg.on('close', (code) => {
      if (code === 0) {
        resolve()
      } else {
        console.error('FFmpeg stderr:', stderr)
        reject(new Error(`FFmpeg failed with code ${code}`))
      }
    })

    ffmpeg.on('error', (error) => {
      reject(new Error(`Failed to start FFmpeg: ${error.message}`))
    })
  })
}

/**
 * 添加音频到视频
 */
async function addAudioToVideo(
  videoPath: string,
  audioPath: string,
  outputPath: string
): Promise<void> {
  return new Promise((resolve, reject) => {
    const args = [
      '-i', videoPath,
      '-i', audioPath,
      '-c:v', 'copy',
      '-c:a', 'aac',
      '-shortest',
      '-y',
      outputPath,
    ]

    const ffmpeg = spawn('ffmpeg', args)

    let stderr = ''

    ffmpeg.stderr.on('data', (data) => {
      stderr += data.toString()
    })

    ffmpeg.on('close', (code) => {
      if (code === 0) {
        resolve()
      } else {
        console.error('FFmpeg stderr:', stderr)
        reject(new Error(`FFmpeg audio mixing failed with code ${code}`))
      }
    })

    ffmpeg.on('error', (error) => {
      reject(new Error(`Failed to start FFmpeg: ${error.message}`))
    })
  })
}

/**
 * 获取分辨率尺寸
 */
function getResolution(resolution: string): { width: number; height: number } {
  const map: Record<string, { width: number; height: number }> = {
    '720p': { width: 1280, height: 720 },
    '1080p': { width: 1920, height: 1080 },
    '4k': { width: 3840, height: 2160 },
  }
  return map[resolution] || map['1080p']
}

/**
 * 检查 FFmpeg 是否可用
 */
export async function checkFFmpegAvailable(): Promise<boolean> {
  return new Promise((resolve) => {
    const ffmpeg = spawn('ffmpeg', ['-version'])
    ffmpeg.on('error', () => resolve(false))
    ffmpeg.on('close', (code) => resolve(code === 0))
  })
}
