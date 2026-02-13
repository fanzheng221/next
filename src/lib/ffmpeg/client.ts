/**
 * FFmpeg Service
 *
 * 提供视频处理和渲染功能：
 * - 音视频合成
 * - 图像序列转视频
 * - 视频剪辑和拼接
 * - 添加字幕和水印
 * - 视频导出
 */

import { exec } from 'child_process'
import { promisify } from 'util'
import { writeFile, unlink, mkdir } from 'fs/promises'
import { join } from 'path'
import { tmpdir } from 'os'

const execAsync = promisify(exec)

// ============ 配置类型 ============

export interface VideoConfig {
  width: number
  height: number
  fps: number
  aspectRatio: string
  codec: string
  bitrate?: string
  audioCodec?: string
  audioBitrate?: string
}

export interface TimelineClip {
  type: 'image' | 'video'
  source: string // 文件路径或URL
  startTime: number // 在时间轴上的开始时间（秒）
  duration: number // 持续时间（秒）
  fadeIn?: number // 淡入时长（秒）
  fadeOut?: number // 淡出时长（秒）
}

export interface AudioTrack {
  source: string
  startTime: number
  duration?: number
  volume?: number // 0-1
  fadeIn?: number
  fadeOut?: number
}

export interface SubtitleEntry {
  start: number // 开始时间（秒）
  end: number // 结束时间（秒）
  text: string
}

export interface Watermark {
  source: string
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center'
  opacity?: number // 0-1
  scale?: number // 0-1
}

// ============ 默认配置 ============

export const DEFAULT_VIDEO_CONFIG: VideoConfig = {
  width: 1920,
  height: 1080,
  fps: 24,
  aspectRatio: '16:9',
  codec: 'libx264',
  bitrate: '5M',
  audioCodec: 'aac',
  audioBitrate: '192k',
}

// ============ 核心函数 ============

/**
 * 从图像序列创建视频
 */
export async function createVideoFromImages(
  images: string[],
  outputPath: string,
  config: Partial<VideoConfig> = {}
): Promise<void> {
  const finalConfig = { ...DEFAULT_VIDEO_CONFIG, ...config }

  try {
    // 确保输出目录存在
    await mkdir(join(outputPath, '..'), { recursive: true })

    // 构建FFmpeg命令
    // 使用concat demuxer合并图像
    const concatFile = join(tmpdir(), `concat-${Date.now()}.txt`)
    const concatContent = images.map((img) => `file '${img}'`).join('\n')
    await writeFile(concatFile, concatContent)

    const command = [
      'ffmpeg',
      '-y', // 覆盖输出文件
      `-f concat`,
      `-safe 0`,
      `-i ${concatFile}`,
      `-c:v ${finalConfig.codec}`,
      `-r ${finalConfig.fps}`,
      `-b:v ${finalConfig.bitrate}`,
      `-pix_fmt yuv420p`, // 确保兼容性
      `-s ${finalConfig.width}x${finalConfig.height}`,
      outputPath,
    ].join(' ')

    await execAsync(command)

    // 清理临时文件
    await unlink(concatFile).catch(() => {})
  } catch (error) {
    console.error('FFmpeg create video from images error:', error)
    throw error
  }
}

/**
 * 合成时间轴（视频+音频）
 */
