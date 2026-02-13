/**
 * 工作流步骤结果 API
 *
 * GET    /api/workflows/:id/steps/:stepType - 获取特定步骤的结果
 * PATCH  /api/workflows/:id/steps/:stepType - 更新特定步骤的结果
 */

import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUserId } from '@/lib/auth/session'
import { prisma } from '@/lib/db/prisma'
import { validateStepResult, extractStepResult, mergeStepEdit } from '@/modules/workflow/validators'
import type { StepType } from '@/modules/workflow'
import type { WorkflowResult } from '@/modules/workflow'

/**
 * GET /api/workflows/:id/steps/:stepType
 * 获取特定步骤的结果用于预览和编辑
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; stepType: string }> }
) {
  try {
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { success: false, error: '未授权 - 请先登录' },
        { status: 401 }
      )
    }

    const { id: executionId, stepType } = await params

    // 验证步骤类型
    const validStepTypes = [
      'generate_outline',
      'generate_characters',
      'generate_chapters',
      'analyze_scenes',
      'generate_shots',
      'generate_images',
      'generate_audio',
      'compose_video',
    ]

    if (!validStepTypes.includes(stepType)) {
      return NextResponse.json(
        { success: false, error: '无效的步骤类型' },
        { status: 400 }
      )
    }

    // 验证工作流所有权
    const execution = await prisma.workflowExecution.findFirst({
      where: { id: executionId, userId },
    })

    if (!execution) {
      return NextResponse.json(
        { success: false, error: '工作流不存在或无权访问' },
        { status: 404 }
      )
    }

    // 提取步骤结果
    const result = execution.result as Partial<WorkflowResult>
    const stepData = extractStepResult(stepType as StepType, result)

    if (!stepData) {
      return NextResponse.json(
        { success: false, error: '该步骤尚未完成或无结果数据' },
        { status: 404 }
      )
    }

    // 检查是否可编辑（只有在 paused 或 pending_review 状态时可编辑）
    const canEdit = execution.status === 'paused' || execution.status === 'pending_review'

    return NextResponse.json({
      success: true,
      data: {
        stepType,
        stepData,
        canEdit,
        status: execution.status,
        updatedAt: execution.updatedAt,
      },
    })
  } catch (error) {
    console.error('获取步骤结果失败:', error)
    return NextResponse.json(
      { success: false, error: '获取步骤结果失败' },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/workflows/:id/steps/:stepType
 * 更新特定步骤的结果
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; stepType: string }> }
) {
  try {
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { success: false, error: '未授权 - 请先登录' },
        { status: 401 }
      )
    }

    const { id: executionId, stepType } = await params
    const body = await request.json()
    const { editedData } = body

    // 验证步骤类型
    const validStepTypes = [
      'generate_outline',
      'generate_characters',
      'generate_chapters',
      'analyze_scenes',
      'generate_shots',
      'generate_images',
      'generate_audio',
      'compose_video',
    ]

    if (!validStepTypes.includes(stepType)) {
      return NextResponse.json(
        { success: false, error: '无效的步骤类型' },
        { status: 400 }
      )
    }

    // 验证工作流所有权和状态
    const execution = await prisma.workflowExecution.findFirst({
      where: { id: executionId, userId },
    })

    if (!execution) {
      return NextResponse.json(
        { success: false, error: '工作流不存在或无权访问' },
        { status: 404 }
      )
    }

    // 只能在暂停或等待审核状态时编辑
    if (execution.status !== 'paused' && execution.status !== 'pending_review') {
      return NextResponse.json(
        { success: false, error: '只能在工作流暂停或等待审核时编辑结果' },
        { status: 403 }
      )
    }

    // 验证编辑后的数据
    const validation = validateStepResult(stepType as StepType, editedData)
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: `数据验证失败: ${validation.error}` },
        { status: 400 }
      )
    }

    // 合并编辑后的数据到现有结果
    const currentResult = execution.result as Partial<WorkflowResult>
    const mergedResult = mergeStepEdit(
      stepType as StepType,
      currentResult,
      validation.data
    )

    // 更新数据库
    const updated = await prisma.workflowExecution.update({
      where: { id: executionId },
      data: {
        result: mergedResult as any,
        updatedAt: new Date(),
      },
    })

    return NextResponse.json({
      success: true,
      message: '步骤结果已更新',
      data: {
        stepType,
        updatedAt: updated.updatedAt,
      },
    })
  } catch (error) {
    console.error('更新步骤结果失败:', error)
    return NextResponse.json(
      { success: false, error: '更新步骤结果失败' },
      { status: 500 }
    )
  }
}
