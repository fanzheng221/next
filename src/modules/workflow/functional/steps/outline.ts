/**
 * Step: Generate Outline (Pure Functional)
 *
 * 纯函数式大纲生成步骤
 */

import type { StepContext, StepExecutionResult } from '../types';

export async function executeGenerateOutline(context: StepContext): Promise<StepExecutionResult> {
  const { config, reportStepProgress } = context;

  if (!config.novel) {
    return {
      success: false,
      error: new Error('Novel config is required'),
      shouldRetry: false,
    };
  }

  reportStepProgress?.(0, '正在生成小说大纲...');

  try {
    const { generateOutline } = await import('@/lib/ai/langchain/tools/novel-tools');

    const outline = await generateOutline({
      title: config.novel.title,
      genre: config.novel.genre,
      theme: config.novel.theme,
      chapterCount: config.novel.chapterCount,
    });

    reportStepProgress?.(100, '大纲生成完成');

    return {
      success: true,
      data: { outline },
    };
  } catch (error) {
    console.error('生成大纲失败:', error);

    const errorMessage = error instanceof Error ? error.message : '未知错误';

    return {
      success: false,
      error: error instanceof Error ? error : new Error(errorMessage),
      shouldRetry: shouldRetryError(error),
      retryAfter: calculateRetryDelay(error),
    };
  }
}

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
