/**
 * 单个镜头 API 路由
 *
 * PATCH /api/storyboards/[id]/shots/[shotId] - 更新镜头
 * DELETE /api/storyboards/[id]/shots/[shotId] - 删除镜头
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { getCurrentUserId } from '@/lib/auth/session'

/**
 * PATCH /api/storyboards/[id]/shots/[shotId] - 更新镜头
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; shotId: string }> }
) {
  try {
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please login first' },
        { status: 401 }
      )
    }

    const { id: storyboardId, shotId } = await params
    const body = await request.json()

    // 先检查分镜是否属于当前用户
    const storyboard = await prisma.storyboard.findFirst({
      where: {
        id: storyboardId,
        novel: {
          userId,
        },
      },
      select: { id: true, shots: true },
    })

    if (!storyboard) {
      return NextResponse.json(
        { error: 'Storyboard not found or access denied' },
        { status: 404 }
      )
    }

    const shots = storyboard.shots as any[] || []
    const shotIndex = shots.findIndex(s => s.id === shotId)

    if (shotIndex === -1) {
      return NextResponse.json(
        { error: 'Shot not found' },
        { status: 404 }
      )
    }

    // 更新镜头
    shots[shotIndex] = {
      ...shots[shotIndex],
      ...body,
      id: shotId,
      updatedAt: new Date().toISOString(),
    }

    // 保存更新后的分镜
    await prisma.storyboard.update({
      where: { id: storyboardId },
      data: { shots },
    })

    return NextResponse.json({ shot: shots[shotIndex] })
  } catch (error) {
    console.error('Error updating shot:', error)
    return NextResponse.json(
      { error: 'Failed to update shot' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/storyboards/[id]/shots/[shotId] - 删除镜头
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; shotId: string }> }
) {
  try {
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please login first' },
        { status: 401 }
      )
    }

    const { id: storyboardId, shotId } = await params

    // 先检查分镜是否属于当前用户
    const storyboard = await prisma.storyboard.findFirst({
      where: {
        id: storyboardId,
        novel: {
          userId,
        },
      },
      select: { id: true, shots: true },
    })

    if (!storyboard) {
      return NextResponse.json(
        { error: 'Storyboard not found or access denied' },
        { status: 404 }
      )
    }

    const shots = storyboard.shots as any[] || []
    const shotIndex = shots.findIndex(s => s.id === shotId)

    if (shotIndex === -1) {
      return NextResponse.json(
        { error: 'Shot not found' },
        { status: 404 }
      )
    }

    // 删除镜头
    shots.splice(shotIndex, 1)

    // 保存更新后的分镜
    await prisma.storyboard.update({
      where: { id: storyboardId },
      data: { shots },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting shot:', error)
    return NextResponse.json(
      { error: 'Failed to delete shot' },
      { status: 500 }
    )
  }
}
