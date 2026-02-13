/**
 * validateConfigAgent - 配置验证 Agent
 *
 * 功能：
 * - 验证必需配置项（userId）
 * - 设置默认值（novel、storyboard、video、tts）
 * - 验证配置值的有效性
 * - 返回更新后的状态
 */

import { VideoStateAnnotation, type VideoState } from '../state';
import { DEFAULT_CONFIG } from '../index';

// ============ 类型定义 ============

/**
 * 验证错误
 */
export interface ValidationError {
  field: string;
  message: string;
  value: unknown;
}

/**
 * 验证结果
 */
export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

// ============ 常量定义 ============

/**
 * chapterCount 有效范围
 */
const CHAPTER_COUNT_MIN = 1;
const CHAPTER_COUNT_MAX = 100;

/**
 * TTS rate 有效范围
 */
const TTS_RATE_MIN = 0.5;
const TTS_RATE_MAX = 2.0;

/**
 * 有效的 TTS 音色 ID 模式
 */
const TTS_VOICE_PATTERN = /^zh-CN-(Xiao|Yun)[a-z]+Neural$/;

/**
 * 有效的宽高比
 */
const VALID_ASPECT_RATIOS = ['16:9', '9:16', '4:3', '1:1'] as const;

/**
 * 有效的镜头密度
 */
const VALID_SHOT_DENSITIES = ['sparse', 'medium', 'dense'] as const;

/**
 * 有效的分辨率
 */
const VALID_RESOLUTIONS = ['720p', '1080p', '4k'] as const;

/**
 * 有效的视频格式
 */
const VALID_FORMATS = ['mp4', 'webm', 'mov'] as const;

/**
 * 有效的帧率
 */
const VALID_FPS = [24, 25, 30, 50, 60] as const;

/**
 * 有效的工作流模式
 */
const VALID_MODES = ['full', 'incremental'] as const;

// ============ 验证函数 ============

/**
 * 验证 userId
 */
function validateUserId(userId: string): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!userId || typeof userId !== 'string' || userId.trim().length === 0) {
    errors.push({
      field: 'userId',
      message: 'userId 是必需的，且不能为空字符串',
      value: userId,
    });
  }

  return errors;
}

/**
 * 验证小说配置
 */
function validateNovelConfig(novel?: VideoState['config']['novel']): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!novel) {
    return errors;
  }

  // 验证 chapterCount
  if (novel.chapterCount !== undefined) {
    if (novel.chapterCount < CHAPTER_COUNT_MIN || novel.chapterCount > CHAPTER_COUNT_MAX) {
      errors.push({
        field: 'novel.chapterCount',
        message: `chapterCount 必须在 ${CHAPTER_COUNT_MIN}-${CHAPTER_COUNT_MAX} 之间`,
        value: novel.chapterCount,
      });
    }
  }

  return errors;
}

/**
 * 验证分镜配置
 */
function validateStoryboardConfig(storyboard?: VideoState['config']['storyboard']): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!storyboard) {
    return errors;
  }

  // 验证 aspectRatio
  if (storyboard.aspectRatio && !VALID_ASPECT_RATIOS.includes(storyboard.aspectRatio)) {
    errors.push({
      field: 'storyboard.aspectRatio',
      message: `aspectRatio 必须是以下之一: ${VALID_ASPECT_RATIOS.join(', ')}`,
      value: storyboard.aspectRatio,
    });
  }

  // 验证 shotDensity
  if (storyboard.shotDensity && !VALID_SHOT_DENSITIES.includes(storyboard.shotDensity)) {
    errors.push({
      field: 'storyboard.shotDensity',
      message: `shotDensity 必须是以下之一: ${VALID_SHOT_DENSITIES.join(', ')}`,
      value: storyboard.shotDensity,
    });
  }

  // 验证 visualStyle
  if (storyboard.visualStyle !== undefined && storyboard.visualStyle.trim().length === 0) {
    errors.push({
      field: 'storyboard.visualStyle',
      message: 'visualStyle 不能为空字符串',
      value: storyboard.visualStyle,
    });
  }

  return errors;
}

