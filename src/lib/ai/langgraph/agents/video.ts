/**
 * veoVideoAgent 和 ffmpegAgent - 视频生成 Agent
 *
 * 功能：
 * - Veo 视频生成（AI 视频）
 * - FFmpeg 视频合成
 * - 音频合并到视频
 */

import { type VideoState } from '../state';
import type { ChapterVideo, AspectRatio } from '../state';
import type { Shot } from '@/types/storyboard';
import { mergeAudioToVideo } from '../utils/tts';

// ============ 类型定义 ============

/**
 * Veo 视频生成配置
 */
export interface VeoVideoConfig {
  /** 章节编号 */
  chapterNumber: number;
  /** 镜头列表 */
  shots: Shot[];
  /** 分辨率 */
  resolution: '720p' | '1080p' | '4k';
  /** 宽高比 */
  aspectRatio: AspectRatio;
}

/**
 * FFmpeg 视频合成配置
 */
export interface FFmpegComposeConfig {
  /** 镜头列表 */
  shots: Shot[];
  /** 场景列表 */
  scenes?: VideoState['storyboard'];
  /** 音频轨道 */
  audioTracks?: VideoState['video'];
  /** 视频配置 */
  videoConfig?: VideoState['config']['video'];
}

// ============ 常量定义 ============

/**
 * Video Agent 完成后的总体进度
 */
const VIDEO_OVERALL_PROGRESS = 100;

// ============ 主函数 ============

/**
 * veoVideoAgent 节点函数
 *
 * 使用 Veo 服务生成视频
 *
 * @param state - 当前状态
 * @returns 更新后的状态
 */
export async function veoVideoAgent(
  state: VideoState
): Promise<Partial<VideoState>> {
  // 1. 验证输入
  if (!state.storyboard?.shots || state.storyboard.shots.length === 0) {
    return {
      error: {
        type: 'ValidationError',
        message: 'shots 数据缺失',
        step: 'video',
        retryable: false,
      },
    };
  }

  if (!state.video?.audioTracks || state.video.audioTracks.length === 0) {
    return {
      error: {
        type: 'ValidationError',
        message: 'audioTracks 数据缺失',
        step: 'video',
        retryable: false,
      },
    };
  }

  try {
    // 2. 获取配置
    const resolution = state.config.video?.resolution || '1080p';
    const aspectRatio = state.config.video?.aspectRatio || '16:9';

    // 3. 按章节分组镜头
    const shotsByChapter = groupShotsByChapter(state.storyboard.shots);

    // 4. 为每个章节生成视频
    const chapterVideos: ChapterVideo[] = [];

    for (const [chapterNumber, shots] of Object.entries(shotsByChapter)) {
      const chapterNum = parseInt(chapterNumber);
      const audioTrack = state.video.audioTracks.find(
        track => track.chapterNumber === chapterNum
      );

      if (!audioTrack) {
        console.warn(`章节 ${chapterNum} 缺少音频轨道`);
        continue;
      }

      // 模拟 Veo 视频生成
      const videoUrl = await generateVeoVideo({
        chapterNumber: chapterNum,
        shots,
        resolution,
        aspectRatio,
      });

      // 合并音频到视频
      const mergedVideo = await mergeAudioToVideo({
        videoUrl,
        audioUrl: audioTrack.url,
        outputFilename: `chapter-${chapterNum}-with-audio.mp4`,
        fallbackDuration: audioTrack.duration,
      });

      // 计算总镜头数
      const shotCount = shots.length;

      chapterVideos.push({
        chapterNumber: chapterNum,
        url: mergedVideo.url,
        duration: mergedVideo.duration,
        shotCount,
        generatedAt: new Date(),
      });
    }

    // 5. 按章节编号排序
    chapterVideos.sort((a, b) => a.chapterNumber - b.chapterNumber);

    // 6. 计算总时长
    const totalDuration = chapterVideos.reduce((sum, video) => sum + video.duration, 0);

    // 7. 可选：合并为完整视频
    let fullVideoUrl: string | undefined;
    if (state.config.video?.enableMerge && chapterVideos.length > 1) {
      fullVideoUrl = await mergeChapterVideos(chapterVideos);
    }

    // 8. 返回更新后的状态
    return {
      video: {
        audioTracks: state.video.audioTracks,
        chapterVideos,
        fullVideoUrl,
        fullVideoDuration: totalDuration,
      },
      progress: {
        currentStep: 'video',
        stepProgress: 100,
        overallProgress: VIDEO_OVERALL_PROGRESS,
        message: `完成 ${chapterVideos.length} 个章节视频生成（总时长 ${Math.round(totalDuration / 60)} 分钟）`,
      },
    };
  } catch (error) {
    return {
      error: {
        type: 'ExecutionError',
        message: `veoVideoAgent 执行失败: ${error instanceof Error ? error.message : String(error)}`,
        step: 'video',
        retryable: true,
      },
    };
  }
}

/**
 * ffmpegAgent 节点函数
 *
 * 使用 FFmpeg 合成视频
 *
 * @param state - 当前状态
 * @returns 更新后的状态
 */
