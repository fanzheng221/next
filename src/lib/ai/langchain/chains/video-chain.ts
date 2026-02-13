/**
 * 视频合成链 (函数式组合)
 */

import type { RunnableConfig } from '@langchain/core/runnables';
import {
  generateChapterAudios,
  composeVideo,
  generateVideo as generateVideoTool,
  type ComposeVideoInput,
  type AudioTrack,
} from '../tools/video-tools';

/**
 * 链输入类型
 */
export interface VideoChainInput {
  shots: Array<{
    imageUrl: string;
    duration: number;
    sceneId?: string;
  }>;
  chapters: Array<{
    number: number;
    title: string;
    content: string;
  }>;
  resolution?: '720p' | '1080p' | '4k';
  fps?: number;
  format?: 'mp4' | 'webm';
  voice?: string;
}

/**
 * 链输出类型
 */
export interface VideoChainOutput {
  url: string;
  duration: number;
  audioTracks: Array<AudioTrack & { chapterNumber: number }>;
  resolution: string;
  fps: number;
  format: string;
}

/**
 * 工厂函数: 创建视频合成链
 */
export function createVideoChain(config?: {
  resolution?: '720p' | '1080p' | '4k';
  fps?: number;
  format?: 'mp4' | 'webm';
  voice?: string;
  onProgress?: (step: string, progress: number) => void;
}) {
  const resolution = config?.resolution || '1080p';
  const fps = config?.fps || 24;
  const format = config?.format || 'mp4';

  return {
    async invoke(input: VideoChainInput, options?: RunnableConfig): Promise<VideoChainOutput> {
      config?.onProgress?.('生成音频', 20);

      // 生成音频
      const audioTracks = await generateChapterAudios(input.chapters, {
        voice: config?.voice,
      });

      config?.onProgress?.('音频生成完成', 60);

      // 合成视频
      config?.onProgress?.('合成视频', 80);

      const result = await composeVideo({
        shots: input.shots,
        audioTracks,
        resolution,
        fps,
        outputFormat: format,
      });

      config?.onProgress?.('视频生成完成', 100);

      return {
        ...result,
        audioTracks,
        resolution,
        fps,
        format,
      };
    },
  };
}

/**
 * 便捷函数
 */
export const videoChain = createVideoChain();
export const hdVideoChain = createVideoChain({ resolution: '1080p' });
export const uhdVideoChain = createVideoChain({ resolution: '4k' });

/**
 * 简化函数: 直接生成视频
 */
export async function generateVideo(
  input: VideoChainInput & {
    onProgress?: (step: string, progress: number) => void;
  }
): Promise<VideoChainOutput> {
  const chain = createVideoChain({
    onProgress: input.onProgress,
  });

  return await chain.invoke(input);
}
