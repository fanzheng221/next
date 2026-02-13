import { describe, it, expect, vi, beforeEach } from 'vitest'

// 解除全局 mock，确保测试使用的是真实实现
vi.unmock('@/lib/tts')
vi.unmock('@/lib/tts/index')

import { TTSService } from '../../../src/lib/tts/index'

// 模拟 fs/promises
const mockWriteFile = vi.fn().mockResolvedValue(undefined)
const mockMkdir = vi.fn().mockResolvedValue(undefined)

vi.mock('fs/promises', () => {
  const mocks = {
    writeFile: (...args: any[]) => mockWriteFile(...args),
    mkdir: (...args: any[]) => mockMkdir(...args),
  }
  return {
    ...mocks,
    default: mocks,
  }
})

// 模拟 @andresaya/edge-tts
const ttsMocks = vi.hoisted(() => ({
  mockSynthesize: vi.fn(),
  mockToBuffer: vi.fn().mockReturnValue(Buffer.from('mock-audio')),
}))

vi.mock('@andresaya/edge-tts', () => {
  const MockEdgeTTS = vi.fn(function(this: any) {
    this.synthesize = ttsMocks.mockSynthesize
    this.toBuffer = ttsMocks.mockToBuffer
  })
  return {
    EdgeTTS: MockEdgeTTS,
  }
})

// 模拟 s3
vi.mock('../storage/s3', () => ({
  uploadBuffer: vi.fn().mockResolvedValue('https://s3.example.com/audio.mp3')
}))

describe('TTSService', () => {
  let service: TTSService

  beforeEach(() => {
    vi.clearAllMocks()
    ttsMocks.mockSynthesize.mockResolvedValue(undefined)
    ttsMocks.mockToBuffer.mockReturnValue(Buffer.from('mock-audio'))
    service = new TTSService()
    // 强制重置为本地模式
    Object.defineProperty(service, 'useObjectStorage', { value: false, writable: true })
    Object.defineProperty(service, 'saveLocalCopy', { value: true, writable: true })
  })

  it('应该使用默认配置初始化', () => {
    expect(service).toBeDefined()
  })

  it('应该能生成音频 Buffer', async () => {
    ttsMocks.mockSynthesize.mockResolvedValue(undefined)

    const text = '你好，世界'
    const buffer = await service.generateBuffer(text)

    expect(ttsMocks.mockSynthesize).toHaveBeenCalled()
    expect(ttsMocks.mockToBuffer).toHaveBeenCalled()
    expect(buffer).toEqual(Buffer.from('mock-audio'))
  })

  it('应该正确传递 TTS 配置参数', async () => {
    const { EdgeTTS } = await import('@andresaya/edge-tts')

    await service.generateBuffer('测试文本', {
      voice: 'zh-CN-YunxiNeural',
      rate: 1.5,
      volume: 80
    })

    expect(EdgeTTS).toHaveBeenCalled()
    expect(ttsMocks.mockSynthesize).toHaveBeenCalledWith(
      '测试文本',
      'zh-CN-YunxiNeural',
      expect.objectContaining({
        rate: 50, // (1.5 - 1) * 100
        volume: -20, // 80 - 100
        pitch: 0,
      })
    )
  })

  it('应该处理合成错误', async () => {
    ttsMocks.mockSynthesize.mockRejectedValue(new Error('Network Error'))

    await expect(service.generateBuffer('fail')).rejects.toThrow('TTS synthesis failed')
  })

  it('synthesize 方法应该返回本地 URL', async () => {
    const result = await service.synthesize('测试保存')

    expect(result.success).toBe(true)
    expect(result.url).toMatch(/^\/generated-audio\/.*\.mp3$/)
    expect(mockMkdir).toHaveBeenCalled() // 确保目录存在
    expect(mockWriteFile).toHaveBeenCalled()
  })

  it('估算时长应该准确', () => {
    // 220字/分钟 => ~3.6字/秒
    // 10个字 => ~3秒
    const duration = service.estimateDuration('一二三四五六七八九十')
    expect(duration).toBeGreaterThan(0)
    expect(duration).toBeLessThan(10)
  })
})
