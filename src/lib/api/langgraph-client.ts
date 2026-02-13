/**
 * LangGraph API 客户端
 *
 * 封装 LangGraph 工作流 API 调用，支持 SSE 流式和非流式模式
 *
 * ## 功能
 * - 非流式工作流执行
 * - SSE 流式工作流执行
 * - 取消执行
 * - 查询状态
 * - 完整的错误处理
 * - 类型安全的 API
 */

import type { VideoState } from '@/lib/ai/langgraph/state';

// 重新导出 VideoState 以供外部使用
export type { VideoState } from '@/lib/ai/langgraph/state';

// ============ 类型定义 ============

/**
 * LangGraph 工作流配置
 *
 * 前端传递给 API 的配置参数
 */
export interface LangGraphWorkflowConfig {
  /** 用户 ID */
  userId: string;
  /** 小说标题 */
  title: string;
  /** 小说类型/流派 */
  genre: string;
  /** 小说主题 */
  theme: string;
  /** 章节数量（可选） */
  chapterCount?: number;
  /** 视觉风格（可选） */
  visualStyle?: string;
  /** 宽高比（可选） */
  aspectRatio?: string;
  /** 是否使用 Veo（可选） */
  useVeo?: boolean;
  /** 语音（可选） */
  voice?: string;
  /** 语速（可选） */
  rate?: number;
}

/**
 * 进度信息
 */
export interface LangGraphProgressInfo {
  /** 当前步骤 */
  currentStep: string;
  /** 步骤进度 (0-100) */
  stepProgress: number;
  /** 总体进度 (0-100) */
  overallProgress: number;
  /** 进度消息 */
  message: string;
}

/**
 * 错误信息
 */
export interface LangGraphErrorInfo {
  /** 错误类型 */
  type: string;
  /** 错误消息 */
  message: string;
  /** 出错的步骤 */
  step: string;
  /** 是否可重试 */
  retryable: boolean;
  /** 重试延迟（秒） */
  retryAfter?: number;
}

/**
 * 回调函数
 */
export interface LangGraphCallbacks {
  /** 进度回调 */
  onProgress?: (progress: LangGraphProgressInfo) => void;
  /** 结果回调（部分结果） */
  onResult?: (result: Partial<VideoState>) => void;
  /** 完成回调 */
  onComplete?: (finalResult: VideoState) => void;
  /** 错误回调 */
  onError?: (error: LangGraphErrorInfo) => void;
}

/**
 * 执行状态
 */
export type ExecutionStatusStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';

/**
 * 执行状态信息
 */
export interface ExecutionStatus {
  /** 执行 ID */
  executionId: string;
  /** 状态 */
  status: ExecutionStatusStatus;
  /** 当前步骤 */
  currentStep?: string;
  /** 进度 (0-100) */
  progress?: number;
  /** 开始时间 */
  startedAt: string;
  /** 预计完成时间 */
  estimatedCompletion?: string;
  /** 错误信息（如果失败） */
  error?: LangGraphErrorInfo;
}

/**
 * API 响应格式
 */
interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  errorCode?: string;
  details?: Record<string, unknown>;
}

// ============ 常量 ============

/** API 基础路径 */
const API_BASE = '/api/langchain/workflow';

/** 默认超时时间（毫秒） */
const DEFAULT_TIMEOUT = 300000; // 5 分钟

/** 请求超时时间（毫秒） */
const REQUEST_TIMEOUT = 60000; // 1 分钟

/** SSE 数据前缀 */
const SSE_DATA_PREFIX = 'data: ';

// ============ 错误类 ============

/**
 * LangGraph API 错误
 */
export class LangGraphApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public errorCode?: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'LangGraphApiError';
  }
}

// ============ 工具函数 ============

/**
 * 类型守卫：检查对象是否为 LangGraphProgressInfo
 */
function isLangGraphProgressInfo(obj: unknown): obj is LangGraphProgressInfo {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'currentStep' in obj &&
    typeof obj.currentStep === 'string' &&
    'stepProgress' in obj &&
    typeof obj.stepProgress === 'number' &&
    'overallProgress' in obj &&
    typeof obj.overallProgress === 'number' &&
    'message' in obj &&
    typeof obj.message === 'string'
  );
}

/**
 * 类型守卫：检查对象是否为 LangGraphErrorInfo
 */
function isLangGraphErrorInfo(obj: unknown): obj is LangGraphErrorInfo {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'type' in obj &&
    typeof obj.type === 'string' &&
    'message' in obj &&
    typeof obj.message === 'string' &&
    'step' in obj &&
    typeof obj.step === 'string' &&
    'retryable' in obj &&
    typeof obj.retryable === 'boolean'
  );
}

/**
 * 类型守卫：检查对象是否包含 VideoState 数据
 */
