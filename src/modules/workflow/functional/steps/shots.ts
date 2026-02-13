/**
 * Step: Generate Shots (Pure Functional)
 *
 * 纯函数式镜头生成步骤
 */

import type { StepContext, StepExecutionResult } from '../types';

function shouldRetryError(error: unknown): boolean {
  if (error instanceof Error) {
    const message = error.message.toLowerCase();

    if (message.includes('rate limit') || message.includes('429')) {
      return true;
    }

    if (
      message.includes('network') ||
      message.includes('fetch') ||
      message.includes('econnrefused')
    ) {
      return true;
    }
  }

  return false;
}

function calculateRetryDelay(error: unknown): number {
  const message = error instanceof Error ? error.message : '';

  if (message.includes('rate limit') || message.includes('429')) {
    return 30000;
  }

  return Math.min(1000 * Math.pow(2, 1), 30000);
}

export async function executeGenerateShots(context: StepContext): Promise<StepExecutionResult> {
  const { config, result, reportStepProgress } = context;

  if (!result?.storyboard?.scenes) {
    return {
      success: false,
      error: new Error('缺少场景信息，无法生成镜头'),
      shouldRetry: false,
    };
  }

  reportStepProgress?.(0, '正在生成分镜...');

  try {
    const { generateShots } = await import('@/lib/ai/langchain/tools/storyboard-tools');

    const scene = result.storyboard.scenes[0];

    const { shots } = await generateShots({
      scene,
      visualStyle: config.novel?.theme || 'cinematic',
    });

    reportStepProgress?.(100, '分镜生成完成');

    return {
      success: true,
      data: { storyboard: { shots } },
    };
  } catch (error) {
    console.error('生成分镜失败:', error);

    const errorMessage = error instanceof Error ? error.message : '未知错误';

    return {
      success: false,
      error: error instanceof Error ? error : new Error(errorMessage),
      shouldRetry: shouldRetryError(error),
      retryAfter: calculateRetryDelay(error),
    };
  }
}
