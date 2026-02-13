/**
 * 小说视频 API 路由
 *
 * GET /api/novels/[id]/video - 获取小说的视频
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { getCurrentUserId } from '@/lib/auth/session'

/**
 * GET /api/novels/[id]/video - 获取小说的视频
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

    // 先验证小说是否属于当前用户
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

    // 获取视频
    const video = await prisma.video.findFirst({
      where: { novelId },
    })

    if (!video) {
      return NextResponse.json({ video: null })
    }

    return NextResponse.json({ video })
  } catch (error) {
    console.error('Error fetching video:', error)
    return NextResponse.json(
      { error: 'Failed to fetch video' },
      { status: 500 }
    )
  }
}
