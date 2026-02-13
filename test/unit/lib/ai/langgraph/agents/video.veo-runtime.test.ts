import { describe, expect, it, vi, beforeEach } from 'vitest'

const { generateVideoAndWaitMock, mergeAudioToVideoMock, accessMock } = vi.hoisted(() => ({
  generateVideoAndWaitMock: vi.fn(),
  mergeAudioToVideoMock: vi.fn(),
  accessMock: vi.fn(),
}))

vi.mock('@/lib/ai/gemini/veo', () => ({
  createVeoService: () => ({
    generateVideoAndWait: generateVideoAndWaitMock,
  }),
}))

vi.mock('@/lib/ai/langgraph/utils/tts', () => ({
  mergeAudioToVideo: mergeAudioToVideoMock,
}))

vi.mock('fs/promises', () => ({
  access: accessMock,
}))

import { veoVideoAgent } from '@/lib/ai/langgraph/agents/video'

function createState() {
  return {
    config: {
      video: {
        useVeo: true,
        resolution: '1080p',
        aspectRatio: '16:9',
        enableMerge: false,
      },
      tts: {
        voice: 'zh-CN-XiaoxiaoNeural',
        rate: 1,
      },
    },
    storyboard: {
      scenes: [],
      script: '',
      shots: [
        {
          id: 'shot-1',
          sceneId: 'scene-1-1',
          shotNumber: 1,
          shotType: 'WIDE',
          angle: null,
          movement: null,
          duration: 4,
          description: '主角走进古城',
          dialogue: null,
          audioPrompt: null,
          imagePrompt: null,
          imageUrl: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
    },
    video: {
      audioTracks: [
        {
          chapterNumber: 1,
          url: '/generated-audio/chapter-1.mp3',
          duration: 18,
          voice: 'zh-CN-XiaoxiaoNeural',
        },
      ],
    },
  } as any
}

describe('veoVideoAgent 运行时集成', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    accessMock.mockResolvedValue(undefined)
  })

  it('应使用 Gemini 返回的视频地址并传给音视频合成', async () => {
    generateVideoAndWaitMock.mockResolvedValue({
      success: true,
      videoUrl: '/veo-videos/veo-test.mp4',
      duration: 8,
    })
    mergeAudioToVideoMock.mockResolvedValue({
      url: '/generated-videos/chapter-1-with-audio.mp4',
      duration: 18,
    })

    const result = await veoVideoAgent(createState())

    expect(generateVideoAndWaitMock).toHaveBeenCalledTimes(1)
    expect(mergeAudioToVideoMock).toHaveBeenCalledWith(
      expect.objectContaining({
        videoUrl: '/veo-videos/veo-test.mp4',
        outputFilename: 'chapter-1-with-audio.mp4',
        fallbackDuration: 18,
      })
    )
    expect(result.error).toBeUndefined()
    expect(result.video?.chapterVideos?.[0]?.url).toBe('/generated-videos/chapter-1-with-audio.mp4')
  })

  it('Gemini 未返回可用视频地址时应返回执行错误', async () => {
    generateVideoAndWaitMock.mockResolvedValue({
      success: false,
      error: 'generation failed',
    })

    const result = await veoVideoAgent(createState())

    expect(result.error).toBeDefined()
    expect(result.error?.step).toBe('video')
  })
})
