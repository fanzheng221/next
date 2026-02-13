/**
 * 工作流类型定义
 */

import type { Outline, Chapter, Character } from '@/types/novel'
import type { Shot } from '@/types/storyboard'

// ============ 工作流状态 ============

export type WorkflowStatus = 'idle' | 'running' | 'paused' | 'completed' | 'failed' | 'cancelled'

export enum WorkflowStep {
  IDLE = 'idle',
  GENERATE_OUTLINE = 'generate_outline',
  GENERATE_CHARACTERS = 'generate_characters',
  GENERATE_CHAPTERS = 'generate_chapters',
  ANALYZE_SCENES = 'analyze_scenes',
  GENERATE_SHOTS = 'generate_shots',
  GENERATE_IMAGES = 'generate_images',
  GENERATE_AUDIO = 'generate_audio',
  COMPOSE_VIDEO = 'compose_video',
  COMPLETE = 'complete',
}

// ============ 进度信息 ============

export interface WorkflowProgress {
  currentStep: string
  currentStepIndex: number
  totalSteps: number
  stepProgress: number // 0-100
  overallProgress: number // 0-100（加权计算）
  message: string
}

// ============ 配置信息 ============

/**
 * 工作流引擎类型
 */
export type WorkflowEngine = 'legacy' | 'langgraph';

export interface WorkflowConfig {
  /** 工作流引擎选择 */
  engine?: WorkflowEngine;
  // 工作流模式
  mode?: 'full' | 'incremental'

  // 已有数据引用（增量模式）
  existingData?: {
    novelId?: string
    storyboardId?: string
    skipSteps?: string[]
  }

  // 用户ID
  userId: string

  // 小说配置
  novel?: {
    title: string
    genre: string
    theme: string
    chapterCount: number
  }

  // 分镜配置
  storyboard?: {
    visualStyle: string
    aspectRatio: '16:9' | '9:16' | '4:3' | '1:1'
    shotDensity: 'sparse' | 'medium' | 'dense'
  }

  // 视频配置
  video?: {
    resolution: '720p' | '1080p' | '4k'
    fps: number
    format: 'mp4' | 'webm' | 'mov'
    // ✅ Veo 配置
    useVeo?: boolean // 是否使用 Veo 3.1 生成视频
    aspectRatio?: '16:9' | '9:16' // 宽高比
    enableMerge?: boolean // 是否合并分章视频
  }

  // 语音配置
  tts?: {
    voice?: string
    rate?: number
  }
}

// ============ 结果数据 ============

export interface WorkflowResult {
  novel?: {
    outline: Outline
    chapters: Chapter[]
    characters: Character[]
  }
  storyboard?: {
    scenes: Array<{
      id: string
      chapterNumber?: number
      description: string
      location: string
      timeOfDay: string
      mood: string
      characters: string[]
      suggestedShots: number
    }>
    shots: Shot[]
  }
  video?: {
    outputPath?: string
    duration?: number
    url?: string // 视频最终 URL
    audioTracks?: Array<{ // 音频轨道列表
      chapterNumber: number
      url: string
      duration: number
    }>
    // ✅ 分章视频（Veo 生成）
    chapterVideos?: Array<{
      chapterNumber: number
      url: string
      duration: number
      shotCount: number
      generatedAt: Date
    }>
    // ✅ 完整视频（合并后）
    fullVideoUrl?: string
    fullVideoDuration?: number
    // ✅ 视频生成配置
    config?: {
      useVeo: boolean // 是否使用 Veo 生成
      resolution: '720p' | '1080p' | '4k'
      aspectRatio: '16:9' | '9:16'
      enableMerge: boolean // 是否合并分章视频
    }
  }
  novelId?: string
  storyboardId?: string
}

// ============ 检查点数据 ============

export interface WorkflowCheckpoint {
  version: string
  timestamp: number
  config: WorkflowConfig
  currentStep: string
  completedSteps: string[]
  result: Partial<WorkflowResult>
  // 额外的状态数据
  currentChapterIndex?: number
  currentSceneIndex?: number
  currentShotIndex?: number
}

// ============ 进度回调 ============

export type ProgressCallback = (progress: WorkflowProgress, result?: Partial<WorkflowResult>) => void

// ============ 步骤权重配置 ============

export interface StepWeight {
  step: WorkflowStep
  weight: number // 0-100
  estimatedTime: string
}

// 默认步骤权重（根据实际耗时调整）
export const DEFAULT_STEP_WEIGHTS: StepWeight[] = [
  { step: WorkflowStep.GENERATE_OUTLINE, weight: 5, estimatedTime: '1-2分钟' },
  { step: WorkflowStep.GENERATE_CHARACTERS, weight: 5, estimatedTime: '1-2分钟' },
  { step: WorkflowStep.GENERATE_CHAPTERS, weight: 40, estimatedTime: '10-20分钟' },
  { step: WorkflowStep.ANALYZE_SCENES, weight: 10, estimatedTime: '2-3分钟' },
  { step: WorkflowStep.GENERATE_SHOTS, weight: 5, estimatedTime: '1-2分钟' },
  { step: WorkflowStep.GENERATE_IMAGES, weight: 25, estimatedTime: '5-15分钟' },
  { step: WorkflowStep.GENERATE_AUDIO, weight: 5, estimatedTime: '3-5分钟' },
  { step: WorkflowStep.COMPOSE_VIDEO, weight: 5, estimatedTime: '2-5分钟' },
]

// ============ 错误类型 ============

export enum WorkflowErrorType {
  VALIDATION_ERROR = 'validation_error', // 参数验证错误（不可重试）
  AUTH_ERROR = 'auth_error', // 认证错误（不可重试）
  RATE_LIMIT_ERROR = 'rate_limit_error', // API限流（可重试，需等待）
  NETWORK_ERROR = 'network_error', // 网络错误（可重试）
  AI_SERVICE_ERROR = 'ai_service_error', // AI服务错误（可重试）
  DATABASE_ERROR = 'database_error', // 数据库错误（可重试）
  UNKNOWN_ERROR = 'unknown_error', // 未知错误（可重试）
}

export interface WorkflowError {
  type: WorkflowErrorType
  message: string
  step: string
  retryable: boolean
  retryAfter?: number // 重试延迟（秒）
  originalError?: Error
}

// ============ SSE 事件类型 ============

export interface SSEEvent {
  type: 'progress' | 'result' | 'error' | 'complete'
  data: {
    executionId: string
    progress?: WorkflowProgress
    result?: Partial<WorkflowResult>
    error?: WorkflowError
    status?: WorkflowStatus
  }
}
