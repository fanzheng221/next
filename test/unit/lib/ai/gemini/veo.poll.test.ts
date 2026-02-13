import { beforeEach, describe, expect, it, vi } from 'vitest'

const {
  getVideosOperationMock,
  downloadFileMock,
  writeFileMock,
  mkdirMock,
  readFileMock,
  randomUUIDMock,
} = vi.hoisted(() => ({
  getVideosOperationMock: vi.fn(),
  downloadFileMock: vi.fn(),
  writeFileMock: vi.fn(),
  mkdirMock: vi.fn(),
  readFileMock: vi.fn(),
  randomUUIDMock: vi.fn(() => 'test-uuid'),
}))

vi.mock('@google/genai', () => {
  class GenerateVideosOperation {
    name?: string
    done?: boolean
    response?: any
    _fromAPIResponse({ apiResponse }: { apiResponse: any }) {
      Object.assign(this, apiResponse)
      return this
    }
  }

  class GoogleGenAI {
    operations = {
      getVideosOperation: getVideosOperationMock,
    }
    files = {
      download: downloadFileMock,
    }
    constructor(_config: any) {}
  }

  return { GoogleGenAI, GenerateVideosOperation }
})

vi.mock('@/lib/storage/s3', () => ({
  shouldUploadToObjectStorage: () => false,
  uploadBuffer: vi.fn(),
}))

vi.mock('fs/promises', () => ({
  writeFile: writeFileMock,
  mkdir: mkdirMock,
  readFile: readFileMock,
}))

vi.mock('crypto', () => ({
  randomUUID: randomUUIDMock,
}))

import { createVeoService } from '@/lib/ai/gemini/veo'

describe('VeoService.pollOperation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    process.env.GEMINI_API_KEY = 'test-key'
    readFileMock.mockResolvedValue(Buffer.from('video'))
  })

  it('应使用 Operation 实例轮询并返回视频地址', async () => {
    getVideosOperationMock.mockImplementation(async ({ operation }: any) => {
      expect(typeof operation._fromAPIResponse).toBe('function')
      return operation._fromAPIResponse({
        apiResponse: {
          done: true,
          response: {
            generatedVideos: [
              { video: { videoBytes: Buffer.from('video').toString('base64') } },
            ],
          },
        },
      })
    })

    const service = createVeoService({ apiKey: 'test-key' })
    const result = await service.pollOperation(
      'models/veo-3.1-generate-preview/operations/test',
      1,
      1000
    )

    expect(result.success).toBe(true)
    expect(result.videoUrl).toBe('/veo-videos/veo-test-uuid.mp4')
    expect(writeFileMock).toHaveBeenCalledTimes(1)
  })

  it('当 videoBytes 缺失时应下载视频并返回地址', async () => {
    getVideosOperationMock.mockImplementation(async ({ operation }: any) => {
      return operation._fromAPIResponse({
        apiResponse: {
          done: true,
          response: {
            generatedVideos: [{ video: { uri: 'files/veo-video-test' } }],
          },
        },
      })
    })

    const service = createVeoService({ apiKey: 'test-key' })
    const result = await service.pollOperation(
      'models/veo-3.1-generate-preview/operations/test',
      1,
      1000
    )

    expect(result.success).toBe(true)
    expect(result.videoUrl).toBe('/veo-videos/veo-test-uuid.mp4')
    expect(downloadFileMock).toHaveBeenCalledTimes(1)
    expect(readFileMock).toHaveBeenCalledTimes(1)
  })
})
