/**
 * Step: Generate Chapters (Pure Functional)
 *
 * 纯函数式章节生成步骤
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

export async function executeGenerateChapters(context: StepContext): Promise<StepExecutionResult> {
  const { config, result, reportStepProgress } = context;

  if (!result?.novel?.outline) {
    return {
      success: false,
      error: new Error('缺少小说大纲，无法生成章节'),
      shouldRetry: false,
    };
  }

  reportStepProgress?.(0, '正在生成小说章节...');

  try {
    // 章节通常作为大纲生成的一部分，这里我们直接从outline中提取
    // 如果outline中有chapters数组，直接返回
    const chapters = result.novel.outline?.chapters || [];

    reportStepProgress?.(100, '章节生成完成');

    return {
      success: true,
      data: { chapters },
    };
  } catch (error) {
    console.error('生成章节失败:', error);

    const errorMessage = error instanceof Error ? error.message : '未知错误';

    return {
      success: false,
      error: error instanceof Error ? error : new Error(errorMessage),
      shouldRetry: shouldRetryError(error),
      retryAfter: calculateRetryDelay(error),
    };
  }
}
