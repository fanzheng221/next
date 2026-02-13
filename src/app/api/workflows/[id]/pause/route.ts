/**
 * 工作流暂停 API 路由
 *
 * POST /api/workflows/:id/pause - 暂停工作流执行
 */

import { NextRequest, NextResponse } from 'next/server'
import { WorkflowManager } from '@/modules/workflow'
import { getCurrentUserId } from '@/lib/auth/session'
import { prisma } from '@/lib/db/prisma'

/**
 * POST /api/workflows/:id/pause
 * 暂停工作流执行
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized - Please login first' },
        { status: 401 }
      )
    }

    const { id: executionId } = await params

    // 验证工作流所有权
    const execution = await prisma.workflowExecution.findFirst({
      where: { id: executionId, userId },
    })

    if (!execution) {
      return NextResponse.json(
        { success: false, error: 'Workflow not found or access denied' },
        { status: 404 }
      )
    }

    // 验证工作流状态
    if (execution.status !== 'running') {
      return NextResponse.json(
        { success: false, error: '只能暂停正在运行的工作流' },
        { status: 400 }
      )
    }

    // 暂停工作流
    await WorkflowManager.pauseWorkflow(executionId)

    return NextResponse.json({
      success: true,
      data: {
        executionId,
        status: 'paused',
        message: '工作流已暂停',
      },
    })
  } catch (error) {
    console.error('Pause workflow error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to pause workflow',
      },
      { status: 500 }
    )
  }
}
