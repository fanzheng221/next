import type { VideoState } from './state'

export const NORMALIZED_WORKFLOW_STEPS = [
  'validate_config',
  'novel',
  'chapters',
  'analyze_scenes',
  'audio',
  'storyboard',
  'video',
] as const

export type NormalizedWorkflowStep = (typeof NORMALIZED_WORKFLOW_STEPS)[number]
export type WorkflowExecutionStatus = 'idle' | 'running' | 'paused' | 'completed' | 'failed' | 'cancelled'

export interface NormalizedWorkflowProgress {
  currentStep: NormalizedWorkflowStep
  currentStepIndex: number
  totalSteps: number
  stepProgress: number
  overallProgress: number
  message: string
}

const STEP_ALIASES: Record<string, NormalizedWorkflowStep> = {
  validate_config: 'validate_config',
  generate_novel: 'novel',
  novel: 'novel',
  chapters: 'chapters',
  analyze_scenes: 'analyze_scenes',
  audio: 'audio',
  generate_storyboard: 'storyboard',
  storyboard: 'storyboard',
  paused: 'storyboard',
  veo_video: 'video',
  ffmpeg_video: 'video',
  video: 'video',
}

const DEFAULT_TOTAL_STEPS = NORMALIZED_WORKFLOW_STEPS.length

function clampProgress(value: number): number {
  return Math.min(100, Math.max(0, Math.round(value)))
}

function parseNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

export function normalizeWorkflowStep(step?: string | null): NormalizedWorkflowStep {
  if (!step) return 'validate_config'
  return STEP_ALIASES[step] ?? 'validate_config'
}

export function getNormalizedStepIndex(step: NormalizedWorkflowStep): number {
  return NORMALIZED_WORKFLOW_STEPS.indexOf(step)
}

export function normalizeWorkflowProgress(
  progress: Partial<VideoState['progress'] & { currentStepIndex?: number; totalSteps?: number }> | null | undefined,
  status: WorkflowExecutionStatus,
  previous?: Partial<NormalizedWorkflowProgress>
): NormalizedWorkflowProgress {
  const baseStep = normalizeWorkflowStep(
    (progress?.currentStep as string | undefined) ?? previous?.currentStep
  )
  const normalizedStep: NormalizedWorkflowStep = status === 'completed' ? 'video' : baseStep

  const currentStepIndex = getNormalizedStepIndex(normalizedStep)
  const totalSteps = DEFAULT_TOTAL_STEPS

  const fallbackStepProgress = status === 'completed' ? 100 : (previous?.stepProgress ?? 0)
  const stepProgress = clampProgress(parseNumber(progress?.stepProgress) ?? fallbackStepProgress)

  const explicitOverall = parseNumber(progress?.overallProgress)
  const linearOverall = Math.round(((currentStepIndex + stepProgress / 100) / totalSteps) * 100)
  const fallbackOverall =
    status === 'completed'
      ? 100
      : status === 'idle'
        ? 0
        : (previous?.overallProgress ?? linearOverall)
  const overallProgress = status === 'completed'
    ? 100
    : clampProgress(explicitOverall ?? fallbackOverall)

  const message =
    progress?.message ||
    (status === 'completed'
      ? '工作流执行完成'
      : status === 'paused'
        ? '工作流已暂停，等待继续执行'
        : status === 'failed'
          ? '工作流执行失败'
          : `正在执行 ${normalizedStep}`)

  return {
    currentStep: normalizedStep,
    currentStepIndex,
    totalSteps,
    stepProgress: status === 'completed' ? 100 : stepProgress,
    overallProgress,
    message,
  }
}

export function deriveWorkflowStatusFromState(state: Partial<VideoState> | null): WorkflowExecutionStatus {
  if (!state) return 'running'
  if (state.error) return 'failed'
  if (state.progress?.currentStep === 'paused') return 'paused'
  return 'running'
}

export function extractWorkflowResultFromState(state: Partial<VideoState> | null) {
  if (!state) return null
  return {
    novel: state.novel ?? null,
    storyboard: state.storyboard ?? null,
    video: state.video ?? null,
  }
}
