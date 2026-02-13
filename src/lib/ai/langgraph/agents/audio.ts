/**
 * generateAudioAgent - TTS 配音 Agent
 *
 * 功能：
 * - 为小说章节生成音频
 * - 使用 Edge TTS 服务
 * - 返回音频轨道列表
 */

import { VideoStateAnnotation, type VideoState } from '../state';
import type { AudioTrack } from '../state';
import { synthesizeBatchChapters, estimateDuration } from '../utils/tts';

// ============ 类型定义 ============

/**
 * TTS 生成配置
 */
export interface TTSGenerateConfig {
  /** 并发数量（默认 3） */
  concurrency?: number;
  /** 是否跳过已生成的音频（默认 false） */
  skipExisting?: boolean;
}

// ============ 常量定义 ============

/**
 * 默认并发数量
 */
const DEFAULT_CONCURRENCY = 3;

/**
 * GenerateAudio Agent 进度权重
 */
const AUDIO_PROGRESS_WEIGHT = 5;

/**
 * GenerateAudio Agent 完成后的总体进度
 */
const AUDIO_OVERALL_PROGRESS = 90; // 65 + 5 + 15(images) + 5(storyboard)

// ============ 主函数 ============

/**
 * generateAudioAgent 节点函数
 *
 * 为小说章节生成音频
 *
 * @param state - 当前状态
 * @param config - 生成配置
 * @returns 更新后的状态
 */
export async function generateAudioAgent(
  state: VideoState,
  config: TTSGenerateConfig = {}
): Promise<Partial<VideoState>> {
  // 1. 验证输入
  if (!state.novel?.chapters || state.novel.chapters.length === 0) {
    return {
      error: {
        type: 'ValidationError',
        message: 'chapters 数据缺失',
        step: 'audio',
        retryable: false,
      },
    };
  }

  try {
    // 2. 配置参数
    const concurrency = config.concurrency || DEFAULT_CONCURRENCY;
    const skipExisting = config.skipExisting || false;

    // 3. 获取 TTS 配置
    const voice = state.config.tts?.voice || 'zh-CN-XiaoxiaoNeural';
    const rate = state.config.tts?.rate || 1.0;

    // 4. 准备章节输入
    const chaptersInput = state.novel.chapters.map(chapter => ({
      number: chapter.chapterNumber,
      content: chapter.content || '',
    }));

    // 5. 过滤掉内容为空的章节
    const validChapters = chaptersInput.filter(ch => ch.content.trim().length > 0);

    if (validChapters.length === 0) {
      return {
        error: {
          type: 'ValidationError',
          message: '没有有效的内容可以生成音频',
          step: 'audio',
          retryable: false,
        },
      };
    }

    // 6. 批量生成音频（使用 TTS 工具）
    const synthesisResults = await synthesizeBatchChapters({
      chapters: validChapters,
      config: {
        voice,
        rate,
      },
      concurrency,
    });

    // 7. 转换为 AudioTrack 格式
    const audioTracks: AudioTrack[] = synthesisResults.map(result => ({
      chapterNumber: result.chapterNumber,
      url: result.url,
      duration: result.duration,
      voice: result.voice || voice,
    }));

    // 8. 按章节编号排序
    audioTracks.sort((a, b) => a.chapterNumber - b.chapterNumber);

    // 9. 计算总时长
    const totalDuration = audioTracks.reduce((sum, track) => sum + track.duration, 0);

    // 10. 返回更新后的状态
    return {
      video: {
        audioTracks,
        chapterVideos: undefined,
        fullVideoUrl: undefined,
        fullVideoDuration: totalDuration,
      },
      progress: {
        currentStep: 'audio',
        stepProgress: 100,
        overallProgress: AUDIO_OVERALL_PROGRESS,
        message: `完成 ${audioTracks.length} 章配音生成（总时长 ${Math.round(totalDuration / 60)} 分钟）`,
      },
    };
  } catch (error) {
    return {
      error: {
        type: 'ExecutionError',
        message: `generateAudioAgent 执行失败: ${error instanceof Error ? error.message : String(error)}`,
        step: 'audio',
        retryable: true,
      },
    };
  }
}

// ============ 导出工具函数 ============

/**
 * 估算音频生成总时间
 */
export function estimateAudioGenerationTime(
  chapterCount: number,
  concurrency: number = DEFAULT_CONCURRENCY
): number {
  const batches = Math.ceil(chapterCount / concurrency);
  const timePerBatch = 20000; // 每批 20 秒（估算）
  return batches * timePerBatch;
}

/**
 * 计算音频总时长
 */
export function calculateTotalDuration(chapters: Array<{ content: string }>, rate: number = 1.0): number {
  return chapters.reduce((sum, chapter) => {
    return sum + estimateDuration(chapter.content, rate);
  }, 0);
}

/**
 * 验证音频轨道
 */
export function validateAudioTrack(track: AudioTrack): { valid: boolean; error?: string } {
  if (!track.url || track.url.trim().length === 0) {
    return { valid: false, error: '音频 URL 不能为空' };
  }

  if (track.duration <= 0) {
    return { valid: false, error: '音频时长必须大于 0' };
  }

  if (!track.voice || track.voice.trim().length === 0) {
    return { valid: false, error: '音色不能为空' };
  }

  return { valid: true };
}
