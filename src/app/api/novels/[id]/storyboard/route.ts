/**
 * 小说分镜 API 路由
 *
 * GET /api/novels/[id]/storyboard - 获取小说的分镜
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { getCurrentUserId } from '@/lib/auth/session'

/**
 * GET /api/novels/[id]/storyboard - 获取小说的分镜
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

    const { id: novelId } = await params

    // 先检查小说是否属于当前用户
    const novel = await prisma.novel.findFirst({
      where: {
        id: novelId,
        userId,
      },
      select: { id: true },
    })

    if (!novel) {
      return NextResponse.json(
        { error: 'Novel not found or access denied' },
        { status: 404 }
      )
    }

    // 获取小说的分镜
    const storyboard = await prisma.storyboard.findUnique({
      where: {
        novelId,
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
        { storyboard: null }
      )
    }

    return NextResponse.json({ storyboard })
  } catch (error) {
    console.error('Error fetching storyboard for novel:', error)
    return NextResponse.json(
      { error: 'Failed to fetch storyboard' },
      { status: 500 }
    )
  }
}
