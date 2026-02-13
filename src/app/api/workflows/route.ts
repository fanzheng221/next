/**
 * 工作流集合 API 路由（RESTful）
 *
 * GET  /api/workflows - 获取工作流列表
 * POST /api/workflows - 创建新工作流
 */

import { NextRequest, NextResponse } from 'next/server'
import { WorkflowManager } from '@/modules/workflow'
import type { WorkflowConfig } from '@/modules/workflow'
import { getCurrentUserId } from '@/lib/auth/session'

/**
 * GET /api/workflows
 * 获取当前用户的所有工作流执行记录
 *
 * 查询参数：
 * - status: 筛选状态（idle/running/paused/completed/failed/cancelled）
 * - limit: 限制返回数量（默认50）
 */
export async function GET(request: NextRequest) {
  try {
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized - Please login first' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const limit = parseInt(searchParams.get('limit') || '50', 10)

    const workflows = await WorkflowManager.getUserWorkflows(userId)

    // 如果有状态筛选
    const filtered = status
      ? workflows.filter(w => w.status === status)
      : workflows

    return NextResponse.json({
      success: true,
      data: filtered.slice(0, limit),
      total: filtered.length,
    })
  } catch (error) {
    console.error('Get workflows error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch workflows',
      },
      { status: 500 }
    )
  }
}

/**
 * POST /api/workflows
 * 创建新的工作流
 *
 * Body: WorkflowConfig
 * 返回: { success: true, data: { executionId, status } }
 */
export async function POST(request: NextRequest) {
  try {
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized - Please login first' },
        { status: 401 }
      )
    }

    const body = await request.json()

    // 将当前用户 ID 注入到配置中
    const config: WorkflowConfig = {
      ...body,
      userId,
    }

    // 验证配置
    if (!config.novel && !config.storyboard && !config.video) {
      return NextResponse.json(
        { success: false, error: '至少需要配置一个工作流步骤（novel/storyboard/video）' },
        { status: 400 }
      )
    }

    // 创建工作流实例
    const executionId = await WorkflowManager.createWorkflow(config)

    return NextResponse.json({
      success: true,
      data: {
        executionId,
        status: 'idle',
        message: '工作流已创建，请调用 POST /api/workflows/{id}/start 启动执行',
      },
    })
  } catch (error) {
    console.error('Create workflow error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create workflow',
      },
      { status: 500 }
    )
  }
}
