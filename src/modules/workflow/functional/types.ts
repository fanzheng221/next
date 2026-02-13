/**
 * Workflow Types (Pure Functional Architecture)
 *
 * This file contains all type definitions for the refactored functional workflow system.
 */

// ============ Workflow States (Pure Enum Pattern) ============

export type WorkflowState = 'idle' | 'running' | 'paused' | 'completed' | 'failed' | 'cancelled';

export type WorkflowAction = 'start' | 'pause' | 'resume' | 'complete' | 'fail' | 'cancel';

/**
 * Valid state transitions
 *
 * Example usage:
 * ```ts
 * const canTransition = isStateTransitionValid(currentState, 'pause')
 * ```
 */
export const STATE_TRANSITIONS: Record<
  WorkflowState,
  Partial<Record<WorkflowAction, WorkflowState>>
> = {
  idle: {
    start: 'running',
    cancel: 'cancelled',
  },
  running: {
    pause: 'paused',
    complete: 'completed',
    fail: 'failed',
    cancel: 'cancelled',
  },
  paused: {
    resume: 'running',
    cancel: 'cancelled',
    fail: 'failed',
  },
  failed: {
    resume: 'running',
    cancel: 'cancelled',
  },
  completed: {
    // Terminal state - no transitions
  },
  cancelled: {
    // Terminal state - no transitions
  },
} as const;

/**
 * Check if a state transition is valid
 *
 * @param currentState - Current workflow state
 * @param action - Action to perform
 * @returns Next state if valid, undefined otherwise
 */
export function getValidTransition(
  currentState: WorkflowState,
  action: WorkflowAction
): WorkflowState | undefined {
  return STATE_TRANSITIONS[currentState]?.[action];
}

/**
 * Check if a state transition is valid
 *
 * @param currentState - Current workflow state
 * @param action - Action to perform
 * @returns true if transition is valid
 */
export function isStateTransitionValid(
  currentState: WorkflowState,
  action: WorkflowAction
): boolean {
  return getValidTransition(currentState, action) !== undefined;
}

// ============ Step Types ============

export type StepType =
  | 'generate_outline'
  | 'generate_characters'
  | 'generate_chapters'
  | 'analyze_scenes'
  | 'generate_shots'
  | 'generate_images'
  | 'generate_audio'
  | 'compose_video';

/**
 * All steps in order (fixed for UI display)
 */
export const ALL_STEPS: readonly StepType[] = [
  'generate_outline',
  'generate_characters',
  'generate_chapters',
  'analyze_scenes',
  'generate_shots',
  'generate_images',
  'generate_audio',
  'compose_video',
] as const;

/**
 * Step display names (Chinese)
 */
export const STEP_NAMES: Record<StepType, string> = {
  generate_outline: '生成大纲',
  generate_characters: '生成人物',
  generate_chapters: '生成章节',
  analyze_scenes: '分析场景',
  generate_shots: '生成镜头',
  generate_images: '生成图像',
  generate_audio: '生成音频',
  compose_video: '合成视频',
} as const;

/**
 * Step weights for progress calculation
 */
export const STEP_WEIGHTS: Record<StepType, number> = {
  generate_outline: 5,
  generate_characters: 5,
  generate_chapters: 40,
  analyze_scenes: 10,
  generate_shots: 5,
  generate_images: 25,
  generate_audio: 5,
  compose_video: 5,
} as const;

/**
 * Get step display name
 */
export function getStepDisplayName(step: StepType): string {
  return STEP_NAMES[step];
}

/**
 * Get step weight
 */
export function getStepWeight(step: StepType): number {
  return STEP_WEIGHTS[step];
}

// ============ Workflow Configuration ============

export interface WorkflowConfig {
  // Workflow mode
  mode?: 'full' | 'incremental';

  // Existing data (incremental mode)
  existingData?: {
    novelId?: string;
    storyboardId?: string;
    skipSteps?: StepType[];
  };

  // User ID (required)
  userId: string;

  // Novel configuration
  novel?: {
    title: string;
    genre: string;
    theme: string;
    chapterCount: number;
  };

  // Storyboard configuration
  storyboard?: {
    visualStyle: string;
    aspectRatio: '16:9' | '9:16' | '4:3' | '1:1';
    shotDensity: 'sparse' | 'medium' | 'dense';
  };

