/**
 * Step: Analyze Scenes (Pure Functional)
 *
 * 纯函数式场景分析步骤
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

export async function executeAnalyzeScenes(context: StepContext): Promise<StepExecutionResult> {
  const { config, result, reportStepProgress } = context;

  if (!result?.novel?.outline) {
    return {
      success: false,
      error: new Error('缺少小说内容，无法分析场景'),
      shouldRetry: false,
    };
  }

  reportStepProgress?.(0, '正在分析场景...');

  try {
    const { analyzeChapter } = await import('@/lib/ai/langchain/tools/storyboard-tools');

    // Combine all chapter summaries into a single content for scene analysis
    const chapterSummaries = result.novel.outline?.chapters
      ?.map((ch: { summary: string; keyEvents: string[] }, idx: number) =>
        `Chapter ${idx + 1}: ${ch.summary}\nKey Events: ${ch.keyEvents.join(', ')}`
      )
      .join('\n\n') || '';

    const { scenes } = await analyzeChapter({
      chapterContent: chapterSummaries,
      chapterNumber: 1,
      visualStyle: config.novel?.theme || 'cinematic',
      shotCount: 5,
    });

    reportStepProgress?.(100, '场景分析完成');

    return {
      success: true,
      data: { storyboard: { scenes } },
    };
  } catch (error) {
    console.error('分析场景失败:', error);

    const errorMessage = error instanceof Error ? error.message : '未知错误';

    return {
      success: false,
      error: error instanceof Error ? error : new Error(errorMessage),
      shouldRetry: shouldRetryError(error),
      retryAfter: calculateRetryDelay(error),
    };
  }
}
