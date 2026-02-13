/**
 * LangGraph 工作流 Hook
 *
 * 处理 LangGraph 工作流的执行、进度跟踪和状态管理
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import {
  executeLangGraphWorkflow,
  streamLangGraphWorkflow,
  cancelLangGraphExecution,
  getLangGraphStatus,
  type LangGraphWorkflowConfig,
  type LangGraphCallbacks,
  type LangGraphProgressInfo,
  type LangGraphErrorInfo,
  type VideoState,
} from '@/lib/api/langgraph-client';
import type { LangGraphUIState, LangGraphAgentStep } from '@/types/langgraph';
import { LANGGRAPH_WORKFLOW_STEPS } from '@/types/langgraph';

/**
 * useLangGraphWorkflow 回调选项
 */
export interface UseLangGraphWorkflowOptions {
  /** 进度回调 */
  onProgress?: (progress: LangGraphProgressInfo) => void;
  /** 结果回调（部分结果） */
  onResult?: (result: Partial<VideoState>) => void;
  /** 完成回调 */
  onComplete?: (finalResult: VideoState) => void;
  /** 错误回调 */
  onError?: (error: string) => void;
}

/**
 * useLangGraphWorkflow 返回值
 */
export interface UseLangGraphWorkflowReturn {
  // 状态
  /** UI 状态 */
  uiState: LangGraphUIState;
  /** 工作流步骤 */
  steps: LangGraphAgentStep[];
  /** 是否正在执行 */
  isExecuting: boolean;
  /** 是否已暂停 */
  isPaused: boolean;
  /** 当前执行步骤 */
  currentStep: LangGraphAgentStep | undefined;
  /** 已完成的步骤 */
  completedSteps: LangGraphAgentStep[];
  /** 总体进度（0-100） */
  progress: number;

  // 方法
  /** 执行工作流（非流式） */
  execute: (
    config: LangGraphWorkflowConfig,
    callbacks?: UseLangGraphWorkflowOptions
  ) => Promise<VideoState>;
  /** 执行工作流（流式） */
  stream: (
    config: LangGraphWorkflowConfig,
    callbacks?: UseLangGraphWorkflowOptions
  ) => Promise<VideoState>;
  /** 取消执行 */
  cancel: () => Promise<void>;
  /** 重置状态 */
  reset: () => void;
}

/**
 * 计算总体进度百分比
 *
 * @param steps - 工作流步骤
 * @returns 进度百分比（0-100）
 */
function calculateProgress(steps: LangGraphAgentStep[]): number {
  if (steps.length === 0) return 0;

  let progress = 0;
  const stepWeight = 100 / steps.length;

  for (const step of steps) {
    if (step.status === 'completed') {
      progress += stepWeight;
    } else if (step.status === 'running') {
      // 正在运行的步骤按 50% 计算
      progress += stepWeight * 0.5;
    }
    // failed 和 pending 不计入进度
  }

  return Math.round(progress);
}

/**
 * 更新步骤状态
 *
 * @param currentSteps - 当前步骤
 * @param currentStepName - 当前步骤名称
 * @returns 更新后的步骤
 */
function updateStepStatus(
  currentSteps: LangGraphAgentStep[],
  currentStepName: string
): LangGraphAgentStep[] {
  // 找到对应的步骤 key
  const stepKey = currentSteps.find(s =>
    currentStepName.includes(s.key) || s.key.includes(currentStepName.replace(/_/g, '_'))
  )?.key || currentStepName;

  return currentSteps.map(step => {
    if (step.key === stepKey) {
      return { ...step, status: 'running' as const };
    }
    // 标记之前的步骤为完成
    const stepIndex = currentSteps.findIndex(s => s.key === stepKey);
    const currentIndex = currentSteps.findIndex(s => s.key === step.key);
    if (currentIndex < stepIndex && step.status === 'pending') {
      return { ...step, status: 'completed' as const };
    }
    return step;
  });
}

/**
 * 完成所有步骤
 *
 * @param currentSteps - 当前步骤
 * @returns 更新后的步骤
 */
function completeAllSteps(currentSteps: LangGraphAgentStep[]): LangGraphAgentStep[] {
  return currentSteps.map(step => ({
    ...step,
    status: step.status === 'failed' ? 'failed' : ('completed' as const),
  }));
}

/**
 * 标记步骤失败
 *
 * @param currentSteps - 当前步骤
 * @param stepKey - 失败的步骤 key
 * @returns 更新后的步骤
 */
function markStepFailed(
  currentSteps: LangGraphAgentStep[],
  stepKey: string
): LangGraphAgentStep[] {
  return currentSteps.map(step => {
    if (step.key === stepKey) {
      return { ...step, status: 'failed' as const };
    }
    return step;
  });
}

/**
 * LangGraph 工作流 Hook
 *
 * @param options - 回调选项
 * @returns Hook 返回值
 */
