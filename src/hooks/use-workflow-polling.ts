/**
 * 工作流状态轮询 Hook
 * 双通道实时更新（SSE + 轮询兜底）
 */

import { useEffect, useRef, useCallback } from 'react'
import { WorkflowProgress, WorkflowStatus, WorkflowResult } from '@/modules/workflow/types'

interface UseWorkflowPollingProps {
  executionId: string
  enabled?: boolean
  interval?: number
  onProgress?: (progress: WorkflowProgress) => void
  onStatusChange?: (status: WorkflowStatus) => void
  onComplete?: (result: WorkflowResult) => void
  onError?: (error: string) => void
  onResult?: (result: Partial<WorkflowResult>) => void
}

export function useWorkflowPolling({
  executionId,
  enabled = true,
  interval = 2000,
  onProgress,
  onStatusChange,
  onComplete,
  onError,
  onResult,
}: UseWorkflowPollingProps) {
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const eventSourceRef = useRef<EventSource | null>(null)
  const lastStatusRef = useRef<WorkflowStatus | null>(null)
  const lastUpdatedAtRef = useRef<number>(0)

  // 使用 ref 来存储回调函数，避免依赖变化
  const callbacksRef = useRef({
    onProgress,
    onStatusChange,
    onComplete,
    onError,
    onResult,
  })

  // 更新 ref
  useEffect(() => {
    callbacksRef.current = {
      onProgress,
      onStatusChange,
      onComplete,
      onError,
      onResult,
    }
  }, [onProgress, onStatusChange, onComplete, onError, onResult])

  const handleExecutionUpdate = useCallback((execution: any): boolean => {
    const status = execution.status as WorkflowStatus
    const updatedAt = execution.updatedAt ? new Date(execution.updatedAt).getTime() : undefined

    // 去重：SSE 与轮询双通道都可能收到同一条更新
    if (updatedAt !== undefined && Number.isFinite(updatedAt)) {
      if (updatedAt <= lastUpdatedAtRef.current) {
        return !['completed', 'failed', 'cancelled', 'paused'].includes(status)
      }
      lastUpdatedAtRef.current = updatedAt
    }

    if (status !== lastStatusRef.current) {
      lastStatusRef.current = status
      callbacksRef.current.onStatusChange?.(status)
    }

    if (execution.progress) {
      callbacksRef.current.onProgress?.(execution.progress)
    }

    if (execution.result) {
      callbacksRef.current.onResult?.(execution.result)
    }

    if (status === 'completed' && execution.result) {
      callbacksRef.current.onComplete?.(execution.result)
    }

    if (status === 'failed') {
      callbacksRef.current.onError?.(execution.error || 'Workflow failed')
    }

    return !['completed', 'failed', 'cancelled', 'paused'].includes(status)
  }, [])

  const fetchStatus = useCallback(async () => {
    if (!executionId) return true

    try {
      const response = await fetch(`/api/workflows/${executionId}`)
      if (!response.ok) {
        throw new Error('Failed to fetch workflow status')
      }

      const data = await response.json()
      if (!data.success) {
        throw new Error(data.error || 'Unknown error')
      }

      return handleExecutionUpdate(data.data)
    } catch (error) {
      console.error('Polling error:', error)
      return true // Retry even on error
    }
  }, [executionId, handleExecutionUpdate])

  useEffect(() => {
    lastUpdatedAtRef.current = 0
    lastStatusRef.current = null
  }, [executionId])

  useEffect(() => {
    if (!enabled || !executionId) {
      if (eventSourceRef.current) {
        eventSourceRef.current.close()
        eventSourceRef.current = null
      }
      return
    }

    const source = new EventSource(`/api/workflows/${executionId}/events`)
    eventSourceRef.current = source

    source.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data)
        if (parsed?.type === 'heartbeat') {
          return
        }

        const execution = parsed?.data ?? parsed
        const shouldContinue = handleExecutionUpdate(execution)
        if (!shouldContinue && eventSourceRef.current) {
          eventSourceRef.current.close()
          eventSourceRef.current = null
        }
      } catch (error) {
        console.error('SSE parse error:', error)
      }
    }

    source.onerror = () => {
      // EventSource 会自动重连；这里仅记录日志，轮询继续兜底
      console.warn(`⚠️ [${executionId}] SSE 连接异常，继续使用轮询兜底`)
    }

    return () => {
      source.close()
      if (eventSourceRef.current === source) {
        eventSourceRef.current = null
      }
    }
  }, [executionId, enabled, handleExecutionUpdate])

  useEffect(() => {
    if (!enabled || !executionId) {
      // ✅ 修复：清理已存在的定时器，并在页面不可见时也清理
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
        console.log(`🛑 [${executionId}] 轮询已停止（disabled 或无 executionId）`)
      }
      if (eventSourceRef.current) {
        eventSourceRef.current.close()
        eventSourceRef.current = null
      }
      return
    }

    console.log(`🚀 [${executionId}] 开始轮询，间隔: ${interval}ms`)

    const poll = async () => {
      try {
        const shouldContinue = await fetchStatus()
        if (shouldContinue && enabled) {
          timerRef.current = setTimeout(poll, interval)
        } else {
          console.log(`⏸️ [${executionId}] 轮询暂停（shouldContinue: ${shouldContinue}, enabled: ${enabled}）`)
        }
      } catch (error) {
        console.error(`❌ [${executionId}] 轮询错误:`, error)
        // 出错后仍然继续轮询
        if (enabled) {
          timerRef.current = setTimeout(poll, interval)
        }
      }
    }

    // ✅ 修复：延迟第一次轮询，给 start API 一些时间启动
    // 这样可以避免轮询调用快于工作流启动
    const startDelay = setTimeout(() => {
      poll()
    }, 500) // 延迟 500ms

    // ✅ 清理函数：组件卸载、依赖变化或页面不可见时执行
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
      if (eventSourceRef.current) {
        eventSourceRef.current.close()
        eventSourceRef.current = null
      }
      if (startDelay) {
        clearTimeout(startDelay)
      }
      console.log(`🧹 [${executionId}] 轮询已清理（组件卸载或依赖变化）`)
    }
  }, [executionId, enabled, interval, fetchStatus])
}
