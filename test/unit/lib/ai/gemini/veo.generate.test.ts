import { beforeEach, describe, expect, it, vi } from 'vitest'

const { generateVideosMock } = vi.hoisted(() => ({
  generateVideosMock: vi.fn(),
}))

vi.mock('@google/genai', () => {
  class GoogleGenAI {
    models = {
      generateVideos: generateVideosMock,
    }
    constructor(_config: any) {}
  }

  class GenerateVideosOperation {
    name?: string
  }

  return { GoogleGenAI, GenerateVideosOperation }
})

import { createVeoService } from '@/lib/ai/gemini/veo'

describe('VeoService.generateVideo', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    process.env.GEMINI_API_KEY = 'test-key'
    process.env.VEO_GENERATE_MAX_RETRIES = '2'
    process.env.VEO_GENERATE_RETRY_DELAY_MS = '0'
  })

  it('遇到可重试网络错误时会重试并成功返回', async () => {
    generateVideosMock
      .mockRejectedValueOnce(new TypeError('fetch failed sending request'))
      .mockResolvedValueOnce({ name: 'operations/test' })

    const service = createVeoService({ apiKey: 'test-key' })
    const result = await service.generateVideo('test prompt')

    expect(result.success).toBe(true)
    expect(result.operationName).toBe('operations/test')
    expect(generateVideosMock).toHaveBeenCalledTimes(2)
  })

  it('超过最大重试次数后返回失败', async () => {
    generateVideosMock.mockRejectedValue(new TypeError('fetch failed sending request'))

    const service = createVeoService({ apiKey: 'test-key' })
    const result = await service.generateVideo('test prompt')

    expect(result.success).toBe(false)
    expect(generateVideosMock).toHaveBeenCalledTimes(3)
  })

  it('不可重试错误不会重试', async () => {
    generateVideosMock.mockRejectedValue(new Error('permission denied'))

    const service = createVeoService({ apiKey: 'test-key' })
    const result = await service.generateVideo('test prompt')

    expect(result.success).toBe(false)
    expect(generateVideosMock).toHaveBeenCalledTimes(1)
  })
})
