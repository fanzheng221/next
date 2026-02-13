/**
 * 分镜详情 API 路由
 *
 * GET /api/storyboards/[id] - 获取单个分镜详情
 * PATCH /api/storyboards/[id] - 更新分镜
 * DELETE /api/storyboards/[id] - 删除分镜
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { getCurrentUserId } from '@/lib/auth/session'

/**
 * GET /api/storyboards/[id] - 获取分镜详情
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please login first' },
        { status: 401 }
      )
    }

    const { id } = await params

    const storyboard = await prisma.storyboard.findFirst({
      where: {
        id,
        novel: {
          userId, // 只能访问当前用户的分镜
        },
      },
      include: {
        novel: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    })

    if (!storyboard) {
      return NextResponse.json(
        { error: 'Storyboard not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ storyboard })
  } catch (error) {
    console.error('Error fetching storyboard:', error)
    return NextResponse.json(
      { error: 'Failed to fetch storyboard' },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/storyboards/[id] - 更新分镜
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please login first' },
        { status: 401 }
      )
    }

    const { id } = await params
    const body = await request.json()

    // 先检查分镜是否属于当前用户
    const existing = await prisma.storyboard.findFirst({
      where: {
        id,
        novel: {
          userId,
        },
      },
      select: { id: true },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Storyboard not found or access denied' },
        { status: 404 }
      )
    }

    // 更新分镜
    const storyboard = await prisma.storyboard.update({
      where: { id },
      data: {
        ...(body.visualStyle !== undefined && { visualStyle: body.visualStyle }),
        ...(body.colorPalette !== undefined && { colorPalette: body.colorPalette }),
        ...(body.aspectRatio !== undefined && { aspectRatio: body.aspectRatio }),
        ...(body.status !== undefined && { status: body.status }),
        ...(body.progress !== undefined && { progress: body.progress }),
        ...(body.shots !== undefined && { shots: body.shots }),
      },
      include: {
        novel: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    })

    return NextResponse.json({ storyboard })
  } catch (error) {
    console.error('Error updating storyboard:', error)
    return NextResponse.json(
      { error: 'Failed to update storyboard' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/storyboards/[id] - 删除分镜
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please login first' },
        { status: 401 }
      )
    }

    const { id } = await params

    // 先检查分镜是否属于当前用户
    const existing = await prisma.storyboard.findFirst({
      where: {
        id,
        novel: {
          userId,
        },
      },
      select: { id: true },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Storyboard not found or access denied' },
        { status: 404 }
      )
    }

    await prisma.storyboard.delete({
      where: { id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting storyboard:', error)
    return NextResponse.json(
      { error: 'Failed to delete storyboard' },
      { status: 500 }
    )
  }
}
