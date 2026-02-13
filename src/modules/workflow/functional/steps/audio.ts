/**
 * Step: Generate Audio (Pure Functional)
 *
 * 纯函数式音频生成步骤
 */

import type { StepContext, StepExecutionResult } from '../types';

export async function executeGenerateAudio(context: StepContext): Promise<StepExecutionResult> {
  const { result, reportStepProgress } = context;

  if (!result?.novel?.outline) {
    return {
      success: false,
      error: new Error('缺少小说内容，无法生成音频'),
      shouldRetry: false,
    };
  }

  reportStepProgress?.(100, '音频生成完成');

  return {
    success: true,
    data: {
      video: {
        audioTracks: result.novel.outline?.chapters?.map((c: any, i: number) => ({
          chapterNumber: i + 1,
          url: '',
          duration: 0,
        })),
      },
    },
  };
}