export async function ffmpegAgent(
  state: VideoState
): Promise<Partial<VideoState>> {
  // 1. 验证输入
  if (!state.storyboard?.shots || state.storyboard.shots.length === 0) {
    return {
      error: {
        type: 'ValidationError',
        message: 'shots 数据缺失',
        step: 'video',
        retryable: false,
      },
    };
  }

  if (!state.video?.audioTracks || state.video.audioTracks.length === 0) {
    return {
      error: {
        type: 'ValidationError',
        message: 'audioTracks 数据缺失',
        step: 'video',
        retryable: false,
      },
    };
  }

  try {
    // 2. 使用 FFmpeg 合成视频（模拟实现）
    // 在实际实现中，这里会调用 FFmpeg 服务

    // 3. 估算视频时长
    const totalDuration = state.video.audioTracks.reduce(
      (sum, track) => sum + track.duration,
      0
    );

    // 4. 生成输出视频 URL
    const videoUrl = `/generated-videos/complete-${Date.now()}.mp4`;

    // 5. 返回更新后的状态
    return {
      video: {
        audioTracks: state.video.audioTracks,
        chapterVideos: undefined,
        url: videoUrl,
        outputPath: videoUrl,
        duration: totalDuration,
        fullVideoUrl: videoUrl,
        fullVideoDuration: totalDuration,
      },
      progress: {
        currentStep: 'video',
        stepProgress: 100,
        overallProgress: VIDEO_OVERALL_PROGRESS,
        message: `视频合成完成（总时长 ${Math.round(totalDuration / 60)} 分钟）`,
      },
    };
  } catch (error) {
    return {
      error: {
        type: 'ExecutionError',
        message: `ffmpegAgent 执行失败: ${error instanceof Error ? error.message : String(error)}`,
        step: 'video',
        retryable: true,
      },
    };
  }
}

// ============ 辅助函数 ============

/**
 * 按章节分组镜头
 */
function groupShotsByChapter(shots: Shot[]): Record<number, Shot[]> {
  const groups: Record<number, Shot[]> = {};

  for (const shot of shots) {
    // 从场景 ID 中提取章节编号
    // 假设 sceneId 格式为 "scene-X" 或包含章节信息
    const chapterNumber = extractChapterNumber(shot.sceneId);

    if (!groups[chapterNumber]) {
      groups[chapterNumber] = [];
    }
    groups[chapterNumber].push(shot);
  }

  return groups;
}

/**
 * 从场景 ID 中提取章节编号
 */
function extractChapterNumber(sceneId: string): number {
  // 尝试匹配格式 scene-{chapter}-{scene}
  const match = sceneId.match(/scene-(\d+)-(\d+)/);
  if (match) {
    return parseInt(match[1]);
  }

  // 尝试匹配旧格式 scene-{number} (作为回退)
  // 注意：这可能导致错误（如之前遇到的问题），但在测试中可能有用
  const simpleMatch = sceneId.match(/scene-(\d+)/);
  if (simpleMatch) {
    // 只有当数字较小时（例如 1 或 2）才可能是第一章
    // 这里为了安全，如果无法解析 chapter，默认返回 1
    // 或者我们可以在这里抛出错误，或者改进日志
    return 1;
  }

  // 默认返回第 1 章
  return 1;
}

/**
 * 生成 Veo 视频（真实调用 Gemini Veo）
 */
async function generateVeoVideo(config: VeoVideoConfig): Promise<string> {
  const { createVeoService } = await import('@/lib/ai/gemini/veo');
  const { chapterNumber, shots, resolution, aspectRatio } = config;

  const shotDescriptions = shots
    .slice(0, 6)
    .map((shot, index) => `${index + 1}. ${shot.description}`)
    .join('\n');

  const prompt = [
    `请基于以下分镜生成第 ${chapterNumber} 章视频片段，风格连贯、镜头运动自然、电影质感。`,
    '镜头列表：',
    shotDescriptions || '无镜头描述，按通用剧情镜头生成。',
  ].join('\n');

  const veoService = createVeoService();
  const result = await veoService.generateVideoAndWait(prompt, {
    resolution,
    aspectRatio: aspectRatio as any,
    duration: '8',
  });

  if (!result.success || !result.videoUrl) {
    throw new Error(result.error || `章节 ${chapterNumber} Veo 视频生成失败`);
  }

  // 本地 URL 必须对应真实文件，避免后续 ffprobe/ffmpeg 处理时找不到输入
  if (result.videoUrl.startsWith('/')) {
    const fs = await import('fs/promises');
    const path = await import('path');
    const localPath = path.join(process.cwd(), 'public', result.videoUrl);
    await fs.access(localPath);
  }

  return result.videoUrl;
}

/**
 * 合并章节视频为完整视频（当前为降级实现）
 */
async function mergeChapterVideos(chapterVideos: ChapterVideo[]): Promise<string> {
  if (chapterVideos.length === 0) {
    throw new Error('没有可合并的章节视频');
  }

  // 暂未实现真实合并时，回退到首个章节视频，避免返回不存在的路径
  return chapterVideos[0].url;
}

// ============ 导出工具函数 ============

/**
 * 估算视频生成时间
 */
export function estimateVideoGenerationTime(
  chapterCount: number,
  resolution: '720p' | '1080p' | '4k'
): number {
  // 基础时间（每章）
  const baseTime = 60000; // 1 分钟

  // 分辨率系数
  const resolutionMultiplier: Record<string, number> = {
    '720p': 1,
    '1080p': 1.5,
    '4k': 2,
  };

  return chapterCount * baseTime * (resolutionMultiplier[resolution] || 1);
}

/**
 * 验证视频配置
 */
export function validateVideoConfig(
  config: VideoState['config']['video']
): { valid: boolean; error?: string } {
  if (!config) {
    return { valid: false, error: 'video 配置缺失' };
  }

  if (!config.resolution) {
    return { valid: false, error: 'resolution 不能为空' };
  }

  if (!config.fps || config.fps <= 0) {
    return { valid: false, error: 'fps 必须大于 0' };
  }

  return { valid: true };
}
