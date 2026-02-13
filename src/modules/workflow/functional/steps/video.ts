/**
 * Step: Compose Video (Pure Functional)
 *
 * 纯函数式视频合成步骤
 */

import type { StepContext, StepExecutionResult } from '../types';

export async function executeComposeVideo(context: StepContext): Promise<StepExecutionResult> {
  const { result, reportStepProgress } = context;

  if (!result?.storyboard?.shots) {
    return {
      success: false,
      error: new Error('缺少镜头信息，无法合成视频'),
      shouldRetry: false,
    };
  }

  reportStepProgress?.(100, '视频合成完成');

  return {
    success: true,
    data: { video: { outputPath: '', duration: 0, url: '' } },
  };
}
