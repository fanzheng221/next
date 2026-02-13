/**
 * 工作流单项 API 路由（RESTful）
 *
 * GET    /api/workflows/:id - 获取工作流详情
 * PATCH  /api/workflows/:id - 更新工作流配置
 * DELETE /api/workflows/:id - 删除工作流
 */

import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUserId } from '@/lib/auth/session'
import { prisma } from '@/lib/db/prisma'
import {
  normalizeWorkflowProgress,
  type WorkflowExecutionStatus,
} from '@/lib/ai/langgraph'

/**
 * GET /api/workflows/:id
 * 获取工作流状态、进度和中间结果
 */
export async function GET(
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

    // 直接从数据库获取工作流状态（避免使用旧的 WorkflowManager）
    const execution = await prisma.workflowExecution.findFirst({
      where: { id: executionId, userId },
    })

    if (!execution) {
      return NextResponse.json(
        { success: false, error: 'Workflow not found or access denied' },
        { status: 404 }
      )
    }

    // 返回完整的工作流数据
    const status = execution.status as WorkflowExecutionStatus
    const normalizedProgress = normalizeWorkflowProgress(
      execution.progress as any,
      status
    )

    return NextResponse.json({
      success: true,
      data: {
        executionId,
        status: execution.status,
        progress: normalizedProgress,
        result: execution.result,
        config: execution.config,
        error: execution.error,
        createdAt: execution.createdAt,
        updatedAt: execution.updatedAt,
      },
    })
  } catch (error) {
    console.error('Get workflow status error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get workflow status',
      },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/workflows/:id
 * 更新工作流配置（仅当工作流未启动时可用）
 *
 * Body: Partial<WorkflowConfig>
 */
export async function PATCH(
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
    const body = await request.json()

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

    // 只能更新未启动或暂停中的工作流
    if (execution.status !== 'idle' && execution.status !== 'paused') {
      return NextResponse.json(
        { success: false, error: '只能更新未启动或暂停中的工作流配置' },
        { status: 400 }
      )
    }

    // 更新配置
    const updatedExecution = await prisma.workflowExecution.update({
      where: { id: executionId },
      data: {
        config: { ...(execution.config as any), ...body },
        updatedAt: new Date(),
      },
    })

    return NextResponse.json({
      success: true,
      data: {
        executionId,
        config: updatedExecution.config,
        message: '工作流配置已更新',
      },
    })
  } catch (error) {
    console.error('Update workflow error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update workflow',
      },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/workflows/:id
 * 删除工作流记录
 */
export async function DELETE(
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

    // 删除工作流
    await prisma.workflowExecution.delete({
      where: { id: executionId },
    })

    return NextResponse.json({
      success: true,
      data: {
        executionId,
        message: '工作流已删除',
      },
    })
  } catch (error) {
    console.error('Delete workflow error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete workflow',
      },
      { status: 500 }
    )
  }
}
