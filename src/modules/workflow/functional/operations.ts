/**
 * High-Level Operations (Pure Functional)
 *
 * 纯函数式工作流高层API
 */

import { createWorkflowChain, type WorkflowExecutionResult } from '@/modules/workflow/functional/chain';
import {
  saveCheckpoint,
  updateExecutionStatus,
  getExecutionRecord,
  deleteExecutionRecord,
  createExecutionRecord,
} from '@/modules/workflow/functional/persistence';
import type { WorkflowConfig, WorkflowResult, WorkflowProgress } from '@/modules/workflow/functional/types';

/**
 * 创建工作流
 */
export async function createWorkflow(
  config: WorkflowConfig,
  onProgress?: (progress: WorkflowProgress) => void
): Promise<{ executionId: string }> {
  const executionId = await createExecutionRecord(
    config,
    config.userId,
    config.existingData?.novelId,
    config.existingData?.storyboardId
  );

  return { executionId };
}

/**
 * 执行工作流
 */
export async function executeWorkflow(
  executionId: string,
  config: WorkflowConfig,
  onProgress?: (progress: WorkflowProgress) => void
): Promise<WorkflowExecutionResult> {
  const stepContext = {
    config,
    executionId,
    result: {},
    progress: {
      currentStep: 'generate_outline',
      currentStepIndex: 0,
      totalSteps: 8,
      stepProgress: 0,
      overallProgress: 0,
      message: '开始执行',
    },
  };

  return await createWorkflowChain(stepContext, onProgress);
}

/**
 * 获取工作流状态
 */
export async function getWorkflowStatus(
  executionId: string
): Promise<{ status: string; progress: WorkflowProgress | null; result: any }> {
  const record = await getExecutionRecord(executionId);

  if (!record) {
    throw new Error('工作流不存在');
  }

  return {
    status: record.status,
    progress: record.progress as any,
    result: record.result,
  };
}

/**
 * 取消工作流
 */
export async function cancelWorkflow(executionId: string): Promise<void> {
  await updateExecutionStatus(executionId, 'cancelled');
}

/**
 * 删除工作流
 */
export async function deleteWorkflow(executionId: string): Promise<void> {
  await deleteExecutionRecord(executionId);
}

/**
 * 创建最终进度
 */
function createFinalProgress(completedStepCount: number, currentStep?: any): WorkflowProgress {
  const currentStepName = currentStep !== undefined ? currentStep : '所有步骤完成';

  return {
    currentStep: currentStepName,
    currentStepIndex: completedStepCount,
    totalSteps: 8,
    stepProgress: currentStep !== undefined ? 100 : 0,
    overallProgress: Math.floor((completedStepCount / 8) * 100),
    message: currentStep !== undefined ? `正在执行: ${currentStepName}` : '所有步骤完成',
  };
}
