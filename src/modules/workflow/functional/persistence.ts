/**
 * 持久化（纯函数式）
 *
 * 纯函数式数据库持久化模块，替代类式持久化
 */

import { prisma } from '@/lib/db/prisma';
import type {
  ExecutionRecord,
  WorkflowCheckpoint,
  WorkflowProgress,
  PartialWorkflowResult,
  WorkflowState,
} from '@/modules/workflow/functional/types';

/**
 * 创建工作流执行记录
 */
export async function createExecutionRecord(
  config: any,
  userId: string,
  novelId?: string,
  storyboardId?: string
): Promise<string> {
  try {
    const { nanoid } = await import('nanoid');
    const executionId = nanoid();

    const data: any = {
      id: executionId,
      userId,
      config,
      status: 'idle' as WorkflowState,
      currentStep: null,
      completedSteps: [],
      progress: createInitialProgressForDB(),
      result: {} as any,
    };

    // 添加可选参数
    if (novelId) {
      data.novelId = novelId;
    }
    if (storyboardId) {
      data.storyboardId = storyboardId;
    }

    await prisma.workflowExecution.create({
      data,
    });

    return executionId;
  } catch (error) {
    console.error('创建执行记录失败:', error);
    throw error;
  }
}

/**
 * 初始进度（用于数据库）
 */
function createInitialProgressForDB(): any {
  return {
    currentStep: 'idle',
    stepProgress: 0,
    totalSteps: 8,
    message: '准备启动',
  };
}

/**
 * 保存检查点
 */
export async function saveCheckpoint(
  executionId: string,
  currentStep: string,
  completedSteps: string[],
  progress: WorkflowProgress,
  result: PartialWorkflowResult
): Promise<void> {
  try {
    await prisma.workflowExecution.update({
      where: { id: executionId },
      data: {
        currentStep,
        completedSteps: completedSteps as any,
        progress: progress as any,
        result: result as any,
        updatedAt: new Date(),
      },
    });
  } catch (error) {
    console.error('保存检查点失败:', error);
  }
}

/**
 * 更新执行状态
 */
export async function updateExecutionStatus(
  executionId: string,
  status: WorkflowState,
  error?: string
): Promise<void> {
  try {
    await prisma.workflowExecution.update({
      where: { id: executionId },
      data: {
        status,
        error,
        updatedAt: new Date(),
      },
    });
  } catch (error) {
    console.error('更新状态失败:', error);
  }
}

/**
 * 获取执行记录
 */
export async function getExecutionRecord(executionId: string): Promise<ExecutionRecord | null> {
  try {
    return (await prisma.workflowExecution.findUnique({
      where: { id: executionId },
    })) as ExecutionRecord | null;
  } catch (error) {
    console.error('获取执行记录失败:', error);
    return null;
  }
}

/**
 * 从数据库获取工作流状态
 */
export async function getWorkflowStatusFromDB(executionId: string): Promise<{
  status: WorkflowState;
  progress: WorkflowProgress | null;
  result: PartialWorkflowResult | null;
} | null> {
  const execution = await getExecutionRecord(executionId);

  if (!execution) {
    return null;
  }

  return {
    status: execution.status as WorkflowState,
    progress: execution.progress as WorkflowProgress | null,
    result: execution.result as PartialWorkflowResult | null,
  };
}

/**
 * 删除执行记录
 */
export async function deleteExecutionRecord(executionId: string): Promise<void> {
  try {
    await prisma.workflowExecution.delete({
      where: { id: executionId },
    });
  } catch (error) {
    console.error('删除执行记录失败:', error);
  }
}
