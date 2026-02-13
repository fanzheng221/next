/**
 * TTS（语音合成）工具函数
 *
 * 封装 Edge TTS 服务，为 LangGraph Agent 提供语音合成能力
 */

import { ttsService, type TTSConfig, CHINESE_VOICES } from '@/lib/tts';
import type { AudioTrack } from '../state';

// ============ 类型定义 ============

/**
 * 章节音频合成输入
 */
export interface SynthesizeChapterInput {
  /** 章节编号 */
  chapterNumber: number;
  /** 章节文本内容 */
  text: string;
  /** TTS 配置 */
  config?: TTSConfig;
  /** 输出文件名（可选） */
  filename?: string;
}

/**
 * 章节音频合成输出
 */
export type SynthesizeChapterOutput = AudioTrack

/**
 * 批量章节音频合成输入
 */
export interface SynthesizeBatchChaptersInput {
  /** 章节列表 */
  chapters: Array<{
    number: number;
    content: string;
  }>;
  /** TTS 配置 */
  config?: TTSConfig;
  /** 并发数量（默认 3） */
  concurrency?: number;
}

/**
 * 音频合并到视频输入
 */
export interface MergeAudioToVideoInput {
  /** 视频 URL */
  videoUrl: string;
  /** 音频 URL */
  audioUrl: string;
  /** 输出文件名（可选） */
  outputFilename?: string;
  /** 无法合成时的兜底时长（秒） */
  fallbackDuration?: number;
}

/**
 * 音频合并到视频输出
 */
export interface MergeAudioToVideoOutput {
  /** 合并后的视频 URL */
  url: string;
  /** 视频时长 */
  duration: number;
}

// ============ 常量定义 ============

/**
 * 默认 TTS 配置
 */
export const DEFAULT_TTS_CONFIG: TTSConfig = {
  voice: 'zh-CN-XiaoxiaoNeural',
  rate: 1.0,
  pitch: 1.0,
  volume: 100,
};

/**
 * 音色 ID 列表
 */
export const AVAILABLE_VOICE_IDS = CHINESE_VOICES.map(v => v.id);

/**
 * 最小语速
 */
export const MIN_RATE = 0.5;

/**
 * 最大语速
 */
export const MAX_RATE = 2.0;

/**
 * 最小音调
 */
export const MIN_PITCH = 0.5;

/**
 * 最大音调
 */
export const MAX_PITCH = 2.0;

/**
 * 最小音量
 */
export const MIN_VOLUME = 0;

/**
 * 最大音量
 */
export const MAX_VOLUME = 100;

// ============ 工具函数 ============

/**
 * 验证 TTS 配置
 */
export function validateTTSConfig(config: TTSConfig): { valid: boolean; error?: string } {
  // 验证音色
  if (config.voice && !AVAILABLE_VOICE_IDS.includes(config.voice)) {
    return {
      valid: false,
      error: `音色 ${config.voice} 不可用。可用音色：${AVAILABLE_VOICE_IDS.join(', ')}`,
    };
  }

  // 验证语速
  if (config.rate !== undefined) {
    if (config.rate < MIN_RATE || config.rate > MAX_RATE) {
      return {
        valid: false,
        error: `语速必须在 ${MIN_RATE} 到 ${MAX_RATE} 之间`,
      };
    }
  }

  // 验证音调
  if (config.pitch !== undefined) {
    if (config.pitch < MIN_PITCH || config.pitch > MAX_PITCH) {
      return {
        valid: false,
        error: `音调必须在 ${MIN_PITCH} 到 ${MAX_PITCH} 之间`,
      };
    }
  }

  // 验证音量
  if (config.volume !== undefined) {
    if (config.volume < MIN_VOLUME || config.volume > MAX_VOLUME) {
      return {
        valid: false,
        error: `音量必须在 ${MIN_VOLUME} 到 ${MAX_VOLUME} 之间`,
      };
    }
  }

  return { valid: true };
}

/**
 * 为单个章节合成音频
 *
 * @param input - 合成输入参数
 * @returns 音频轨道信息
 */
export async function synthesizeChapter(
  input: SynthesizeChapterInput
): Promise<SynthesizeChapterOutput> {
  const { chapterNumber, text, config: userConfig, filename } = input;

  // 验证输入
  if (!text || text.trim().length === 0) {
    throw new Error('章节文本不能为空');
  }

  // 合并默认配置
  const config = { ...DEFAULT_TTS_CONFIG, ...userConfig };

  // 验证配置
  const validation = validateTTSConfig(config);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  // 估算时长
  const estimatedDuration = ttsService.estimateDuration(text, config.rate);

  // 调用 TTS 服务
  const result = await ttsService.synthesize(text, config);

  if (!result.success) {
    throw new Error(`语音合成失败: ${result.error}`);
  }

  return {
    chapterNumber,
    url: result.url!,
    duration: result.duration || estimatedDuration,
    voice: config.voice,
  };
}

/**
 * 批量合成多个章节的音频
 *
 * @param input - 批量合成输入参数
 * @returns 音频轨道列表
 */
