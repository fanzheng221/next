/**
 * LangGraph API Client Unit Tests
 *
 * TDD: Tests written first, then implementation
 *
 * 测试 LangGraph API 客户端的功能：
 * - 非流式工作流执行
 * - SSE 流式工作流执行
 * - 错误处理
 * - 回调函数
 * - 取消执行
 * - 状态查询
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import type { VideoState } from '@/lib/ai/langgraph/state'

// 导入待测试的模块（在实现阶段创建）
import {
  executeLangGraphWorkflow,
  streamLangGraphWorkflow,
  cancelLangGraphExecution,
  getLangGraphStatus,
  type LangGraphWorkflowConfig,
  type LangGraphCallbacks,
  type ExecutionStatus,
} from '@/lib/api/langgraph-client'

describe('LangGraph API Client', () => {
  // 测试配置
  const mockConfig: LangGraphWorkflowConfig = {
    userId: 'user-123',
    title: '修仙传说',
    genre: '玄幻',
    theme: '凡人修仙，逆天改命',
    chapterCount: 3,
    visualStyle: '电影感',
    aspectRatio: '16:9',
    useVeo: true,
    voice: 'zh-CN-XiaoxiaoNeural',
    rate: 1.0,
  }

  // 模拟成功响应
  const mockSuccessResponse = {
    success: true,
    data: {
      config: {
        userId: 'user-123',
        novel: {
          title: '修仙传说',
          genre: '玄幻',
          theme: '凡人修仙，逆天改命',
          chapterCount: 3,
        },
      },
      novel: {
        outline: {
          title: '修仙传说',
          genre: '玄幻',
          theme: '凡人修仙，逆天改命',
          summary: '一个关于修仙的故事',
          keyEvents: [],
          chapters: [],
        },
        characters: [],
        chapters: [],
      },
      storyboard: {
        scenes: [],
        shots: [],
        script: '测试脚本',
      },
      video: {
        audioTracks: [],
        chapterVideos: [],
        fullVideoUrl: '/output/test.mp4',
        duration: 120,
      },
      progress: {
        currentStep: 'completed',
        stepProgress: 100,
        overallProgress: 100,
        message: '完成',
      },
      messages: [],
      error: null,
    } as VideoState,
    metadata: {
      generatedAt: '2025-01-15T10:30:00Z',
      duration: 120000,
      workflowEngine: 'langgraph',
    },
  }

  // 辅助函数：创建模拟 Response
  function createMockResponse(data: unknown, status = 200, headers?: Record<string, string>): Response {
    return {
      ok: status >= 200 && status < 300,
      status,
      headers: new Headers(headers),
      json: async () => data as never,
      text: async () => JSON.stringify(data),
      body: null,
      bodyUsed: false,
      arrayBuffer: async () => new ArrayBuffer(0),
      blob: async () => new Blob(),
      formData: async () => new FormData(),
      clone: function () {
        return this
      },
    } as Response
  }

  let mockFetch: ReturnType<typeof vi.fn>

  beforeEach(() => {
    // Setup fetch mock
    mockFetch = vi.fn()
    vi.stubGlobal('fetch', mockFetch)
  })

  afterEach(() => {
    // Clean up
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  describe('executeLangGraphWorkflow', () => {
    it('应该成功执行非流式工作流', async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce(createMockResponse(mockSuccessResponse))

      // Act
      const result = await executeLangGraphWorkflow(mockConfig)

      // Assert
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/langchain/workflow'),
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        })
      )
      expect(result).toBeDefined()
      expect(result.novel).toBeDefined()
      expect(result.storyboard).toBeDefined()
      expect(result.video).toBeDefined()
    })

    it('应该正确处理 API 错误响应', async () => {
      // Arrange
      const errorResponse = {
        success: false,
        error: '生成失败',
        errorCode: 'ai_service_error',
      }
      mockFetch.mockResolvedValueOnce(createMockResponse(errorResponse, 502))

      // Act & Assert
      await expect(executeLangGraphWorkflow(mockConfig)).rejects.toThrow()
    })

    it('应该正确处理网络错误', async () => {
      // Arrange
      mockFetch.mockRejectedValueOnce(new Error('Network error'))

      // Act & Assert
      await expect(executeLangGraphWorkflow(mockConfig)).rejects.toThrow('Network error')
    })

    it('应该正确处理超时', async () => {
      // Arrange
      const abortError = new Error('AbortError')
      abortError.name = 'AbortError'
      mockFetch.mockRejectedValueOnce(abortError)

      // Act & Assert
      await expect(executeLangGraphWorkflow(mockConfig)).rejects.toThrow()
    })

    it('应该支持 onComplete 回调', async () => {
      // Arrange
      const onComplete = vi.fn()
      mockFetch.mockResolvedValueOnce(createMockResponse(mockSuccessResponse))

      // Act
      const result = await executeLangGraphWorkflow(mockConfig, { onComplete })

      // Assert
      expect(onComplete).toHaveBeenCalledWith(result)
    })

    it('应该验证必需的配置参数', async () => {
      // Arrange - 缺少必需参数
      const invalidConfig = { userId: '', title: '', genre: '', theme: '' } as LangGraphWorkflowConfig

      // Act & Assert
      await expect(executeLangGraphWorkflow(invalidConfig)).rejects.toThrow()
    })

    it('应该正确传递配置参数', async () => {
      // Arrange
      const customConfig: LangGraphWorkflowConfig = {
        userId: 'custom-user',
        title: '自定义标题',
        genre: '科幻',
        theme: '太空探索',
        chapterCount: 5,
        visualStyle: '赛博朋克',
        aspectRatio: '9:16',
        useVeo: false,
        voice: 'en-US-JennyNeural',
        rate: 1.5,
      }
      mockFetch.mockResolvedValueOnce(createMockResponse(mockSuccessResponse))

      // Act
      await executeLangGraphWorkflow(customConfig)

      // Assert
      const callArgs = mockFetch.mock.calls[0]
      expect(callArgs[0]).toContain('/api/langchain/workflow')
      const body = JSON.parse(callArgs[1]?.body as string)
      expect(body.userId).toBe('custom-user')
      expect(body.title).toBe('自定义标题')
      expect(body.genre).toBe('科幻')
      expect(body.theme).toBe('太空探索')
      expect(body.chapterCount).toBe(5)
      expect(body.visualStyle).toBe('赛博朋克')
      expect(body.aspectRatio).toBe('9:16')
      expect(body.useVeo).toBe(false)
      expect(body.voice).toBe('en-US-JennyNeural')
      expect(body.rate).toBe(1.5)
    })

    it('应该设置正确的请求头', async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce(createMockResponse(mockSuccessResponse))

      // Act
      await executeLangGraphWorkflow(mockConfig)

      // Assert
      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        })
      )
    })

    it('应该处理空响应', async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce(createMockResponse('', 200))

      // Act & Assert
      await expect(executeLangGraphWorkflow(mockConfig)).rejects.toThrow()
    })

    it('应该处理无效 JSON 响应', async () => {
      // Arrange
      const response = createMockResponse('invalid json', 200)
      mockFetch.mockResolvedValueOnce(response)

      // Act & Assert
      await expect(executeLangGraphWorkflow(mockConfig)).rejects.toThrow()
    })
  })

  describe('streamLangGraphWorkflow', () => {
    it('应该成功执行 SSE 流式工作流', async () => {
      // Arrange - 模拟 SSE 流式响应
      const sseChunks = [
        'data: {"progress":{"currentStep":"novel","stepProgress":50,"overallProgress":20,"message":"正在生成大纲..."}}\n\n',
        'data: {"novel":{"outline":{"title":"修仙传说"}},"progress":{"currentStep":"chapters","stepProgress":10,"overallProgress":25,"message":"正在生成第1章..."}}\n\n',
        // 添加完整的 VideoState 数据以满足要求
        'data: {"config":{"userId":"user-123","novel":{"title":"修仙传说","genre":"玄幻","theme":"凡人修仙","chapterCount":3}},"novel":null,"storyboard":null,"video":null,"messages":[],"progress":{"currentStep":"completed","stepProgress":100,"overallProgress":100,"message":"完成"},"error":null}\n\n',
        'data: {"done":true}\n\n',
      ]

      // 创建一个可读的 ReadableStream
      const stream = new ReadableStream({
        start(controller) {
          sseChunks.forEach((chunk) => {
            controller.enqueue(new TextEncoder().encode(chunk))
          })
          controller.close()
        },
      })

      const streamResponse = createMockResponse(null, 200, {
        'Content-Type': 'text/event-stream',
      })
      Object.defineProperty(streamResponse, 'body', {
        value: stream,
        writable: false,
      })

      mockFetch.mockResolvedValueOnce(streamResponse)

      const callbacks: LangGraphCallbacks = {
        onProgress: vi.fn(),
        onResult: vi.fn(),
        onComplete: vi.fn(),
      }

      // Act
      const result = await streamLangGraphWorkflow(mockConfig, callbacks)

      // Assert
      expect(result).toBeDefined()
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/langchain/workflow'),
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            Accept: 'text/event-stream',
          }),
        })
      )
    })

    it('应该调用 onProgress 回调', async () => {
      // Arrange
      const onProgress = vi.fn()
      const sseChunks = [
        'data: {"progress":{"currentStep":"novel","stepProgress":50,"overallProgress":20,"message":"正在生成大纲..."}}\n\n',
        'data: {"progress":{"currentStep":"chapters","stepProgress":30,"overallProgress":40,"message":"正在生成章节..."}}\n\n',
        // 添加完整的 VideoState 数据以满足要求
        'data: {"config":{"userId":"user-123","novel":{"title":"修仙传说","genre":"玄幻","theme":"凡人修仙","chapterCount":3}},"novel":null,"storyboard":null,"video":null,"messages":[],"progress":{"currentStep":"completed","stepProgress":100,"overallProgress":100,"message":"完成"},"error":null}\n\n',
        'data: {"done":true}\n\n',
      ]

      const stream = new ReadableStream({
        start(controller) {
          sseChunks.forEach((chunk) => {
            controller.enqueue(new TextEncoder().encode(chunk))
          })
          controller.close()
        },
      })

      const streamResponse = createMockResponse(null, 200, {
        'Content-Type': 'text/event-stream',
      })
      Object.defineProperty(streamResponse, 'body', {
        value: stream,
        writable: false,
      })

      mockFetch.mockResolvedValueOnce(streamResponse)

      // Act
      await streamLangGraphWorkflow(mockConfig, { onProgress })

      // Assert
      expect(onProgress).toHaveBeenCalledWith({
        currentStep: 'novel',
        stepProgress: 50,
        overallProgress: 20,
        message: '正在生成大纲...',
      })
      expect(onProgress).toHaveBeenCalledWith({
        currentStep: 'chapters',
        stepProgress: 30,
        overallProgress: 40,
        message: '正在生成章节...',
      })
    })

    it('应该调用 onComplete 回调', async () => {
      // Arrange
      const onComplete = vi.fn()
      const sseChunks = [
        // 添加完整的 VideoState 数据
        'data: {"config":{"userId":"user-123","novel":{"title":"修仙传说","genre":"玄幻","theme":"凡人修仙","chapterCount":3}},"novel":null,"storyboard":null,"video":null,"messages":[],"progress":{"currentStep":"completed","stepProgress":100,"overallProgress":100,"message":"完成"},"error":null}\n\n',
        'data: {"done":true}\n\n',
      ]

      const stream = new ReadableStream({
        start(controller) {
          sseChunks.forEach((chunk) => {
            controller.enqueue(new TextEncoder().encode(chunk))
          })
          controller.close()
        },
      })

      const streamResponse = createMockResponse(null, 200, {
        'Content-Type': 'text/event-stream',
      })
      Object.defineProperty(streamResponse, 'body', {
        value: stream,
        writable: false,
      })

      mockFetch.mockResolvedValueOnce(streamResponse)

      // Act
      const result = await streamLangGraphWorkflow(mockConfig, { onComplete })

      // Assert
      expect(onComplete).toHaveBeenCalledWith(result)
    })

    it('应该调用 onError 回调处理错误', async () => {
      // Arrange
      const onError = vi.fn()
      const sseChunks = [
        'data: {"error":{"type":"ai_service_error","message":"生成失败","step":"novel","retryable":true}}\n\n',
        'data: {"done":true}\n\n',
      ]

      const stream = new ReadableStream({
        start(controller) {
          sseChunks.forEach((chunk) => {
            controller.enqueue(new TextEncoder().encode(chunk))
          })
          controller.close()
        },
      })

      const streamResponse = createMockResponse(null, 200, {
        'Content-Type': 'text/event-stream',
      })
      Object.defineProperty(streamResponse, 'body', {
        value: stream,
        writable: false,
      })

      mockFetch.mockResolvedValueOnce(streamResponse)

      // Act & Assert
      await expect(streamLangGraphWorkflow(mockConfig, { onError })).rejects.toThrow()
      expect(onError).toHaveBeenCalled()
    })

    it('应该处理 SSE 连接中断', async () => {
      // Arrange
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('data: {"progress":{"currentStep":"novel"}}\n\n'))
          controller.error(new Error('Connection lost'))
        },
      })

      const streamResponse = createMockResponse(null, 200, {
        'Content-Type': 'text/event-stream',
      })
      Object.defineProperty(streamResponse, 'body', {
        value: stream,
        writable: false,
      })

      mockFetch.mockResolvedValueOnce(streamResponse)

      const onError = vi.fn()

      // Act & Assert
      await expect(streamLangGraphWorkflow(mockConfig, { onError })).rejects.toThrow()
    })

    it('应该处理空 SSE 流', async () => {
      // Arrange
      const stream = new ReadableStream({
        start(controller) {
          controller.close()
        },
      })

      const streamResponse = createMockResponse(null, 200, {
        'Content-Type': 'text/event-stream',
      })
      Object.defineProperty(streamResponse, 'body', {
        value: stream,
        writable: false,
      })

      mockFetch.mockResolvedValueOnce(streamResponse)

      // Act & Assert
      await expect(streamLangGraphWorkflow(mockConfig, {})).rejects.toThrow()
    })

    it('应该设置正确的流式请求头', async () => {
      // Arrange
      const stream = new ReadableStream({
        start(controller) {
          // 添加完整的 VideoState 数据
          controller.enqueue(
            new TextEncoder().encode(
              'data: {"config":{"userId":"user-123","novel":{"title":"修仙传说","genre":"玄幻","theme":"凡人修仙","chapterCount":3}},"novel":null,"storyboard":null,"video":null,"messages":[],"progress":{"currentStep":"completed","stepProgress":100,"overallProgress":100,"message":"完成"},"error":null}\n\n'
            )
          )
          controller.enqueue(new TextEncoder().encode('data: {"done":true}\n\n'))
          controller.close()
        },
      })

      const streamResponse = createMockResponse(null, 200, {
        'Content-Type': 'text/event-stream',
      })
      Object.defineProperty(streamResponse, 'body', {
        value: stream,
        writable: false,
      })

      mockFetch.mockResolvedValueOnce(streamResponse)

      // Act
      await streamLangGraphWorkflow(mockConfig, {})

      // Assert
      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            Accept: 'text/event-stream',
          }),
        })
      )
    })
  })

  describe('cancelLangGraphExecution', () => {
    it('应该成功取消执行', async () => {
      // Arrange
      const executionId = 'exec-123'
      mockFetch.mockResolvedValueOnce(createMockResponse({ success: true, message: '取消成功' }))

      // Act
      await cancelLangGraphExecution(executionId)

      // Assert
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining(`/api/langchain/workflow/${executionId}/cancel`),
        expect.objectContaining({
          method: 'POST',
        })
      )
    })

    it('应该处理取消失败', async () => {
      // Arrange
      const executionId = 'exec-123'
      mockFetch.mockResolvedValueOnce(createMockResponse({ success: false, error: '取消失败' }, 400))

      // Act & Assert
      await expect(cancelLangGraphExecution(executionId)).rejects.toThrow()
    })

    it('应该处理网络错误', async () => {
      // Arrange
      const executionId = 'exec-123'
      mockFetch.mockRejectedValueOnce(new Error('Network error'))

      // Act & Assert
      await expect(cancelLangGraphExecution(executionId)).rejects.toThrow('Network error')
    })

    it('应该验证执行 ID', async () => {
      // Arrange - 空执行 ID
      const invalidId = ''

      // Act & Assert
      await expect(cancelLangGraphExecution(invalidId)).rejects.toThrow()
    })
  })

  describe('getLangGraphStatus', () => {
    it('应该成功获取状态', async () => {
      // Arrange
      const executionId = 'exec-123'
      const mockStatus: ExecutionStatus = {
        executionId: 'exec-123',
        status: 'running',
        currentStep: 'novel',
        progress: 45,
        startedAt: '2025-01-15T10:00:00Z',
        estimatedCompletion: '2025-01-15T10:05:00Z',
      }
      mockFetch.mockResolvedValueOnce(createMockResponse({ success: true, data: mockStatus }))

      // Act
      const status = await getLangGraphStatus(executionId)

      // Assert
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining(`/api/langchain/workflow/${executionId}/status`),
        expect.objectContaining({
          method: 'GET',
        })
      )
      expect(status).toEqual(mockStatus)
    })

    it('应该处理不存在的执行', async () => {
      // Arrange
      const executionId = 'non-existent'
      mockFetch.mockResolvedValueOnce(createMockResponse({ success: false, error: '执行不存在' }, 404))

      // Act & Assert
      await expect(getLangGraphStatus(executionId)).rejects.toThrow()
    })

    it('应该处理网络错误', async () => {
      // Arrange
      const executionId = 'exec-123'
      mockFetch.mockRejectedValueOnce(new Error('Network error'))

      // Act & Assert
      await expect(getLangGraphStatus(executionId)).rejects.toThrow('Network error')
    })

    it('应该验证执行 ID', async () => {
      // Arrange - 空执行 ID
      const invalidId = ''

      // Act & Assert
      await expect(getLangGraphStatus(invalidId)).rejects.toThrow()
    })

    it('应该解析各种状态值', async () => {
      // Arrange & Act - 测试不同状态
      const statuses: ExecutionStatus['status'][] = ['pending', 'running', 'completed', 'failed', 'cancelled']

      for (const status of statuses) {
        const executionId = 'exec-123'
        mockFetch.mockResolvedValueOnce(
          createMockResponse({
            success: true,
            data: { executionId, status, currentStep: 'test', progress: 0 },
          })
        )

        const result = await getLangGraphStatus(executionId)
        expect(result.status).toBe(status)
        mockFetch.mockClear()
      }
    })
  })

  describe('类型安全', () => {
    it('应该正确解析 VideoState 类型', async () => {
      // Arrange
      const fullState: VideoState = {
        config: {
          userId: 'user-123',
          novel: {
            title: '测试',
            genre: '测试',
            theme: '测试',
            chapterCount: 1,
          },
        },
        novel: {
          outline: {
            title: '测试',
            genre: '测试',
            theme: '测试',
            summary: '测试',
            keyEvents: [],
            chapters: [],
          },
          characters: [],
          chapters: [],
        },
        storyboard: {
          scenes: [],
          shots: [],
          script: '测试',
        },
        video: {
          audioTracks: [],
          chapterVideos: [],
          duration: 120,
        },
        messages: [],
        progress: {
          currentStep: 'completed',
          stepProgress: 100,
          overallProgress: 100,
          message: '完成',
        },
        error: null,
      }
      mockFetch.mockResolvedValueOnce(createMockResponse({ success: true, data: fullState }))

      // Act
      const result = await executeLangGraphWorkflow(mockConfig)

      // Assert - 类型检查会在编译时进行
      expect(result.config).toBeDefined()
      expect(result.novel).toBeDefined()
      expect(result.storyboard).toBeDefined()
      expect(result.video).toBeDefined()
    })

    it('应该处理部分 VideoState 数据', async () => {
      // Arrange
      const partialState = {
        config: {
          userId: 'user-123',
          novel: {
            title: '测试',
            genre: '测试',
            theme: '测试',
            chapterCount: 1,
          },
        },
        novel: null,
        storyboard: null,
        video: null,
        messages: [],
        progress: {
          currentStep: 'idle',
          stepProgress: 0,
          overallProgress: 0,
          message: '初始化',
        },
        error: null,
      } as VideoState
      mockFetch.mockResolvedValueOnce(createMockResponse({ success: true, data: partialState }))

      // Act
      const result = await executeLangGraphWorkflow(mockConfig)

      // Assert
      expect(result.novel).toBeNull()
      expect(result.storyboard).toBeNull()
      expect(result.video).toBeNull()
    })
  })

  describe('边界情况', () => {
    it('应该处理超长配置参数', async () => {
      // Arrange
      const longConfig: LangGraphWorkflowConfig = {
        ...mockConfig,
        title: 'A'.repeat(1000),
        theme: 'B'.repeat(5000),
      }
      mockFetch.mockResolvedValueOnce(createMockResponse(mockSuccessResponse))

      // Act
      const result = await executeLangGraphWorkflow(longConfig)

      // Assert
      expect(result).toBeDefined()
    })

    it('应该处理特殊字符', async () => {
      // Arrange
      const specialConfig: LangGraphWorkflowConfig = {
        ...mockConfig,
        title: '测试标题\n\t\r',
        theme: '包含"引号"和\'单引号\'',
      }
      mockFetch.mockResolvedValueOnce(createMockResponse(mockSuccessResponse))

      // Act
      const result = await executeLangGraphWorkflow(specialConfig)

      // Assert
      expect(result).toBeDefined()
    })

    it('应该处理 Unicode 字符', async () => {
      // Arrange
      const unicodeConfig: LangGraphWorkflowConfig = {
        ...mockConfig,
        title: '🎬 电影标题 🎥',
        theme: '包含 emoji 和 unicode',
      }
      mockFetch.mockResolvedValueOnce(createMockResponse(mockSuccessResponse))

      // Act
      const result = await executeLangGraphWorkflow(unicodeConfig)

      // Assert
      expect(result).toBeDefined()
    })

    it('应该处理零章节数', async () => {
      // Arrange
      const zeroChapterConfig: LangGraphWorkflowConfig = {
        ...mockConfig,
        chapterCount: 0,
      }
      mockFetch.mockResolvedValueOnce(createMockResponse(mockSuccessResponse))

      // Act
      const result = await executeLangGraphWorkflow(zeroChapterConfig)

      // Assert
      expect(result).toBeDefined()
    })

    it('应该处理非常大的章节数', async () => {
      // Arrange
      const largeChapterConfig: LangGraphWorkflowConfig = {
        ...mockConfig,
        chapterCount: 1000,
      }
      mockFetch.mockResolvedValueOnce(createMockResponse(mockSuccessResponse))

      // Act
      const result = await executeLangGraphWorkflow(largeChapterConfig)

      // Assert
      expect(result).toBeDefined()
    })
  })
})
