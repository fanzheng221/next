/**
 * LangGraph 状态定义
 *
 * 定义视频生成工作流的全局状态，使用 Annotation 模式
 * 支持自动状态合并、检查点恢复和流式输出
 */

import { Annotation } from '@langchain/langgraph';

// ============ 类型导入 ============

import type { Outline, Chapter, Character } from '@/types/novel';
import type { Shot, Scene } from '@/types/storyboard';

// ============ 工作流配置类型 ============

/**
 * 工作流模式
 */
export type WorkflowMode = 'full' | 'incremental';

/**
 * 宽高比选项
 */
export type AspectRatio = '16:9' | '9:16' | '4:3' | '1:1';

/**
 * 镜头密度
 */
export type ShotDensity = 'sparse' | 'medium' | 'dense';

/**
 * 分辨率
 */
export type Resolution = '720p' | '1080p' | '4k';

/**
 * 视频格式
 */
export type VideoFormat = 'mp4' | 'webm' | 'mov';

/**
 * 小说配置
 */
export interface NovelConfig {
  title: string;
  genre: string;
  theme: string;
  chapterCount: number;
}

/**
 * 分镜配置
 */
export interface StoryboardConfig {
  visualStyle: string;
  aspectRatio: AspectRatio;
  shotDensity: ShotDensity;
}

/**
 * 视频配置
 */
export interface VideoConfig {
  resolution: Resolution;
  fps: number;
  format: VideoFormat;
  // Veo 配置
  useVeo?: boolean;
  aspectRatio?: AspectRatio;
  enableMerge?: boolean;
}

/**
 * TTS 配置
 */
export interface TTSConfig {
  voice?: string;
  rate?: number;
}

/**
 * 已有数据引用（增量模式）
 */
export interface ExistingData {
  novelId?: string;
  storyboardId?: string;
  skipSteps?: string[];
}

/**
 * 工作流完整配置
 */
export interface WorkflowConfigFull {
  mode?: WorkflowMode;
  existingData?: ExistingData;
  userId: string;
  novel?: NovelConfig;
  storyboard?: StoryboardConfig;
  video?: VideoConfig;
  tts?: TTSConfig;
}

// ============ 小说数据类型 ============

/**
 * 小说输出数据
 */
export interface NovelOutput {
  outline: Outline;
  characters: Character[];
  chapters: Chapter[];
}

// ============ 分镜数据类型 ============

/**
 * 分镜输出数据
 */
export interface StoryboardOutput {
  scenes: Scene[];
  shots: Shot[];
  script: string;
}

// ============ 视频数据类型 ============

/**
 * 音频轨道
 */
export interface AudioTrack {
  chapterNumber: number;
  url: string;
  duration: number;
  voice?: string;
}

/**
 * 章节视频
 */
export interface ChapterVideo {
  chapterNumber: number;
  url: string;
  duration: number;
  shotCount: number;
  generatedAt: Date;
}

/**
 * 视频输出数据
 */
export interface VideoOutput {
  audioTracks?: AudioTrack[];
  chapterVideos?: ChapterVideo[];
  fullVideoUrl?: string;
  fullVideoDuration?: number;
  url?: string;
  outputPath?: string;
  duration?: number;
  config?: {
    useVeo: boolean;
    resolution: Resolution;
    aspectRatio?: AspectRatio;
    enableMerge: boolean;
  };
}

// ============ 进度类型 ============

/**
 * 进度信息
 */
export interface ProgressInfo {
  currentStep: string;
  stepProgress: number; // 0-100
  overallProgress: number; // 0-100
  message: string;
}

/**
 * 错误信息
 */
export interface ErrorInfo {
  type: string;
  message: string;
  step: string;
  retryable: boolean;
  retryAfter?: number;
}

/**
 * 消息类型
 */
export type MessageRole = 'user' | 'assistant' | 'system';

export interface Message {
  role: MessageRole;
  content: string;
  timestamp?: number;
}

// ============ 状态注解定义 ============

/**
 * LangGraph 视频工作流状态注解
 *
 * 使用 Annotation.Root 创建根状态，所有代理共享此状态
 * 每个 Annotation 定义如何合并状态更新
 */
export const VideoStateAnnotation = Annotation.Root({
  // === 输入配置 ===
  /**
   * 工作流配置
   * 不允许部分更新，使用新的替换旧的
   */
  config: Annotation<WorkflowConfigFull>({
    reducer: (_current, next) => next ?? _current,
    default: () => ({
      userId: '',
    } as WorkflowConfigFull),
  }),

  // === 小说数据 ===
  /**
   * 小说生成结果
   * 深度合并：保留现有字段，只更新提供的字段
   */
  novel: Annotation<NovelOutput | null>({
    reducer: (current, next) => {
      if (!next) return current;
      if (!current) return next;
      // 深度合并
      return {
        outline: next.outline ?? current.outline,
        characters: next.characters ?? current.characters,
        chapters: next.chapters ?? current.chapters,
      };
    },
    default: () => null,
  }),

  // === 分镜数据 ===
  /**
   * 分镜生成结果
   * 深度合并
   */
  storyboard: Annotation<StoryboardOutput | null>({
    reducer: (current, next) => {
      if (!next) return current;
      if (!current) return next;
      // 深度合并
      return {
        scenes: next.scenes ?? current.scenes,
        shots: next.shots ?? current.shots,
        script: next.script ?? current.script,
      };
    },
    default: () => null,
  }),

  // === 视频数据 ===
  /**
   * 视频生成结果
   * 深度合并
   */
  video: Annotation<VideoOutput | null>({
    reducer: (current, next) => {
      if (!next) return current;
      if (!current) return next;
      // 深度合并
      return {
        ...current,
        ...next,
        audioTracks: next.audioTracks ?? current.audioTracks,
        chapterVideos: next.chapterVideos ?? current.chapterVideos,
      };
    },
    default: () => null,
  }),

  // === 消息历史（Agent 专用）===
  /**
   * 消息历史
   * 追加模式：新消息追加到数组末尾
   */
  messages: Annotation<Message[]>({
    reducer: (current, next) => [...current, ...next],
    default: () => [],
  }),

  // === 进度追踪 ===
  /**
   * 进度信息
   * 浅合并：新值覆盖旧值
   */
  progress: Annotation<ProgressInfo>({
    reducer: (current, next) => ({ ...current, ...next }),
    default: () => ({
      currentStep: 'idle',
      stepProgress: 0,
      overallProgress: 0,
      message: '准备开始',
    }),
  }),

  // === 错误状态 ===
  /**
   * 错误信息
   * 新值替换旧值（有新错误时）
   */
  error: Annotation<ErrorInfo | null>({
    reducer: (_current, next) => next ?? _current,
    default: () => null,
  }),
});

/**
 * 导出状态类型
 * 可以使用 typeof VideoStateAnnotation.State 获取完整类型
 */
export type VideoState = typeof VideoStateAnnotation.State;