export async function synthesizeBatchChapters(
  input: SynthesizeBatchChaptersInput
): Promise<SynthesizeChapterOutput[]> {
  const { chapters, config, concurrency = 3 } = input;

  if (!chapters || chapters.length === 0) {
    return [];
  }

  // 验证所有章节
  const invalidChapters = chapters.filter(ch => !ch.content || ch.content.trim().length === 0);
  if (invalidChapters.length > 0) {
    throw new Error(`章节 ${invalidChapters.map(ch => ch.number).join(', ')} 的文本为空`);
  }

  // 验证配置
  if (config) {
    const validation = validateTTSConfig(config);
    if (!validation.valid) {
      throw new Error(validation.error);
    }
  }

  // 分批处理（控制并发数）
  const results: SynthesizeChapterOutput[] = [];
  const batches = [];

  for (let i = 0; i < chapters.length; i += concurrency) {
    batches.push(chapters.slice(i, i + concurrency));
  }

  // 逐批处理
  for (const batch of batches) {
    const batchResults = await Promise.all(
      batch.map(chapter =>
        synthesizeChapter({
          chapterNumber: chapter.number,
          text: chapter.content,
          config,
        })
      )
    );
    results.push(...batchResults);
  }

  // 按章节编号排序
  results.sort((a, b) => a.chapterNumber - b.chapterNumber);

  return results;
}

/**
 * 将音频合并到视频
 *
 * 使用 FFmpeg 将音频轨道添加到视频中
 *
 * @param input - 合并输入参数
 * @returns 合并后的视频信息
 */
export async function mergeAudioToVideo(
  input: MergeAudioToVideoInput
): Promise<MergeAudioToVideoOutput> {
  const { videoUrl, audioUrl, outputFilename, fallbackDuration = 0 } = input;

  // 使用 FFmpeg composeTimeline 添加音频轨道
  const { composeTimeline, getVideoInfo, checkFFmpegAvailable, checkFFprobeAvailable } = await import('@/lib/ffmpeg');
  const fs = await import('fs/promises');
  const path = await import('path');

  const isRemoteUrl = (url: string) => /^https?:\/\//i.test(url);

  // 转换相对路径为绝对路径
  const publicDir = path.join(process.cwd(), 'public');
  const videoPath = videoUrl.startsWith('/') ? path.join(publicDir, videoUrl) : videoUrl;
  const audioPath = audioUrl.startsWith('/') ? path.join(publicDir, audioUrl) : audioUrl;
  const outputPath = outputFilename
    ? path.join(publicDir, 'generated-videos', outputFilename)
    : path.join(publicDir, 'generated-videos', `merged-${Date.now()}.mp4`);

  const copyVideoAsFallback = async (): Promise<MergeAudioToVideoOutput> => {
    if (!isRemoteUrl(videoUrl)) {
      try {
        await fs.mkdir(path.dirname(outputPath), { recursive: true });
        await fs.copyFile(videoPath, outputPath);
        const relativePath = outputPath.replace(publicDir, '').replace(/\\/g, '/');
        return {
          url: relativePath.startsWith('/') ? relativePath : `/${relativePath}`,
          duration: fallbackDuration,
        };
      } catch (error) {
        console.warn('mergeAudioToVideo fallback copy failed, use source url:', error);
      }
    }

    return {
      url: videoUrl,
      duration: fallbackDuration,
    };
  };

  const [ffmpegAvailable, ffprobeAvailable] = await Promise.all([
    checkFFmpegAvailable(),
    checkFFprobeAvailable(),
  ]);

  const isLocalSource = !isRemoteUrl(videoUrl) && !isRemoteUrl(audioUrl);
  if (!ffmpegAvailable || !ffprobeAvailable || !isLocalSource) {
    return copyVideoAsFallback();
  }

  let videoInfo: Awaited<ReturnType<typeof getVideoInfo>>;
  try {
    // 获取视频信息以确定时长
    videoInfo = await getVideoInfo(videoPath);
  } catch (error) {
    console.warn('mergeAudioToVideo fallback due to getVideoInfo failure:', error);
    return copyVideoAsFallback();
  }

  // 构建时间轴剪辑和音频轨道
  const videoClips = [
    {
      type: 'video' as const,
      source: videoPath,
      startTime: 0,
      duration: videoInfo.duration || 10,
    },
  ];

  const audioTracks = [
    {
      source: audioPath,
      startTime: 0,
      duration: videoInfo.duration || 10, // 使用视频时长
    },
  ];

  try {
    // 调用 composeTimeline
    await composeTimeline(videoClips, audioTracks, outputPath);
  } catch (error) {
    console.warn('mergeAudioToVideo fallback due to composeTimeline failure:', error);
    return copyVideoAsFallback();
  }

  // 返回相对路径
  const relativePath = outputPath.replace(publicDir, '');

  return {
    url: relativePath.replace(/\\/g, '/'),
    duration: videoInfo.duration || 0,
  };
}

/**
 * 获取可用的中文音色列表
 */
export function getAvailableVoices() {
  return CHINESE_VOICES;
}

/**
 * 估算音频时长（秒）
 *
 * @param text - 文本内容
 * @param rate - 语速
 * @returns 估算的时长（秒）
 */
export function estimateDuration(text: string, rate: number = 1.0): number {
  return ttsService.estimateDuration(text, rate);
}

// ============ 辅助类型导入 ============

// 重新导出类型以便外部使用
export type { TTSConfig, TTSResult, EdgeVoice } from '@/lib/tts';