function hasVideoStateData(obj: Record<string, unknown>): boolean {
  return 'novel' in obj || 'storyboard' in obj || 'video' in obj;
}

/**
 * 验证配置参数
 */
function validateConfig(config: LangGraphWorkflowConfig): void {
  if (!config.userId || config.userId.trim() === '') {
    throw new LangGraphApiError('userId 不能为空');
  }
  if (!config.title || config.title.trim() === '') {
    throw new LangGraphApiError('title 不能为空');
  }
  if (!config.genre || config.genre.trim() === '') {
    throw new LangGraphApiError('genre 不能为空');
  }
  if (!config.theme || config.theme.trim() === '') {
    throw new LangGraphApiError('theme 不能为空');
  }
}

/**
 * 创建带超时的 Fetch 请求
 */
async function fetchWithTimeout(
  input: RequestInfo | URL,
  init?: RequestInit & { timeout?: number }
): Promise<Response> {
  const { timeout = REQUEST_TIMEOUT, ...fetchInit } = init || {};

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(input, {
      ...fetchInit,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error && error.name === 'AbortError') {
      throw new LangGraphApiError('请求超时', 408, 'timeout');
    }
    throw error;
  }
}

/**
 * 处理 API 响应
 */
async function handleApiResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let errorMessage = `HTTP ${response.status}`;
    let errorCode: string | undefined;
    let details: Record<string, unknown> | undefined;

    try {
      const errorData = (await response.json()) as ApiResponse;
      errorMessage = errorData.error || errorMessage;
      errorCode = errorData.errorCode;
      details = errorData.details;
    } catch {
      // 忽略 JSON 解析错误
    }

    throw new LangGraphApiError(errorMessage, response.status, errorCode, details);
  }

  const text = await response.text();
  if (!text) {
    throw new LangGraphApiError('空响应');
  }

  try {
    const data = JSON.parse(text) as ApiResponse<T>;
    if (!data.success) {
      throw new LangGraphApiError(
        data.error || '请求失败',
        response.status,
        data.errorCode,
        data.details
      );
    }
    return data.data as T;
  } catch (error) {
    if (error instanceof LangGraphApiError) {
      throw error;
    }
    throw new LangGraphApiError(`JSON 解析失败: ${error}`);
  }
}

/**
 * 解析 SSE 行
 */
function parseSSELine(line: string): { data: unknown } | null {
  if (!line.startsWith('data: ')) {
    return null;
  }

  const data = line.slice(SSE_DATA_PREFIX.length); // 移除 'data: ' 前缀

  if (data === '[DONE]') {
    return { data: { done: true } };
  }

  try {
    return { data: JSON.parse(data) };
  } catch {
    // 忽略无效的 JSON
    return null;
  }
}

/**
 * 读取 SSE 流
 */
