/**
 * LangChain Integration (Pure Functional)
 *
 * 纯函数式LangChain工作流编排
 */

import { RunnableSequence } from '@langchain/core/runnables';


import { executeGenerateOutline } from '@/modules/workflow/functional/steps/outline';
import { executeGenerateCharacters } from '@/modules/workflow/functional/steps/characters';
import { executeGenerateChapters } from '@/modules/workflow/functional/steps/chapters';
import { executeAnalyzeScenes } from '@/modules/workflow/functional/steps/scenes';
import { executeGenerateShots } from '@/modules/workflow/functional/steps/shots';
import { executeGenerateImages } from '@/modules/workflow/functional/steps/images';
import { executeGenerateAudio } from '@/modules/workflow/functional/steps/audio';
import { executeComposeVideo } from '@/modules/workflow/functional/steps/video';
import { ALL_STEPS, PartialWorkflowResult, StepContext, StepExecutionResult, StepType, WorkflowProgress, WorkflowResult, WorkflowState } from '@/modules/workflow/functional/types';

/**
 * 工作流执行结果
 */
export interface WorkflowExecutionResult {
  success: boolean;
  state: WorkflowState;
  result?: WorkflowResult;
  error?: Error;
  progress: WorkflowProgress;
}

/**
 * 步骤执行映射
 */
const STEP_FUNCTIONS: Record<StepType, (context: StepContext) => Promise<StepExecutionResult>> = {
  generate_outline: executeGenerateOutline,
  generate_characters: executeGenerateCharacters,
  generate_chapters: executeGenerateChapters,
  analyze_scenes: executeAnalyzeScenes,
  generate_shots: executeGenerateShots,
  generate_images: executeGenerateImages,
  generate_audio: executeGenerateAudio,
  compose_video: executeComposeVideo,
};

/**
 * 执行单个步骤
 */
async function executeStep(
  step: StepType,
  context: StepContext,
  onProgress?: (progress: WorkflowProgress) => void
): Promise<StepExecutionResult> {
  const executeFn = STEP_FUNCTIONS[step];
  if (!executeFn) {
    throw new Error(`步骤不存在: ${step}`);
  }

  // 调用进度回调
  onProgress?.({
    currentStep: step,
    currentStepIndex: ALL_STEPS.indexOf(step),
    totalSteps: ALL_STEPS.length,
    stepProgress: 0,
    overallProgress: 0,
    message: `准备执行: ${step}`,
  });

  const result = await executeFn(context);

  // 调用进度回调
  onProgress?.({
    currentStep: step,
    currentStepIndex: ALL_STEPS.indexOf(step),
    totalSteps: ALL_STEPS.length,
    stepProgress: 100,
    overallProgress: calculateOverallProgressFromStep(step, 100),
    message: `${step} 完成`,
  });

  return result;
}

/**
 * 从当前步骤计算整体进度
 */
function calculateOverallProgressFromStep(step: StepType, progress: number): number {
  const stepIndex = ALL_STEPS.indexOf(step);
  const completedWeight = ALL_STEPS.slice(0, stepIndex).reduce((sum, s) => sum + getStepWeight(s), 0);

  return Math.floor((completedWeight + (getStepWeight(step) * progress)) / 100);
}

/**
 * 获取步骤权重
 */
function getStepWeight(step: StepType): number {
  const weights: Record<StepType, number> = {
    generate_outline: 5,
    generate_characters: 5,
    generate_chapters: 40,
    analyze_scenes: 10,
    generate_shots: 5,
    generate_images: 25,
    generate_audio: 5,
    compose_video: 5,
  };
  return weights[step] || 0;
}

/**
 * 创建LangChain工作流
 *
 * @param context - 执行上下文
 * @param onProgress - 进度回调
 * @returns 工作流执行结果
 */
export async function createWorkflowChain(
  context: StepContext,
  onProgress?: (progress: WorkflowProgress) => void
): Promise<WorkflowExecutionResult> {
  const { config } = context;

  // 确定执行模式
  const mode = config.mode || 'full';
  const skipSteps = config.existingData?.skipSteps || [];

  // 过滤需要执行的步骤
  const stepsToExecute = ALL_STEPS.filter(step => {
    if (mode === 'incremental' && skipSteps.includes(step)) {
      return false;
    }
    return true;
  });

  let result: PartialWorkflowResult = {};
  let completedSteps: StepType[] = [];

  // 按顺序执行每个步骤
  for (const step of stepsToExecute) {
    const stepResult = await executeStep(step, context, onProgress);

    if (!stepResult.success) {
      return {
        success: false,
        state: 'failed' as WorkflowState,
        error: stepResult.error,
        progress: createFinalProgress(completedSteps.length, step),
      };
    }

    completedSteps.push(step);

    // 合并结果
    result = { ...result, ...stepResult.data };
  }

  return {
    success: true,
    state: 'completed' as WorkflowState,
    progress: createFinalProgress(completedSteps.length, undefined),
    result: result as WorkflowResult,
  };
}

/**
 * 创建最终进度
 */
function createFinalProgress(
  completedStepCount: number,
  currentStep?: StepType
): WorkflowProgress {
  const currentStepIndex = currentStep !== undefined
    ? ALL_STEPS.indexOf(currentStep)
    : completedStepCount;

  const currentStepName = currentStep !== undefined
    ? ALL_STEPS[currentStepIndex]
    : '所有步骤完成';

  const progress = calculateOverallProgressFromStep(
    currentStep !== undefined ? currentStep : ALL_STEPS[completedStepCount - 1] as StepType,
    currentStep !== undefined ? 100 : 0
  );

  return {
    currentStep: currentStepName,
    currentStepIndex,
    totalSteps: ALL_STEPS.length,
    stepProgress: progress,
    overallProgress: Math.min(progress, 100),
    message: currentStep !== undefined
      ? `正在执行: ${currentStepName}`
      : '所有步骤完成',
  };
}
