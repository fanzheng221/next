import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useWorkflowPolling } from '@/hooks/use-workflow-polling'

type MockEventSourceInstance = {
  url: string
  onmessage: ((event: MessageEvent) => void) | null
  onerror: (() => void) | null
  close: ReturnType<typeof vi.fn>
}

const eventSources: MockEventSourceInstance[] = []
let fetchMock: ReturnType<typeof vi.fn>

class MockEventSource {
  onmessage: ((event: MessageEvent) => void) | null = null
  onerror: (() => void) | null = null
  close = vi.fn()
  url: string

  constructor(url: string) {
    this.url = url
    eventSources.push(this as unknown as MockEventSourceInstance)
  }
}

function createExecutionUpdate({
  status = 'running',
  overallProgress = 10,
  stepProgress = 20,
  updatedAt = '2026-02-12T12:00:00.000Z',
}: {
  status?: string
  overallProgress?: number
  stepProgress?: number
  updatedAt?: string
}) {
  return {
    executionId: 'exec-1',
    status,
    progress: {
      currentStep: 'novel',
      currentStepIndex: 1,
      totalSteps: 7,
      stepProgress,
      overallProgress,
      message: 'running',
    },
    result: { novel: {} },
    updatedAt,
  }
}

describe('useWorkflowPolling', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('EventSource', MockEventSource)
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    eventSources.length = 0
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it('prefers SSE updates for realtime progress', async () => {
    const onProgress = vi.fn()
    const onStatusChange = vi.fn()
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: createExecutionUpdate({}) }),
    } as any)

    renderHook(() =>
      useWorkflowPolling({
        executionId: 'exec-1',
        enabled: true,
        interval: 1000,
        onProgress,
        onStatusChange,
      })
    )

    expect(eventSources).toHaveLength(1)

    const ssePayload = {
      success: true,
      data: createExecutionUpdate({
        overallProgress: 65,
        stepProgress: 42,
        updatedAt: '2026-02-12T12:00:05.000Z',
      }),
    }

    await act(async () => {
      eventSources[0].onmessage?.({
        data: JSON.stringify(ssePayload),
      } as MessageEvent)
    })

    expect(onStatusChange).toHaveBeenCalledWith('running')
    expect(onProgress).toHaveBeenCalledWith(
      expect.objectContaining({ overallProgress: 65, stepProgress: 42 })
    )
  })

  it('keeps polling as fallback when SSE errors', async () => {
    const onProgress = vi.fn()
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: createExecutionUpdate({
          overallProgress: 33,
          updatedAt: '2026-02-12T12:00:02.000Z',
        }),
      }),
    } as any)

    renderHook(() =>
      useWorkflowPolling({
        executionId: 'exec-1',
        enabled: true,
        interval: 1000,
        onProgress,
      })
    )

    expect(eventSources).toHaveLength(1)
    eventSources[0].onerror?.()

    await act(async () => {
      vi.advanceTimersByTime(1800)
    })

    expect(fetchMock).toHaveBeenCalled()
    expect(onProgress).toHaveBeenCalledWith(
      expect.objectContaining({ overallProgress: 33 })
    )
  })

  it('deduplicates stale polling updates to avoid progress regression', async () => {
    const onProgress = vi.fn()
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: createExecutionUpdate({
          overallProgress: 20,
          stepProgress: 10,
          updatedAt: '2026-02-12T12:00:01.000Z',
        }),
      }),
    } as any)

    renderHook(() =>
      useWorkflowPolling({
        executionId: 'exec-1',
        enabled: true,
        interval: 1000,
        onProgress,
      })
    )

    await act(async () => {
      eventSources[0].onmessage?.({
        data: JSON.stringify({
          success: true,
          data: createExecutionUpdate({
            overallProgress: 80,
            stepProgress: 70,
            updatedAt: '2026-02-12T12:00:03.000Z',
          }),
        }),
      } as MessageEvent)
    })

    await act(async () => {
      vi.advanceTimersByTime(1800)
    })

    const latestProgressCall = onProgress.mock.calls[onProgress.mock.calls.length - 1][0]
    expect(latestProgressCall.overallProgress).toBe(80)
    expect(latestProgressCall.stepProgress).toBe(70)
  })
})