export async function composeTimeline(
  videoClips: TimelineClip[],
  audioTracks: AudioTrack[],
  outputPath: string,
  config: Partial<VideoConfig> = {}
): Promise<void> {
  const finalConfig = { ...DEFAULT_VIDEO_CONFIG, ...config }

  try {
    await mkdir(join(outputPath, '..'), { recursive: true })

    // 按开始时间排序
    const sortedClips = [...videoClips].sort((a, b) => a.startTime - b.startTime)
    const totalDuration = Math.max(
      ...sortedClips.map((c) => c.startTime + c.duration),
      ...audioTracks.map((t) => t.startTime + (t.duration || 999999))
    )

    // 构建filter_complex
    const filters: string[] = []
    const inputs: string[] = []
    let audioInputs = 0

    // 处理视频剪辑
    sortedClips.forEach((clip, index) => {
      inputs.push(`-loop 1 -i ${clip.source}`)
      const fadeInFilter = clip.fadeIn ? `,fade=t=in:st=0:d=${clip.fadeIn}:alpha=1` : ''
      const fadeOutFilter = clip.fadeOut ? `,fade=t=out:st=${clip.duration - clip.fadeOut}:d=${clip.fadeOut}:alpha=1` : ''
      const durationFilter = `trim=start=0:duration=${clip.duration},setpts=PTS-STARTPTS`

      filters.push(
        `[${index}:v]${durationFilter}${fadeInFilter}${fadeOutFilter}[v${index}]`
      )
    })

    // 合并所有视频流
    const videoInputs = sortedClips.map((_, i) => `[v${i}]`).join('')
    filters.push(`${videoInputs}concat=n=${sortedClips.length}:v=1:a=0[outv]`)

    // 处理音频轨道
    audioTracks.forEach((track, index) => {
      inputs.push(`-i ${track.source}`)
      const volumeFilter = track.volume !== undefined ? `volume=${track.volume}` : ''
      const fadeInFilter = track.fadeIn ? `afade=t=in:st=0:d=${track.fadeIn}` : ''
      const fadeOutFilter = track.fadeOut ? `afade=t=out:st=${(track.duration || 10) - track.fadeOut}:d=${track.fadeOut}` : ''

      filters.push(
        `[${sortedClips.length + index}:a]${volumeFilter},${fadeInFilter},${fadeOutFilter}[a${index}]`
      )
      audioInputs++
    })

    // 合并所有音频流
    if (audioInputs > 0) {
      const audioStreams = Array.from({ length: audioInputs }, (_, i) => `[a${i}]`).join('')
      const amixFilter = audioInputs === 1 ? `[a0]copy[outa]` : `${audioStreams}amix=inputs=${audioInputs}:duration=longest[outa]`
      filters.push(amixFilter)
    }

    const command = [
      'ffmpeg',
      '-y',
      inputs.join(' '),
      `-filter_complex "${filters.join(';')}"`,
      `-map "[outv]"`,
      audioInputs > 0 ? `-map "[outa]"` : '',
      `-c:v ${finalConfig.codec}`,
      `-b:v ${finalConfig.bitrate}`,
      `-pix_fmt yuv420p`,
      `-r ${finalConfig.fps}`,
      `-s ${finalConfig.width}x${finalConfig.height}`,
      audioInputs > 0 ? `-c:a ${finalConfig.audioCodec} -b:a ${finalConfig.audioBitrate}` : '',
      `-t ${totalDuration}`,
      outputPath,
    ].filter(Boolean).join(' ')

    await execAsync(command)
  } catch (error) {
    console.error('FFmpeg compose timeline error:', error)
    throw error
  }
}

/**
 * 添加字幕到视频
 */
export async function addSubtitles(
  videoPath: string,
  subtitles: SubtitleEntry[],
  outputPath: string,
  options?: {
    fontSize?: number
    fontColor?: string
    position?: 'top' | 'center' | 'bottom'
    backgroundColor?: string
  }
): Promise<void> {
  try {
    await mkdir(join(outputPath, '..'), { recursive: true })

    // 创建SRT文件
    const srtPath = join(tmpdir(), `subs-${Date.now()}.srt`)
    const srtContent = subtitles
      .map(
        (sub, index) =>
          `${index + 1}\n${formatSrtTime(sub.start)} --> ${formatSrtTime(sub.end)}\n${sub.text}\n`
      )
      .join('\n')

    await writeFile(srtPath, srtContent)

    // FFmpeg字幕filter
    const fontSize = options?.fontSize || 24
    const fontColor = options?.fontColor || '&HFFFFFF&'
    const alignment = options?.position === 'top' ? '2' : options?.position === 'center' ? '5' : '8'

    const command = [
      'ffmpeg',
      '-y',
      `-i ${videoPath}`,
      `-vf "subtitles=${srtPath}:force_style='FontSize=${fontSize},PrimaryColour=${fontColor},Alignment=${alignment}'"`,
      outputPath,
    ].join(' ')

    await execAsync(command)

    // 清理临时文件
    await unlink(srtPath).catch(() => {})
  } catch (error) {
    console.error('FFmpeg add subtitles error:', error)
    throw error
  }
}

/**
 * 添加水印到视频
 */
export async function addWatermark(
  videoPath: string,
  watermark: Watermark,
  outputPath: string
): Promise<void> {
  try {
    await mkdir(join(outputPath, '..'), { recursive: true })

    // 计算水印位置
    const positionMap = {
      'top-left': '10:10',
      'top-right': `W-w-10:10`,
      'bottom-left': `10:H-h-10`,
      'bottom-right': `W-w-10:H-h-10`,
      'center': '(W-w)/2:(H-h)/2',
    }

    const position = positionMap[watermark.position]
    const opacity = watermark.opacity !== undefined ? `format=rgba,colorchannelmixer=aa=${watermark.opacity}` : ''
    const scale = watermark.scale !== undefined ? `scale=iw*${watermark.scale}:-1` : ''

    const command = [
      'ffmpeg',
      '-y',
      `-i ${videoPath}`,
      `-i ${watermark.source}`,
      scale ? `-filter_complex "[1:v]${scale}[wm];[0:v][wm]overlay=${position}"` : `-filter_complex "[1:v]${opacity}[wm];[0:v][wm]overlay=${position}"`,
      outputPath,
    ].join(' ')

    await execAsync(command)
  } catch (error) {
    console.error('FFmpeg add watermark error:', error)
    throw error
  }
}

