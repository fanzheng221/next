import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

vi.mock('@/lib/db/prisma', () => ({
  prisma: {
    workflowExecution: {
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    storyboard: {
      findFirst: vi.fn(),
    },
  },
}))

vi.mock('@/lib/auth/session', () => ({
  getCurrentUserId: vi.fn(),
}))

vi.mock('@/lib/ai/langgraph', async () => {
  const actual = await vi.importActual<any>('@/lib/ai/langgraph')
  return {
    ...actual,
    streamVideoWorkflow: vi.fn(),
    streamResumeVideoWorkflow: vi.fn(),
  }
})

import { prisma } from '@/lib/db/prisma'
import { getCurrentUserId } from '@/lib/auth/session'
import { streamVideoWorkflow, streamResumeVideoWorkflow } from '@/lib/ai/langgraph'
import { POST as startWorkflow } from '@/app/api/workflows/[id]/start/route'
import { POST as resumeWorkflow } from '@/app/api/workflows/[id]/resume/route'

function createRequest() {
  return new NextRequest('http://localhost:3000/api/workflows/test', { method: 'POST' })
}

async function* createStateStream(states: any[]) {
  for (const state of states) {
    yield state
  }
}

async function flushAsyncWork() {
  await new Promise((resolve) => setTimeout(resolve, 0))
  await new Promise((resolve) => setTimeout(resolve, 0))
}

describe('workflow streaming routes', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('start route streams intermediate states and persists normalized progress', async () => {
    vi.mocked(getCurrentUserId).mockResolvedValue('user-1')
    process.env.ZHIPUAI_API_KEY = 'test-key'

    vi.mocked(prisma.workflowExecution.findFirst).mockResolvedValue({
      id: 'exec-1',
      userId: 'user-1',
      status: 'idle',
      config: {
        novel: { title: '标题', genre: '玄幻', theme: '主题', chapterCount: 2 },
      },
    } as any)

    vi.mocked(prisma.workflowExecution.update).mockResolvedValue({} as any)
    vi.mocked(streamVideoWorkflow).mockReturnValue(
      createStateStream([
        {
          progress: {
            currentStep: 'novel',
            stepProgress: 30,
            overallProgress: 12,
            message: 'novel running',
          },
          novel: { outline: { title: '标题' } },
        },
        {
          progress: {
            currentStep: 'paused',
            stepProgress: 100,
            overallProgress: 90,
            message: 'paused',
          },
          storyboard: { scenes: [] },
        },
      ]) as any
    )

    const response = await startWorkflow(createRequest(), { params: Promise.resolve({ id: 'exec-1' }) })
    const json = await response.json()

    expect(json.success).toBe(true)
    expect(streamVideoWorkflow).toHaveBeenCalledWith(expect.objectContaining({ threadId: 'exec-1' }))

    await flushAsyncWork()

    expect(prisma.workflowExecution.update).toHaveBeenCalled()
    expect(prisma.workflowExecution.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'exec-1' },
        data: expect.objectContaining({
          progress: expect.objectContaining({
            currentStep: expect.any(String),
            currentStepIndex: expect.any(Number),
            totalSteps: 7,
            stepProgress: expect.any(Number),
            overallProgress: expect.any(Number),
          }),
        }),
      })
    )
  })

  it('resume route streams updates with threadId = executionId and persists progress', async () => {
    vi.mocked(getCurrentUserId).mockResolvedValue('user-1')

    vi.mocked(prisma.workflowExecution.findFirst).mockResolvedValue({
      id: 'exec-2',
      userId: 'user-1',
      status: 'paused',
      config: {
        existingData: {
          novelId: 'novel-1',
        },
      },
      result: {},
    } as any)

    vi.mocked(prisma.storyboard.findFirst).mockResolvedValue({
      scenes: [],
      shots: [],
    } as any)

    vi.mocked(prisma.workflowExecution.update).mockResolvedValue({} as any)
    vi.mocked(streamResumeVideoWorkflow).mockReturnValue(
      createStateStream([
        {
          progress: {
            currentStep: 'video',
            stepProgress: 40,
            overallProgress: 96,
            message: 'video running',
          },
          video: { url: '/video.mp4' },
        },
      ]) as any
    )

    const response = await resumeWorkflow(createRequest(), { params: Promise.resolve({ id: 'exec-2' }) })
    const json = await response.json()

    expect(json.success).toBe(true)
    expect(streamResumeVideoWorkflow).toHaveBeenCalledWith('exec-2', expect.anything())

    await flushAsyncWork()

    expect(prisma.workflowExecution.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'exec-2' },
        data: expect.objectContaining({
          progress: expect.objectContaining({
            currentStep: expect.any(String),
            currentStepIndex: expect.any(Number),
            totalSteps: 7,
          }),
        }),
      })
    )
  })
})
