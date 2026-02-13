/**
 * 工作流模块统一导出
 *
 * 纯函数式架构 - 旧的类式架构已删除
 */

// 导入操作函数
import {
  createWorkflow,
  executeWorkflow,
  getWorkflowStatus,
  cancelWorkflow,
  deleteWorkflow,
} from '@/modules/workflow/functional/operations';

import { prisma } from '@/lib/db/prisma';

// 导入类型
import type { WorkflowProgress, WorkflowResult, WorkflowState, WorkflowConfig, StepType } from '@/modules/workflow/functional/types';

// 重新导出函数
export {
  createWorkflow,
  executeWorkflow,
  getWorkflowStatus,
  cancelWorkflow,
  deleteWorkflow,
};

// 重新导出类型
export type { WorkflowProgress, WorkflowResult, WorkflowState, WorkflowConfig, StepType };

// 兼容性导出（用于 API 路由）
export async function startWorkflow(executionId: string, config: any, onProgress?: any) {
  return executeWorkflow(executionId, config, onProgress);
}

export async function pauseWorkflow(executionId: string) {
  // TODO: 实现暂停逻辑
  console.log(`暂停工作流: ${executionId}`);
}

export async function resumeWorkflow(executionId: string) {
  // TODO: 实现恢复逻辑
  console.log(`恢复工作流: ${executionId}`);
}

export async function getUserWorkflows(userId: string) {
  const workflows = await prisma.workflowExecution.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });

  return workflows.map(w => ({
    id: w.id,
    executionId: w.id,
    status: w.status,
    config: w.config,
    createdAt: w.createdAt,
    updatedAt: w.updatedAt,
    progress: w.progress,
  }));
}

// WorkflowManager 兼容性
export const WorkflowManager = {
  create: async (config: any, onProgress?: any) => {
    const result = await createWorkflow(config, onProgress);
    return result.executionId;
  },
  start: startWorkflow,
  startWorkflow: startWorkflow,
  pause: pauseWorkflow,
  pauseWorkflow: pauseWorkflow,
  resume: resumeWorkflow,
  resumeWorkflow: resumeWorkflow,
  cancel: cancelWorkflow,
  cancelWorkflow: cancelWorkflow,
  getStatus: getWorkflowStatus,
  getWorkflowStatus: getWorkflowStatus,
  delete: deleteWorkflow,
  deleteWorkflow: deleteWorkflow,
  getUserWorkflows: getUserWorkflows,
  createWorkflow: async (config: any, onProgress?: any) => {
    const result = await createWorkflow(config, onProgress);
    return result.executionId;
  },
};
