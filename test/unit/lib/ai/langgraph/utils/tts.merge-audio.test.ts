import path from 'path'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const checkFFmpegAvailableMock = vi.fn()
const checkFFprobeAvailableMock = vi.fn()
const getVideoInfoMock = vi.fn()
const composeTimelineMock = vi.fn()
const mkdirMock = vi.fn()
const copyFileMock = vi.fn()

vi.mock('@/lib/ffmpeg', () => ({
  checkFFmpegAvailable: checkFFmpegAvailableMock,
  checkFFprobeAvailable: checkFFprobeAvailableMock,
  getVideoInfo: getVideoInfoMock,
  composeTimeline: composeTimelineMock,
}))

vi.mock('fs/promises', () => ({
  mkdir: mkdirMock,
  copyFile: copyFileMock,
}))

import { mergeAudioToVideo } from '@/lib/ai/langgraph/utils/tts'

describe('mergeAudioToVideo', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    checkFFmpegAvailableMock.mockResolvedValue(true)
    checkFFprobeAvailableMock.mockResolvedValue(true)
    getVideoInfoMock.mockResolvedValue({
      duration: 12,
      width: 1920,
      height: 1080,
      fps: 30,
      codec: 'h264',
      hasAudio: false,
      size: 1024,
    })
    composeTimelineMock.mockResolvedValue(undefined)
    mkdirMock.mockResolvedValue(undefined)
    copyFileMock.mockResolvedValue(undefined)
  })

  it('ffmpeg/ffprobe 不可用时应回退为复制原视频并返回输出路径', async () => {
    checkFFmpegAvailableMock.mockResolvedValue(false)
    checkFFprobeAvailableMock.mockResolvedValue(false)
    getVideoInfoMock.mockRejectedValue(new Error('ffprobe not found'))

    const outputFilename = 'chapter-1-with-audio.mp4'
    const result = await mergeAudioToVideo({
      videoUrl: '/veo-videos/source.mp4',
      audioUrl: '/generated-audio/chapter-1.mp3',
      outputFilename,
      fallbackDuration: 33,
    })

    const publicDir = path.join(process.cwd(), 'public')
    expect(copyFileMock).toHaveBeenCalledWith(
      path.join(publicDir, '/veo-videos/source.mp4'),
      path.join(publicDir, 'generated-videos', outputFilename)
    )
    expect(composeTimelineMock).not.toHaveBeenCalled()
    expect(result).toEqual({
      url: `/generated-videos/${outputFilename}`,
      duration: 33,
    })
  })

  it('ffmpeg/ffprobe 可用时应走正常合成流程', async () => {
    const result = await mergeAudioToVideo({
      videoUrl: '/generated-videos/source.mp4',
      audioUrl: '/generated-audio/chapter-1.mp3',
      outputFilename: 'chapter-1-with-audio.mp4',
      fallbackDuration: 20,
    })

    expect(getVideoInfoMock).toHaveBeenCalledTimes(1)
    expect(composeTimelineMock).toHaveBeenCalledTimes(1)
    expect(copyFileMock).not.toHaveBeenCalled()
    expect(result.url).toBe('/generated-videos/chapter-1-with-audio.mp4')
    expect(result.duration).toBe(12)
  })
})
