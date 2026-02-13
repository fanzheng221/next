import { describe, expect, it } from 'vitest'
import {
  normalizeWorkflowProgress,
  normalizeWorkflowStep,
  deriveWorkflowStatusFromState,
  NORMALIZED_WORKFLOW_STEPS,
} from '@/lib/ai/langgraph/progress'

describe('langgraph progress normalization', () => {
  it('maps internal step aliases to normalized steps', () => {
    expect(normalizeWorkflowStep('generate_novel')).toBe('novel')
    expect(normalizeWorkflowStep('generate_storyboard')).toBe('storyboard')
    expect(normalizeWorkflowStep('veo_video')).toBe('video')
  })

  it('normalizes progress payload with stable required fields', () => {
    const progress = normalizeWorkflowProgress(
      {
        currentStep: 'generate_novel',
        stepProgress: 45,
        overallProgress: 18,
        message: '正在生成小说',
      },
      'running'
    )

    expect(progress.currentStep).toBe('novel')
    expect(progress.currentStepIndex).toBe(1)
    expect(progress.totalSteps).toBe(NORMALIZED_WORKFLOW_STEPS.length)
    expect(progress.stepProgress).toBe(45)
    expect(progress.overallProgress).toBe(18)
    expect(progress.message).toBe('正在生成小说')
  })

  it('forces completed progress to 100%', () => {
    const progress = normalizeWorkflowProgress(
      {
        currentStep: 'video',
        stepProgress: 10,
        overallProgress: 80,
      },
      'completed'
    )

    expect(progress.currentStep).toBe('video')
    expect(progress.stepProgress).toBe(100)
    expect(progress.overallProgress).toBe(100)
  })

  it('derives paused/failed/running status from state', () => {
    expect(
      deriveWorkflowStatusFromState({
        progress: { currentStep: 'paused' } as any,
      } as any)
    ).toBe('paused')

    expect(
      deriveWorkflowStatusFromState({
        error: { message: 'boom' } as any,
      } as any)
    ).toBe('failed')

    expect(
      deriveWorkflowStatusFromState({
        progress: { currentStep: 'novel' } as any,
      } as any)
    ).toBe('running')
  })
})
