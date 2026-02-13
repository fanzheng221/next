/**
 * 工作流取消 API 路由
 *
 * POST /api/workflows/:id/cancel - 取消工作流执行
 */

import { NextRequest, NextResponse } from 'next/server'
import { WorkflowManager } from '@/modules/workflow'
import { getCurrentUserId } from '@/lib/auth/session'
import { prisma } from '@/lib/db/prisma'

/**
 * POST /api/workflows/:id/cancel
 * 取消工作流执行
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
    if (execution.status === 'completed' || execution.status === 'cancelled') {
      return NextResponse.json(
        { success: false, error: '工作流已完成或已取消' },
        { status: 400 }
      )
    }

    // 取消工作流
    await WorkflowManager.cancelWorkflow(executionId)

    return NextResponse.json({
      success: true,
      data: {
        executionId,
        status: 'cancelled',
        message: '工作流已取消',
      },
    })
  } catch (error) {
    console.error('Cancel workflow error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to cancel workflow',
      },
      { status: 500 }
    )
  }
}
