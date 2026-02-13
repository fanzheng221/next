/**
 * Step: Generate Characters (Pure Functional)
 *
 * 纯函数式人物生成步骤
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

export async function executeGenerateCharacters(
  context: StepContext
): Promise<StepExecutionResult> {
  const { config, result, reportStepProgress } = context;

  if (!result?.novel?.outline) {
    return {
      success: false,
      error: new Error('缺少小说大纲，无法生成人物'),
      shouldRetry: false,
    };
  }

  reportStepProgress?.(0, '正在生成小说人物...');

  try {
    // 人物生成通常作为大纲生成的一部分，这里我们标记为完成
    // 实际人物数据可能包含在大纲中
    const characters = result.novel.outline?.characters || [];

    reportStepProgress?.(100, '人物生成完成');

    return {
      success: true,
      data: { novel: { ...result.novel, characters } },
    };
  } catch (error) {
    console.error('生成人物失败:', error);

    const errorMessage = error instanceof Error ? error.message : '未知错误';

    return {
      success: false,
      error: error instanceof Error ? error : new Error(errorMessage),
      shouldRetry: shouldRetryError(error),
      retryAfter: calculateRetryDelay(error),
    };
  }
}
