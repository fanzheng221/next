import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUserId } from '@/lib/auth/session'
import { prisma } from '@/lib/db/prisma'
import {
  normalizeWorkflowProgress,
  type WorkflowExecutionStatus,
} from '@/lib/ai/langgraph'

const POLL_INTERVAL_MS = 1000
const HEARTBEAT_INTERVAL_MS = 15000
const TERMINAL_STATUSES = new Set<WorkflowExecutionStatus>([
  'completed',
  'failed',
  'cancelled',
  'paused',
])

function formatExecutionEvent(execution: {
  id: string
  status: string
  progress: unknown
  result: unknown
  config: unknown
  error: string | null
  createdAt: Date
  updatedAt: Date
}) {
  const status = execution.status as WorkflowExecutionStatus
  return {
    success: true,
    data: {
      executionId: execution.id,
      status,
      progress: normalizeWorkflowProgress(execution.progress as any, status),
      result: execution.result,
      config: execution.config,
      error: execution.error,
      createdAt: execution.createdAt,
      updatedAt: execution.updatedAt,
    },
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized - Please login first' },
      { status: 401 }
    )
  }

  const { id: executionId } = await params

  const initialExecution = await prisma.workflowExecution.findFirst({
    where: { id: executionId, userId },
  })

  if (!initialExecution) {
    return NextResponse.json(
      { success: false, error: 'Workflow not found or access denied' },
      { status: 404 }
    )
  }

  const encoder = new TextEncoder()

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let isClosed = false
      let lastSentAt = 0
      let pollTimer: NodeJS.Timeout | null = null
      let heartbeatTimer: NodeJS.Timeout | null = null

      const send = (payload: unknown) => {
        if (isClosed) return
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`))
      }

      const cleanup = () => {
        if (isClosed) return
        isClosed = true
        if (pollTimer) clearInterval(pollTimer)
        if (heartbeatTimer) clearInterval(heartbeatTimer)
        controller.close()
      }

      const pushLatest = async (force = false) => {
        if (isClosed) return
        const execution = await prisma.workflowExecution.findFirst({
          where: { id: executionId, userId },
        })

        if (!execution) {
          send({ success: false, error: 'Workflow not found' })
          cleanup()
          return
        }

        const updatedAt = execution.updatedAt?.getTime?.() ?? Date.now()
        if (!force && updatedAt <= lastSentAt) {
          return
        }

        lastSentAt = updatedAt
        const payload = formatExecutionEvent(execution as any)
        send(payload)

        if (TERMINAL_STATUSES.has(execution.status as WorkflowExecutionStatus)) {
          cleanup()
        }
      }

      void pushLatest(true)

      pollTimer = setInterval(() => {
        void pushLatest(false)
      }, POLL_INTERVAL_MS)

      heartbeatTimer = setInterval(() => {
        send({
          type: 'heartbeat',
          executionId,
          ts: new Date().toISOString(),
        })
      }, HEARTBEAT_INTERVAL_MS)

      request.signal.addEventListener('abort', cleanup)
    },
  })

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