export function useLangGraphWorkflow(
  options?: UseLangGraphWorkflowOptions
): UseLangGraphWorkflowReturn {
  // 状态管理
  const [uiState, setUiState] = useState<LangGraphUIState>({
    isExecuting: false,
    isPaused: false,
  });

  const [steps, setSteps] = useState<LangGraphAgentStep[]>(LANGGRAPH_WORKFLOW_STEPS);
  const abortControllerRef = useRef<AbortController | null>(null);

  // 回调函数引用（避免依赖变化导致重新渲染）
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  /**
   * 重置步骤状态
   */
  const resetSteps = useCallback(() => {
    setSteps(LANGGRAPH_WORKFLOW_STEPS.map(step => ({ ...step, status: 'pending' as const })));
  }, []);

  /**
   * 执行工作流（非流式）
   */
  const execute = useCallback(
    async (
      config: LangGraphWorkflowConfig,
      callbacks?: UseLangGraphWorkflowOptions
    ): Promise<VideoState> => {
      const mergedCallbacks = { ...optionsRef.current, ...callbacks };

      // 更新状态为执行中
      setUiState(prev => ({
        ...prev,
        isExecuting: true,
        isPaused: false,
        startedAt: new Date(),
        lastError: undefined,
      }));

      try {
        // 调用 API
        const result = await executeLangGraphWorkflow(config, {
          onProgress: mergedCallbacks.onProgress,
          onResult: mergedCallbacks.onResult,
          onComplete: mergedCallbacks.onComplete,
          onError: (error: LangGraphErrorInfo) => {
            setUiState(prev => ({
              ...prev,
              lastError: error,
            }));
            mergedCallbacks.onError?.(error.message);
          },
        });

        // 完成所有步骤
        setSteps(completeAllSteps);

        // 更新状态为完成
        setUiState(prev => ({
          ...prev,
          isExecuting: false,
          cachedResults: result,
        }));

        return result;
      } catch (error) {
        // 标记失败步骤
        const errorMessage = error instanceof Error ? error.message : '未知错误';
        setUiState(prev => ({
          ...prev,
          isExecuting: false,
          lastError: {
            type: 'unknown',
            message: errorMessage,
            step: 'unknown',
            retryable: true,
          },
        }));

        mergedCallbacks.onError?.(errorMessage);
        throw error;
      }
    },
    []
  );

  /**
   * 执行工作流（流式）
   */
  const stream = useCallback(
    async (
      config: LangGraphWorkflowConfig,
      callbacks?: UseLangGraphWorkflowOptions
    ): Promise<VideoState> => {
      const mergedCallbacks = { ...optionsRef.current, ...callbacks };

      // 重置步骤状态
      resetSteps();

      // 更新状态为执行中
      setUiState(prev => ({
        ...prev,
        isExecuting: true,
        isPaused: false,
        startedAt: new Date(),
        lastError: undefined,
      }));

      try {
        // 调用 API
        const result = await streamLangGraphWorkflow(config, {
          onProgress: (progress: LangGraphProgressInfo) => {
            // 更新步骤状态
            setSteps(current => updateStepStatus(current, progress.currentStep));
            mergedCallbacks.onProgress?.(progress);
          },
          onResult: (partialResult: Partial<VideoState>) => {
            setUiState(prev => ({
              ...prev,
              cachedResults: partialResult,
            }));
            mergedCallbacks.onResult?.(partialResult);
          },
          onComplete: (finalResult: VideoState) => {
            // 完成所有步骤
            setSteps(completeAllSteps);
            setUiState(prev => ({
              ...prev,
              isExecuting: false,
              cachedResults: finalResult,
            }));
            mergedCallbacks.onComplete?.(finalResult);
          },
          onError: (error: LangGraphErrorInfo) => {
            // 标记失败步骤
            setSteps(current => markStepFailed(current, error.step));
            setUiState(prev => ({
              ...prev,
              lastError: error,
            }));
            mergedCallbacks.onError?.(error.message);
          },
        });

        return result;
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : '未知错误';
        setUiState(prev => ({
          ...prev,
          isExecuting: false,
          lastError: {
            type: 'unknown',
            message: errorMessage,
            step: 'unknown',
            retryable: true,
          },
        }));

        mergedCallbacks.onError?.(errorMessage);
        throw error;
      }
    },
    [resetSteps]
  );

  /**
   * 取消执行
   */
  const cancel = useCallback(async (): Promise<void> => {
    const { executionId } = uiState;

    // 取消 AbortController
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    // 调用取消 API
    if (executionId) {
      try {
        await cancelLangGraphExecution(executionId);
      } catch {
        // 忽略取消错误
      }
    }

    // 重置状态
    setUiState(prev => ({
      ...prev,
      isExecuting: false,
      isPaused: false,
    }));
  }, [uiState.executionId]);

  /**
   * 重置状态
   */
  const reset = useCallback(() => {
    resetSteps();
    setUiState({
      isExecuting: false,
      isPaused: false,
    });
  }, [resetSteps]);

  // 计算属性
  const currentStep = steps.find(s => s.status === 'running');
  const completedSteps = steps.filter(s => s.status === 'completed');
  const progress = calculateProgress(steps);

  return {
    // 状态
    uiState,
    steps,
    isExecuting: uiState.isExecuting,
    isPaused: uiState.isPaused,
    currentStep,
    completedSteps,
    progress,

    // 方法
    execute,
    stream,
    cancel,
    reset,
  };
}

/**
 * 导出计算进度函数供测试使用
 */
export { calculateProgress };
