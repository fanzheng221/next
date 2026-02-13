/**
 * 视频合成工具函数 (纯函数)
 *
 * 处理音频生成、视频合成等
 */

import { ttsService, videoCompositionService } from '../../../media';

/**
 * 类型定义
 */
export interface GenerateAudioInput {
  text: string;
  voice?: string;
  rate?: number;
  pitch?: number;
  volume?: number;
}

export interface AudioTrack {
  url: string;
  duration: number;
  format: string;
}

export interface ComposeVideoInput {
  shots: Array<{
    imageUrl: string;
    duration: number;
  }>;
  audioTracks: AudioTrack[];
  outputFormat?: 'mp4' | 'webm';
  resolution?: '720p' | '1080p' | '4k';
  fps?: number;
}

/**
 * 纯函数: 生成音频
 */
export async function generateAudio(input: GenerateAudioInput): Promise<AudioTrack> {
  // 调用 TTS 服务
  const audioResult = await ttsService.synthesize(input.text, {
    voice: input.voice || 'zh-CN-XiaoxiaoNeural',
    rate: input.rate || 0,
    pitch: input.pitch || 0,
    volume: input.volume || 0,
  });

  if (!audioResult.success || !audioResult.url) {
    throw new Error(audioResult.error || 'Failed to generate audio');
  }

  // 估算时长 (中文平均语速: 220字/分钟)
  const duration = audioResult.duration || Math.ceil((input.text.length / 220) * 60);

  return {
    url: audioResult.url,
    duration,
    format: 'mp3',
  };
}

/**
 * 纯函数: 批量生成音频
 */
export async function generateChapterAudios(
  chapters: Array<{
    number: number;
    title: string;
    content: string;
  }>,
  config?: {
    voice?: string;
  }
): Promise<Array<AudioTrack & { chapterNumber: number }>> {
  const audioTracks: Array<AudioTrack & { chapterNumber: number }> = [];

  for (const chapter of chapters) {
    const audio = await generateAudio({
      text: chapter.content,
      voice: config?.voice,
    });

    audioTracks.push({
      ...audio,
      chapterNumber: chapter.number,
    });
  }

  return audioTracks;
}

/**
 * 纯函数: 合成视频
 */
export async function composeVideo(
  input: ComposeVideoInput
): Promise<{ url: string; duration: number }> {
  // 计算总时长
  const totalDuration = input.shots.reduce((sum, shot) => sum + shot.duration, 0);

  // 创建时间轴
  const timelineId = `video-${Date.now()}`;
  videoCompositionService.createTimeline(timelineId);

  // 添加视频剪辑（图片）
  let currentTime = 0;
  for (const shot of input.shots) {
    videoCompositionService.addVideoClip(timelineId, {
      id: `shot-${currentTime}`,
      path: shot.imageUrl,
      duration: shot.duration,
    });
    currentTime += shot.duration;
  }

  // 添加音频轨道
  currentTime = 0;
  for (const audio of input.audioTracks) {
    videoCompositionService.addAudioTrack(timelineId, {
      id: `audio-${currentTime}`,
      path: audio.url,
      duration: audio.duration,
    });
    currentTime += audio.duration;
  }

  // 导出视频
  const result = await videoCompositionService.export(timelineId, {
    format: input.outputFormat || 'mp4',
    quality: 'high',
    outputPath: `/tmp/video-${Date.now()}.${input.outputFormat || 'mp4'}`,
  });

  return {
    url: result.outputPath,
    duration: totalDuration,
  };
}

/**
 * 纯函数: 完整视频生成流程
 */
export async function generateVideo(
  shots: Array<{
    imageUrl: string;
    duration: number;
  }>,
  chapters: Array<{
    number: number;
    title: string;
    content: string;
  }>,
  config?: {
    resolution?: '720p' | '1080p' | '4k';
    voice?: string;
  }
): Promise<{ url: string; duration: number }> {
  // 生成音频
  const audioTracks = await generateChapterAudios(chapters, {
    voice: config?.voice,
  });

  // 合成视频
  return await composeVideo({
    shots,
    audioTracks,
    ...config,
  });
}