/**
 * 裁剪视频
 */
export async function trimVideo(
  videoPath: string,
  outputPath: string,
  startTime: number,
  duration?: number
): Promise<void> {
  try {
    await mkdir(join(outputPath, '..'), { recursive: true })

    const command = [
      'ffmpeg',
      '-y',
      `-ss ${startTime}`,
      `-i ${videoPath}`,
      duration ? `-t ${duration}` : '',
      '-c copy',
      outputPath,
    ].filter(Boolean).join(' ')

    await execAsync(command)
  } catch (error) {
    console.error('FFmpeg trim video error:', error)
    throw error
  }
}

/**
 * 拼接视频
 */
export async function concatVideos(
  videoPaths: string[],
  outputPath: string
): Promise<void> {
  try {
    await mkdir(join(outputPath, '..'), { recursive: true })

    const concatFile = join(tmpdir(), `concat-${Date.now()}.txt`)
    const concatContent = videoPaths.map((path) => `file '${path}'`).join('\n')
    await writeFile(concatFile, concatContent)

    const command = [
      'ffmpeg',
      '-y',
      `-f concat`,
      `-safe 0`,
      `-i ${concatFile}`,
      '-c copy',
      outputPath,
    ].join(' ')

    await execAsync(command)

    await unlink(concatFile).catch(() => {})
  } catch (error) {
    console.error('FFmpeg concat videos error:', error)
    throw error
  }
}

/**
 * 获取视频信息
 */
export async function getVideoInfo(videoPath: string): Promise<{
  duration: number
  width: number
  height: number
  fps: number
  codec: string
  hasAudio: boolean
  size: number
}> {
  try {
    const command = `ffprobe -v quiet -print_format json -show_format -show_streams "${videoPath}"`
    const { stdout } = await execAsync(command)
    const data = JSON.parse(stdout)

    const videoStream = data.streams?.find((s: any) => s.codec_type === 'video')
    const audioStream = data.streams?.find((s: any) => s.codec_type === 'audio')

    return {
      duration: parseFloat(data.format?.duration || '0'),
      width: videoStream?.width || 0,
      height: videoStream?.height || 0,
      fps: eval(videoStream?.r_frame_rate || '0'),
      codec: videoStream?.codec_name || '',
      hasAudio: !!audioStream,
      size: parseInt(data.format?.size || '0', 10),
    }
  } catch (error) {
    console.error('FFprobe get video info error:', error)
    throw error
  }
}

/**
 * 转换视频格式
 */
export async function convertVideo(
  inputPath: string,
  outputPath: string,
  format: 'mp4' | 'webm' | 'mov',
  quality: 'low' | 'medium' | 'high' = 'medium'
): Promise<void> {
  try {
    await mkdir(join(outputPath, '..'), { recursive: true })

    const bitrateMap = {
      low: '1M',
      medium: '3M',
      high: '8M',
    }

    const codecMap = {
      mp4: 'libx264',
      webm: 'libvpx-vp9',
      mov: 'libx264',
    }

    const command = [
      'ffmpeg',
      '-y',
      `-i ${inputPath}`,
      `-c:v ${codecMap[format]}`,
      `-b:v ${bitrateMap[quality]}`,
      `-c:a aac`,
      `-b:a 192k`,
      outputPath,
    ].join(' ')

    await execAsync(command)
  } catch (error) {
    console.error('FFmpeg convert video error:', error)
    throw error
  }
}

// ============ 辅助函数 ============

/**
 * 格式化SRT时间戳
 */
function formatSrtTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)
  const ms = Math.floor((seconds % 1) * 1000)

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`
}

/**
 * 检查FFmpeg是否可用
 */
export async function checkFFmpegAvailable(): Promise<boolean> {
  try {
    await execAsync('ffmpeg -version')
    return true
  } catch {
    return false
  }
}

/**
 * 检查 ffprobe 是否可用
 */
export async function checkFFprobeAvailable(): Promise<boolean> {
  try {
    await execAsync('ffprobe -version')
    return true
  } catch {
    return false
  }
}
