/**
 * Gemini 速率限制器（纯函数式 + 不可变状态）
 *
 * 设计原则：
 * - 纯函数：所有函数返回新状态，不修改输入状态
 * - 不可变状态：使用 Record 而非 Map
 * - 无副作用：状态转换需要显式传递
 */

import type { GeminiModel } from '@/lib/ai/gemini/client'

/**
 * 模型配置
 */
const MODEL_CONFIG: Record<string, {
  rpm: number
  tpm: number
  priority: number
}> = {
  'gemini-2.0-flash-lite': { rpm: 4000, tpm: 4000000, priority: 1 },
  'gemini-2.5-flash-lite': { rpm: 4000, tpm: 4000000, priority: 1 },
  'gemini-2.0-flash': { rpm: 2000, tpm: 4000000, priority: 2 },
  'gemini-2.5-flash': { rpm: 1000, tpm: 1000000, priority: 3 },
  'gemini-2.0-flash-exp': { rpm: 14, tpm: 250000, priority: 4 },
  'gemini-2.5-pro': { rpm: 150, tpm: 2000000, priority: 5 },
  'gemini-2.5-flash-image': { rpm: 15, tpm: 1000000, priority: 2 },
  'gemini-3-pro-image-preview': { rpm: 10, tpm: 500000, priority: 5 },
}

// ============ 类型定义 ============

/**
 * 速率限制器状态（不可变）
 */
export interface RateLimiterState {
  requests: Record<string, number[]>
}

/**
 * 速率检查结果
 */
export interface RateCheckResult {
  canRequest: boolean
  reason?: 'rate_limit' | 'model_not_found'
  resetTime?: number // 可以再次请求的时间戳
}

// ============ 纯函数 ============

/**
 * 创建初始速率限制器状态
 */
export function createRateLimiter(): RateLimiterState {
  return { requests: {} }
}

/**
 * 清理过期的请求记录
 */
export function cleanup(state: RateLimiterState): RateLimiterState {
  const oneMinuteAgo = Date.now() - 60000
  const cleaned: Record<string, number[]> = {}

  for (const [model, timestamps] of Object.entries(state.requests)) {
    const validTimestamps = timestamps.filter(t => t > oneMinuteAgo)
    if (validTimestamps.length > 0) {
      cleaned[model] = validTimestamps
    }
  }

  return { ...state, requests: cleaned }
}

/**
 * 检查是否可以请求
 */
export function checkRateLimit(
  state: RateLimiterState,
  model: string
): RateCheckResult {
  const config = MODEL_CONFIG[model]
  if (!config) {
    return { canRequest: false, reason: 'model_not_found' }
  }

  const cleanedState = cleanup(state)
  const timestamps = cleanedState.requests[model] || []

  if (timestamps.length >= config.rpm) {
    return {
      canRequest: false,
      reason: 'rate_limit',
      resetTime: timestamps[0] + 60000,
    }
  }

  return { canRequest: true }
}

/**
 * 记录请求（返回新状态）
 */
export function recordRequest(
  state: RateLimiterState,
  model: string
): RateLimiterState {
  const now = Date.now()
  const timestamps = state.requests[model] || []

  return {
    ...state,
    requests: {
      ...state.requests,
      [model]: [...timestamps, now],
    },
  }
}

/**
 * 获取模型可用性信息
 */
export function getModelAvailability(
  state: RateLimiterState,
  model: string
): {
  available: boolean
  remainingRequests: number
  totalRequests: number
  resetInSeconds: number
} {
  const config = MODEL_CONFIG[model]
  if (!config) {
    return {
      available: false,
      remainingRequests: 0,
      totalRequests: 0,
      resetInSeconds: 0,
    }
  }

  const cleanedState = cleanup(state)
  const timestamps = cleanedState.requests[model] || []

  const remainingRequests = Math.max(0, config.rpm - timestamps.length)
  const resetInSeconds = timestamps.length > 0
    ? Math.ceil((timestamps[0] + 60000 - Date.now()) / 1000)
    : 0

  return {
    available: remainingRequests > 0,
    remainingRequests,
    totalRequests: config.rpm,
    resetInSeconds,
  }
}

/**
 * 带自动记录的请求函数（函数组合）
 */
export async function withRateLimit<T>(
  state: RateLimiterState,
  model: string,
  fn: () => Promise<T>
): Promise<{ result: T; newState: RateLimiterState }> {
  const checkResult = checkRateLimit(state, model)

  if (!checkResult.canRequest) {
    throw new Error(
      `Rate limit exceeded for model ${model}. ` +
      `Reset in ${checkResult.resetTime ? Math.ceil((checkResult.resetTime - Date.now()) / 1000) : 'unknown'}s.`
    )
  }

  const result = await fn()
  const newState = recordRequest(state, model)

  return { result, newState }
}

// ============ 默认状态 ============

export const defaultRateLimiter: RateLimiterState = createRateLimiter()