  // Video configuration
  video?: {
    resolution: '720p' | '1080p' | '4k';
    fps: number;
    format: 'mp4' | 'webm';
    useVeo?: boolean;
    aspectRatio?: '16:9' | '9:16';
    enableMerge?: boolean;
  };

  // TTS configuration
  tts?: {
    voice?: string;
    rate?: number;
  };
}

// ============ Workflow Result ============

export interface WorkflowResult {
  novel?: {
    outline: any;
    chapters: any[];
    characters: any[];
  };
  storyboard?: {
    scenes: any[];
    shots: any[];
  };
  video?: {
    outputPath?: string;
    duration?: number;
    url?: string;
    audioTracks?: Array<{
      chapterNumber: number;
      url: string;
      duration: number;
    }>;
    chapterVideos?: Array<{
      chapterNumber: number;
      url: string;
      duration: number;
      shotCount: number;
      generatedAt: Date;
    }>;
    fullVideoUrl?: string;
    fullVideoDuration?: number;
    config?: {
      useVeo: boolean;
      resolution: '720p' | '1080p' | '4k';
      aspectRatio: '16:9' | '9:16';
      enableMerge: boolean;
    };
  };
  novelId?: string;
  storyboardId?: string;
}

// ============ Progress Types ============

export interface WorkflowProgress {
  currentStep: string;
  currentStepIndex: number;
  totalSteps: number;
  stepProgress: number; // 0-100
  overallProgress: number; // 0-100 (weighted)
  message: string;
}

/**
 * Progress callback type
 */
export type ProgressCallback = (
  progress: WorkflowProgress,
  result?: Partial<WorkflowResult>
) => void;

// ============ Checkpoint Types ============

export interface WorkflowCheckpoint {
  version: string;
  timestamp: number;
  config: WorkflowConfig;
  currentStep: StepType | null;
  completedSteps: StepType[];
  result: Partial<WorkflowResult>;
  currentChapterIndex?: number;
  currentSceneIndex?: number;
  currentShotIndex?: number;
}

// ============ Error Types ============

export enum WorkflowErrorType {
  VALIDATION_ERROR = 'validation_error',
  AUTH_ERROR = 'auth_error',
  RATE_LIMIT_ERROR = 'rate_limit_error',
  NETWORK_ERROR = 'network_error',
  AI_SERVICE_ERROR = 'ai_service_error',
  DATABASE_ERROR = 'database_error',
  UNKNOWN_ERROR = 'unknown_error',
}

export interface WorkflowError {
  type: WorkflowErrorType;
  message: string;
  step: string;
  retryable: boolean;
  retryAfter?: number; // seconds
  originalError?: Error;
}

// ============ Step Execution Context ============

export interface StepContext {
  config: WorkflowConfig;
  result: Partial<WorkflowResult>;
  progress: WorkflowProgress;
  checkpoint?: WorkflowCheckpoint;
  reportStepProgress?: (stepProgress: number, message: string) => void;
}

export interface StepExecutionResult {
  success: boolean;
  data?: any;
  error?: Error;
  shouldRetry?: boolean;
  retryAfter?: number;
}

// ============ LangChain Callback Types ============

export interface ChainCallbackContext {
  executionId: string;
  checkpoint?: WorkflowCheckpoint;
  onProgress?: ProgressCallback;
  onSaveCheckpoint?: (checkpoint: WorkflowCheckpoint) => Promise<void>;
}

export interface ChainProgress {
  phase: 'novel' | 'storyboard' | 'video';
  step: string;
  progress: number; // 0-100
  message: string;
}

// ============ Persistence Types ============

export interface ExecutionRecord {
  id: string;
  userId: string;
  config: WorkflowConfig;
  status: WorkflowState;
  currentStep: StepType | null;
  completedSteps: StepType[];
  progress: WorkflowProgress | null;
  result: Partial<WorkflowResult> | null;
  error?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// ============ Utility Types ============

/**
 * Partial<WorkflowResult> with optional fields
 */
export type PartialWorkflowResult = Partial<WorkflowResult>;

/**
 * Immutable update helper type
 */
export type ImmutableUpdate<T> = {
  -readonly [K in keyof T]?: T[K];
} & {
  readonly [K in keyof T]: T[K];
};
