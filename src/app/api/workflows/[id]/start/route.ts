/**
 * 工作流启动 API 路由（使用 LangGraph 架构）
 *
 * POST /api/workflows/:id/start - 启动工作流执行
 *
 * 修复说明：
 * - 旧版本使用函数式工作流，存在 onProgress 回调问题
 * - 新版本直接调用 LangGraph 工作流 API
 * - 返回 LangGraph 执行结果
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserId } from '@/lib/auth/session';
import { prisma } from '@/lib/db/prisma';
import {
  streamVideoWorkflow,
  type WorkflowInput,
  deriveWorkflowStatusFromState,
  extractWorkflowResultFromState,
  normalizeWorkflowProgress,
  type WorkflowExecutionStatus,
  NORMALIZED_WORKFLOW_STEPS,
} from '@/lib/ai/langgraph';
import type { VideoState } from '@/lib/ai/langgraph/state';

/**
 * POST /api/workflows/:id/start
 * 启动工作流执行（使用 LangGraph）
 */
export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getCurrentUserId();

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized - Please login first' },
        { status: 401 }
      );
    }

    const { id: executionId } = await params;

    // 验证工作流所有权
    const execution = await prisma.workflowExecution.findFirst({
      where: { id: executionId, userId },
    });

    if (!execution) {
      return NextResponse.json(
        { success: false, error: 'Workflow not found or access denied' },
        { status: 404 }
      );
    }

    // 验证工作流状态
    if (execution.status === 'running') {
      return NextResponse.json(
        { success: false, error: '工作流已在运行中' },
        { status: 400 }
      );
    }

    if (execution.status === 'completed') {
      return NextResponse.json(
        { success: false, error: '工作流已完成，无法重新启动' },
        { status: 400 }
      );
    }

    // 获取配置
    const config = execution.config as any;

    // 验证必需的环境变量
    if (!process.env.ZHIPUAI_API_KEY) {
      return NextResponse.json(
        {
          success: false,
          error: '缺少必需的环境变量 ZHIPUAI_API_KEY，请联系管理员配置',
        },
        { status: 500 }
      );
    }

    // 准备 LangGraph 工作流输入，threadId 与 executionId 保持一致，便于恢复执行
    const workflowInput: WorkflowInput = {
      userId,
      threadId: executionId,
      title: config.novel?.title || '未命名小说',
      genre: config.novel?.genre || '玄幻',
      theme: config.novel?.theme || '默认主题',
      chapterCount: config.novel?.chapterCount || 5,
      visualStyle: config.storyboard?.visualStyle || '电影感',
      aspectRatio: config.storyboard?.aspectRatio || '16:9',
      useVeo: config.video?.useVeo !== false, // 默认 true
      voice: config.tts?.voice || 'zh-CN-XiaoxiaoNeural',
      rate: config.tts?.rate || 1.0,
    };

    // 更新状态为运行中，同时重置之前的错误和进度
    await prisma.workflowExecution.update({
      where: { id: executionId },
      data: {
        status: 'running',
        currentStep: 'validate_config',
        completedSteps: [],
        error: null,
        progress: normalizeWorkflowProgress(
          {
            currentStep: 'validate_config',
            stepProgress: 0,
            overallProgress: 0,
            message: '正在启动 LangGraph 工作流...',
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
      const result = extractWorkflowResultFromState(state);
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
          result: result as any,
          ...(state?.error ? { error: state.error.message } : { error: null }),
        },
      });
      return status;
    };

    // 异步执行 LangGraph 工作流，并将中间状态持续写入数据库
    (async () => {
      try {
        let lastState: Partial<VideoState> | null = null;
        let latestStatus: WorkflowExecutionStatus = 'running';

        for await (const update of streamVideoWorkflow(workflowInput)) {
          const state = update as Partial<VideoState>;
          lastState = state;
          latestStatus = await persistStateUpdate(state, latestStatus);
        }

        if (!lastState) {
          throw new Error('工作流未返回任何状态更新');
        }

        if (latestStatus === 'running') {
          // 流结束且没有暂停/失败时，视为已完成
          const finalProgress = normalizeWorkflowProgress(lastState.progress, 'completed');
          await prisma.workflowExecution.update({
            where: { id: executionId },
            data: {
              status: 'completed',
              currentStep: 'video',
              completedSteps: [...NORMALIZED_WORKFLOW_STEPS] as any,
              progress: finalProgress as any,
              result: extractWorkflowResultFromState(lastState) as any,
              error: null,
            },
          });
        }
      } catch (error) {
        console.error('LangGraph workflow execution error:', error);
        await prisma.workflowExecution.update({
          where: { id: executionId },
          data: {
            status: 'failed',
            currentStep: 'video',
            error: error instanceof Error ? error.message : 'Unknown error',
            progress: normalizeWorkflowProgress(
              {
                currentStep: 'video',
                stepProgress: 0,
                overallProgress: 0,
                message: '工作流执行异常',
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
        method: 'LangGraph 多代理架构',
        message: '工作流已启动，请通过 GET /api/workflows/:id 或 SSE 事件流查询进度',
      },
    });
  } catch (error) {
    console.error('Start workflow error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to start workflow',
      },
      { status: 500 }
    );
  }
}