/**
 * 验证视频配置
 */
function validateVideoConfig(video?: VideoState['config']['video']): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!video) {
    return errors;
  }

  // 验证 resolution
  if (video.resolution && !VALID_RESOLUTIONS.includes(video.resolution)) {
    errors.push({
      field: 'video.resolution',
      message: `resolution 必须是以下之一: ${VALID_RESOLUTIONS.join(', ')}`,
      value: video.resolution,
    });
  }

  // 验证 fps
  if (video.fps !== undefined && !VALID_FPS.includes(video.fps as (typeof VALID_FPS)[number])) {
    errors.push({
      field: 'video.fps',
      message: `fps 必须是以下之一: ${VALID_FPS.join(', ')}`,
      value: video.fps,
    });
  }

  // 验证 format
  if (video.format && !VALID_FORMATS.includes(video.format)) {
    errors.push({
      field: 'video.format',
      message: `format 必须是以下之一: ${VALID_FORMATS.join(', ')}`,
      value: video.format,
    });
  }

  return errors;
}

/**
 * 验证 TTS 配置
 */
function validateTTSConfig(tts?: VideoState['config']['tts']): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!tts) {
    return errors;
  }

  // 验证 voice
  if (tts.voice && !TTS_VOICE_PATTERN.test(tts.voice)) {
    errors.push({
      field: 'tts.voice',
      message: `voice 必须是有效的中文音色 ID (格式: zh-CN-XiaoNeural 或 zh-CN-YunNeural)`,
      value: tts.voice,
    });
  }

  // 验证 rate
  if (tts.rate !== undefined) {
    if (tts.rate < TTS_RATE_MIN || tts.rate > TTS_RATE_MAX) {
      errors.push({
        field: 'tts.rate',
        message: `rate 必须在 ${TTS_RATE_MIN}-${TTS_RATE_MAX} 之间`,
        value: tts.rate,
      });
    }
  }

  return errors;
}

/**
 * 验证工作流模式
 */
function validateWorkflowMode(mode?: VideoState['config']['mode']): ValidationError[] {
  const errors: ValidationError[] = [];

  if (mode && !VALID_MODES.includes(mode)) {
    errors.push({
      field: 'mode',
      message: `mode 必须是以下之一: ${VALID_MODES.join(', ')}`,
      value: mode,
    });
  }

  return errors;
}

/**
 * 验证完整配置
 */
function validateConfig(config: VideoState['config']): ValidationResult {
  const errors: ValidationError[] = [];

  // 验证 userId
  errors.push(...validateUserId(config.userId));

  // 验证工作流模式
  errors.push(...validateWorkflowMode(config.mode));

  // 验证小说配置
  errors.push(...validateNovelConfig(config.novel));

  // 验证分镜配置
  errors.push(...validateStoryboardConfig(config.storyboard));

  // 验证视频配置
  errors.push(...validateVideoConfig(config.video));

  // 验证 TTS 配置
  errors.push(...validateTTSConfig(config.tts));

  return {
    valid: errors.length === 0,
    errors,
  };
}

// ============ 默认值设置函数 ============

/**
 * 设置小说配置默认值
 */
function setNovelDefaults(novel?: VideoState['config']['novel']): VideoState['config']['novel'] {
  return {
    title: novel?.title || '',
    genre: novel?.genre || '',
    theme: novel?.theme || '',
    chapterCount: novel?.chapterCount ?? DEFAULT_CONFIG.novel.chapterCount,
  };
}

/**
 * 设置分镜配置默认值
 */
function setStoryboardDefaults(storyboard?: VideoState['config']['storyboard']): VideoState['config']['storyboard'] {
  return {
    visualStyle: storyboard?.visualStyle || '电影感',
    aspectRatio: storyboard?.aspectRatio || DEFAULT_CONFIG.storyboard.aspectRatio,
    shotDensity: storyboard?.shotDensity || DEFAULT_CONFIG.storyboard.shotDensity,
  };
}

