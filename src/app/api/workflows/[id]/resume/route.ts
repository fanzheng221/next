
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserId } from '@/lib/auth/session';
import { prisma } from '@/lib/db/prisma';
import {
  streamResumeVideoWorkflow,
  deriveWorkflowStatusFromState,
  extractWorkflowResultFromState,
  normalizeWorkflowProgress,
  type WorkflowExecutionStatus,
  NORMALIZED_WORKFLOW_STEPS,
} from '@/lib/ai/langgraph';
import type { VideoState } from '@/lib/ai/langgraph/state';

/**
 * Maps Prisma Storyboard data to VideoState Storyboard format
 */
function mapPrismaStoryboardToState(
  prismaStoryboard: any
): VideoState['storyboard'] {
  if (!prismaStoryboard) return null;

  const rawShots = Array.isArray(prismaStoryboard.shots) ? prismaStoryboard.shots : [];
  const now = new Date();

  return {
    scenes: [],
    shots: rawShots.map((shot: any, index: number) => ({
      id: shot.id || `resume-shot-${index + 1}`,
      sceneId: shot.sceneId || `resume-scene-${index + 1}`,
      shotNumber: shot.shotNumber || index + 1,
      shotType: shot.shotType || 'MEDIUM',
      angle: shot.angle ?? null,
      movement: shot.movement ?? null,
      duration: shot.duration ?? 3,
      description: shot.description || '恢复分镜镜头',
      dialogue: shot.dialogue ?? null,
      audioPrompt: shot.audioPrompt ?? null,
      imagePrompt: shot.imagePrompt ?? null,
      imageUrl: shot.imageUrl ?? null,
      createdAt: shot.createdAt ? new Date(shot.createdAt) : now,
      updatedAt: shot.updatedAt ? new Date(shot.updatedAt) : now,
    })),
    script: '', // Script might not be stored directly in Prisma yet
  };
}

/**
 * POST /api/workflows/:id/resume
 * Resumes a paused workflow, optionally pulling the latest storyboard data from the DB.
 */
export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getCurrentUserId();
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id: executionId } = await params;

    // 1. Verify workflow ownership
    const execution = await prisma.workflowExecution.findFirst({
      where: { id: executionId, userId },
    });

    if (!execution) {
      return NextResponse.json(
        { success: false, error: 'Workflow not found' },
        { status: 404 }
      );
    }

    if (execution.status === 'running') {
      return NextResponse.json(
        { success: false, error: 'Workflow is already running' },
        { status: 400 }
      );
    }

    if (execution.status === 'completed' || execution.status === 'cancelled') {
      return NextResponse.json(
        { success: false, error: 'Workflow cannot be resumed from terminal state' },
        { status: 400 }
      );
    }

    // 2. Fetch the latest Storyboard data associated with this workflow/novel
    // Assuming the workflow execution config has the novelId or we can find it
    const config = execution.config as any;
    const result = execution.result as any;
    const novelId = config.existingData?.novelId || result?.novelId;

    let updatedStoryboard: VideoState['storyboard'] = null;

    if (novelId) {
      const storyboard = await prisma.storyboard.findFirst({
        where: { novelId },
      });

      if (storyboard) {
        updatedStoryboard = mapPrismaStoryboardToState(storyboard);
      }
    }

    const fallbackResumeState: VideoState = {
      config: {
        userId,
        mode: (config.mode ?? 'full') as any,
        existingData: config.existingData,
        novel: config.novel,
        storyboard: config.storyboard,
        video: {
          ...config.video,
          useVeo: config.video?.useVeo !== false,
        },
        tts: config.tts,
      } as any,
      novel: (result?.novel as VideoState['novel']) ?? null,
      storyboard: updatedStoryboard ?? ((result?.storyboard as VideoState['storyboard']) ?? null),
      video: (result?.video as VideoState['video']) ?? null,
      messages: [],
      progress: {
        currentStep: 'video',
        stepProgress: 0,
        overallProgress: 75,
        message: '准备恢复视频生成',
      },
      error: null,
    };

    // 3. Resume the LangGraph workflow
    // We use the userId or executionId as the threadId, depending on how it was started
    const threadId = executionId; // Assuming executionId is used as threadId

    await prisma.workflowExecution.update({
      where: { id: executionId },
      data: {
        status: 'running',
        currentStep: 'storyboard',
        error: null,
        progress: normalizeWorkflowProgress(
          {
            currentStep: 'storyboard',
            message: '正在恢复工作流执行...',
          },
          'running'
        ) as any,
      },
    });

    const persistStateUpdate = async (
      state: Partial<VideoState> | null,
      fallbackStatus: WorkflowExecutionStatus = 'running'
    ) => {
      const status =
        state ? deriveWorkflowStatusFromState(state) : fallbackStatus;
      const progress = normalizeWorkflowProgress(state?.progress, status);
      const partialResult = extractWorkflowResultFromState(state);
      const completedUntil =
        progress.currentStepIndex + (progress.stepProgress >= 100 ? 1 : 0);
      const completedSteps = NORMALIZED_WORKFLOW_STEPS.slice(0, completedUntil);

      await prisma.workflowExecution.update({
        where: { id: executionId },
        data: {
          status,
          currentStep: progress.currentStep,
          completedSteps: completedSteps as any,
          progress: progress as any,
          result: partialResult as any,
          ...(state?.error ? { error: state.error.message } : { error: null }),
        },
      });

      return status;
    };

    (async () => {
      try {
        let lastState: Partial<VideoState> | null = null;
        let latestStatus: WorkflowExecutionStatus = 'running';

        for await (const update of streamResumeVideoWorkflow(threadId, updatedStoryboard, fallbackResumeState)) {
          const state = update as Partial<VideoState>;
          lastState = state;
          latestStatus = await persistStateUpdate(state, latestStatus);
        }

        if (!lastState) {
          throw new Error('恢复执行未返回任何状态更新');
        }

        if (latestStatus === 'running') {
          await prisma.workflowExecution.update({
            where: { id: executionId },
            data: {
              status: 'completed',
              currentStep: 'video',
              completedSteps: [...NORMALIZED_WORKFLOW_STEPS] as any,
              progress: normalizeWorkflowProgress(lastState.progress, 'completed') as any,
              result: extractWorkflowResultFromState(lastState) as any,
              error: null,
            },
          });
        }
      } catch (error) {
        console.error('Resume error:', error);
        await prisma.workflowExecution.update({
          where: { id: executionId },
          data: {
            status: 'failed',
            currentStep: 'video',
            error: error instanceof Error ? error.message : 'Unknown error',
            progress: normalizeWorkflowProgress(
              {
                currentStep: 'video',
                message: '恢复执行失败',
              },
              'failed'
            ) as any,
          },
        });
      }
    })();

    return NextResponse.json({
      success: true,
      data: {
        executionId,
        status: 'running',
        message: 'Workflow resumed with latest data',
      },
    });

  } catch (error) {
    console.error('Resume error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