async function* readSSEStream(stream: ReadableStream<Uint8Array>): AsyncGenerator<unknown> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        // 处理缓冲区中剩余的数据
        if (buffer.trim()) {
          for (const line of buffer.split('\n')) {
            const parsed = parseSSELine(line);
            if (parsed) {
              yield parsed.data;
            }
          }
        }
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');

      // 保留最后一个不完整的行
      buffer = lines.pop() || '';

      for (const line of lines) {
        const parsed = parseSSELine(line);
        if (parsed) {
          yield parsed.data;
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

// ============ 主要 API 函数 ============

/**
 * 执行 LangGraph 工作流（非流式）
 *
 * @param config - 工作流配置
 * @param callbacks - 回调函数（可选）
 * @returns 完整的 VideoState
 */
export async function executeLangGraphWorkflow(
  config: LangGraphWorkflowConfig,
  callbacks?: LangGraphCallbacks
): Promise<VideoState> {
  // 验证配置
  validateConfig(config);

  // 构建请求体
  const requestBody = {
    userId: config.userId,
    title: config.title,
    genre: config.genre,
    theme: config.theme,
    chapterCount: config.chapterCount,
    visualStyle: config.visualStyle,
    aspectRatio: config.aspectRatio,
    useVeo: config.useVeo,
    voice: config.voice,
    rate: config.rate,
    stream: false, // 非流式模式
  };

  try {
    // 发送请求
    const response = await fetchWithTimeout(API_BASE, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    // 处理响应
    const result = await handleApiResponse<VideoState>(response);

    // 调用完成回调
    if (callbacks?.onComplete) {
      callbacks.onComplete(result);
    }

    return result;
  } catch (error) {
    // 处理错误
    if (error instanceof LangGraphApiError) {
      if (callbacks?.onError) {
        callbacks.onError({
          type: error.errorCode || 'api_error',
          message: error.message,
          step: 'unknown',
          retryable: error.statusCode !== 400,
        });
      }
      throw error;
    }

    // 处理网络错误
    const networkError =
      error instanceof Error
        ? error
        : new LangGraphApiError('未知网络错误');

    if (callbacks?.onError) {
      callbacks.onError({
        type: 'network_error',
        message: networkError.message,
        step: 'network',
        retryable: true,
      });
    }

    throw networkError;
  }
}

/**
 * 执行 LangGraph 工作流（SSE 流式）
 *
 * @param config - 工作流配置
 * @param callbacks - 回调函数
 * @returns 完整的 VideoState
 */
export async function streamLangGraphWorkflow(
  config: LangGraphWorkflowConfig,
  callbacks: LangGraphCallbacks
): Promise<VideoState> {
  // 验证配置
  validateConfig(config);

  // 构建请求体
  const requestBody = {
    userId: config.userId,
    title: config.title,
    genre: config.genre,
    theme: config.theme,
    chapterCount: config.chapterCount,
    visualStyle: config.visualStyle,
    aspectRatio: config.aspectRatio,
    useVeo: config.useVeo,
    voice: config.voice,
    rate: config.rate,
    stream: true, // 流式模式
  };

  let finalResult: VideoState | null = null;

  try {
    // 发送请求
    const response = await fetchWithTimeout(API_BASE, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.body) {
      throw new LangGraphApiError('响应中没有 body', 500, 'no_body');
    }

    // 读取 SSE 流
    for await (const data of readSSEStream(response.body)) {
      if (typeof data !== 'object' || data === null) {
        continue;
      }

      const eventData = data as Record<string, unknown>;

      // 检查是否完成
      if ('done' in eventData && eventData.done === true) {
        break;
      }

      // 处理错误
      if ('error' in eventData && eventData.error && isLangGraphErrorInfo(eventData.error)) {
        const errorInfo = eventData.error;
        if (callbacks.onError) {
          callbacks.onError(errorInfo);
        }
        throw new LangGraphApiError(
          errorInfo.message,
          500,
          errorInfo.type,
          { step: errorInfo.step, retryable: errorInfo.retryable }
        );
      }

      // 处理进度
      if ('progress' in eventData && eventData.progress && isLangGraphProgressInfo(eventData.progress) && callbacks.onProgress) {
        callbacks.onProgress(eventData.progress);
      }

      // 处理部分结果（累积）
      if (hasVideoStateData(eventData)) {
        finalResult = eventData as VideoState;
        if (callbacks.onResult) {
          callbacks.onResult(finalResult);
        }
      }
    }

    // 如果没有收到最终结果，返回空状态
    if (!finalResult) {
      throw new LangGraphApiError('未收到有效数据', 500, 'no_data');
    }

    // 调用完成回调
    if (callbacks.onComplete) {
      callbacks.onComplete(finalResult);
    }

    return finalResult;
  } catch (error) {
    // 处理读取流错误
    if (error instanceof Error) {
      if (callbacks.onError) {
        callbacks.onError({
          type: 'stream_error',
          message: error.message,
          step: 'stream',
          retryable: true,
        });
      }
      throw error;
    }
    throw new LangGraphApiError('流处理失败', 500, 'stream_error');
  }
}

/**
 * 取消 LangGraph 执行
 *
 * @param executionId - 执行 ID
 */
export async function cancelLangGraphExecution(executionId: string): Promise<void> {
  if (!executionId || executionId.trim() === '') {
    throw new LangGraphApiError('executionId 不能为空', 400, 'invalid_execution_id');
  }

  const url = `${API_BASE}/${executionId}/cancel`;

  try {
    const response = await fetchWithTimeout(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    await handleApiResponse<unknown>(response);
  } catch (error) {
    // 统一错误处理
    if (error instanceof LangGraphApiError) {
      throw error;
    }
    if (error instanceof Error) {
      throw new LangGraphApiError(error.message, 500, 'cancel_failed');
    }
    throw new LangGraphApiError('取消执行失败', 500, 'cancel_failed');
  }
}

/**
 * 获取 LangGraph 执行状态
 *
 * @param executionId - 执行 ID
 * @returns 执行状态信息
 */
export async function getLangGraphStatus(executionId: string): Promise<ExecutionStatus> {
  if (!executionId || executionId.trim() === '') {
    throw new LangGraphApiError('executionId 不能为空', 400, 'invalid_execution_id');
  }

  const url = `${API_BASE}/${executionId}/status`;

  try {
    const response = await fetchWithTimeout(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    return await handleApiResponse<ExecutionStatus>(response);
  } catch (error) {
    // 统一错误处理
    if (error instanceof LangGraphApiError) {
      throw error;
    }
    if (error instanceof Error) {
      throw new LangGraphApiError(error.message, 500, 'status_failed');
    }
    throw new LangGraphApiError('获取状态失败', 500, 'status_failed');
  }
}