/**
 * 设置视频配置默认值
 */
function setVideoDefaults(video?: VideoState['config']['video']): VideoState['config']['video'] {
  return {
    resolution: video?.resolution || DEFAULT_CONFIG.video.resolution,
    fps: video?.fps || DEFAULT_CONFIG.video.fps,
    format: video?.format || DEFAULT_CONFIG.video.format,
    useVeo: video?.useVeo ?? DEFAULT_CONFIG.video.useVeo,
    enableMerge: video?.enableMerge ?? DEFAULT_CONFIG.video.enableMerge,
    aspectRatio: video?.aspectRatio,
  };
}

/**
 * 设置 TTS 配置默认值
 */
function setTTSDefaults(tts?: VideoState['config']['tts']): VideoState['config']['tts'] {
  return {
    voice: tts?.voice || DEFAULT_CONFIG.tts.voice,
    rate: tts?.rate ?? DEFAULT_CONFIG.tts.rate,
  };
}

/**
 * 设置工作流模式默认值
 */
function setModeDefaults(mode?: VideoState['config']['mode']): VideoState['config']['mode'] {
  return mode || 'full';
}

/**
 * 设置 existingData 默认值
 */
function setExistingDataDefaults(existingData?: VideoState['config']['existingData']): VideoState['config']['existingData'] {
  if (!existingData) {
    return undefined;
  }

  return {
    novelId: existingData.novelId,
    storyboardId: existingData.storyboardId,
    skipSteps: existingData.skipSteps || [],
  };
}

// ============ 主函数 ============

/**
 * validateConfigAgent 节点函数
 *
 * 验证配置并设置默认值，返回更新后的状态
 *
 * @param state - 当前状态
 * @returns 更新后的状态
 */
export async function validateConfigAgent(
  state: VideoState
): Promise<Partial<VideoState>> {
  // 1. 验证配置
  const validation = validateConfig(state.config);

  if (!validation.valid) {
    // 收集所有错误信息
    const errorMessages = validation.errors.map(e => `[${e.field}] ${e.message}`).join('\n');

    return {
      error: {
        type: 'ValidationError',
        message: `配置验证失败:\n${errorMessages}`,
        step: 'validate_config',
        retryable: false,
      },
    };
  }

  // 2. 设置默认值
  const validatedConfig = {
    userId: state.config.userId,
    mode: setModeDefaults(state.config.mode),
    existingData: setExistingDataDefaults(state.config.existingData),
    novel: setNovelDefaults(state.config.novel),
    storyboard: setStoryboardDefaults(state.config.storyboard),
    video: setVideoDefaults(state.config.video),
    tts: setTTSDefaults(state.config.tts),
  };

  // 3. 返回更新后的状态
  return {
    config: validatedConfig,
    progress: {
      currentStep: 'validate_config',
      stepProgress: 100,
      overallProgress: 5,
      message: '配置验证完成',
    },
  };
}

// ============ 导出工具函数 ============

/**
 * 验证配置并抛出错误（如果无效）
 *
 * @param config - 待验证的配置
 * @throws {Error} 如果配置无效
 */
export function validateConfigOrThrow(config: VideoState['config']): void {
  const validation = validateConfig(config);

  if (!validation.valid) {
    const errorMessages = validation.errors.map(e => `[${e.field}] ${e.message}`).join('\n');
    throw new Error(`配置验证失败:\n${errorMessages}`);
  }
}

/**
 * 获取默认配置
 *
 * @returns 默认配置对象
 */
export function getDefaultConfig(): Partial<VideoState['config']> {
  return {
    mode: 'full',
    novel: setNovelDefaults(),
    storyboard: setStoryboardDefaults(),
    video: setVideoDefaults(),
    tts: setTTSDefaults(),
  };
}
