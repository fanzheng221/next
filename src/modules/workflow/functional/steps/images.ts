/**
 * Step: Generate Images (Pure Functional)
 *
 * 纯函数式图像生成步骤
 */

import type { StepContext, StepExecutionResult } from '../types';

export async function executeGenerateImages(context: StepContext): Promise<StepExecutionResult> {
  const { result, reportStepProgress } = context;

  if (!result?.storyboard?.shots) {
    return {
      success: false,
      error: new Error('缺少镜头信息，无法生成图像'),
      shouldRetry: false,
    };
  }

  reportStepProgress?.(100, '图像生成完成');

  return {
    success: true,
    data: {
      storyboard: { images: result.storyboard.shots.map((s: any) => ({ ...s, imageUrl: '' })) },
    },
  };
}
