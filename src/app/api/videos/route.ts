import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { nanoid } from 'nanoid'
import { getCurrentUserId } from '@/lib/auth/session'

/**
 * POST /api/videos - Create a new video project
 */
export async function POST(request: NextRequest) {
  try {
    // 获取当前用户 ID
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please login first' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const {
      title,
      description,
      novelId,
      visualStyle,
      resolution,
      aspectRatio,
      fps
    } = body

    if (!title || !novelId || !visualStyle) {
      return NextResponse.json(
        { error: 'Missing required fields: title, novelId, visualStyle' },
        { status: 400 }
      )
    }

    // 验证小说是否属于当前用户
    const novel = await prisma.novel.findFirst({
      where: {
        id: novelId,
        userId
      },
      select: { id: true }
    })

    if (!novel) {
      return NextResponse.json(
        { error: 'Novel not found or access denied' },
        { status: 404 }
      )
    }

    // Create video in database
    const video = await prisma.video.create({
      data: {
        id: nanoid(),
        title,
        description,
        novelId,
        userId, // 使用认证用户的 ID
        visualStyle,
        resolution: resolution || '1080p',
        aspectRatio: aspectRatio || '16:9',
        fps: fps || 24,
        status: 'PENDING',
        progress: 0
      }
    })

    return NextResponse.json({ video }, { status: 201 })
  } catch (error) {
    console.error('Error creating video:', error)
    return NextResponse.json(
      { error: 'Failed to create video' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/videos - List all videos for current user
 */
export async function GET(request: NextRequest) {
  try {
    // 获取当前用户 ID
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please login first' },
        { status: 401 }
      )
    }

    const videos = await prisma.video.findMany({
      where: { userId }, // 只返回当前用户的视频
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({ videos })
  } catch (error) {
    console.error('Error fetching videos:', error)
    return NextResponse.json(
      { error: 'Failed to fetch videos' },
      { status: 500 }
    )
  }
}
