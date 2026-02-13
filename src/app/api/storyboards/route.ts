/**
 * 分镜列表 API 路由
 *
 * GET /api/storyboards - 获取分镜列表
 * POST /api/storyboards - 创建分镜
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { getCurrentUserId } from '@/lib/auth/session'
import { z } from 'zod'

/**
 * GET /api/storyboards - 获取分镜列表
 */
export async function GET(request: NextRequest) {
  try {
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please login first' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const novelId = searchParams.get('novelId')

    const where: any = {
      novel: {
        userId,
      },
    }

    if (status) {
      where.status = status
    }

    if (novelId) {
      where.novelId = novelId
    }

    const storyboards = await prisma.storyboard.findMany({
      where,
      include: {
        novel: {
          select: {
            id: true,
            title: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    })

    // 格式化 shots 数量
    const formattedStoryboards = storyboards.map((storyboard) => ({
      ...storyboard,
      shotCount: Array.isArray(storyboard.shots) ? storyboard.shots.length : 0,
    }))

    return NextResponse.json({ storyboards: formattedStoryboards })
  } catch (error) {
    console.error('Error fetching storyboards:', error)
    return NextResponse.json(
      { error: 'Failed to fetch storyboards' },
      { status: 500 }
    )
  }
}

// 创建分镜的验证 schema
const createStoryboardSchema = z.object({
  novelId: z.string().min(1, 'Novel ID is required'),
  visualStyle: z.string().min(1, 'Visual style is required'),
  colorPalette: z.string().optional(),
  aspectRatio: z.string().optional(),
})

/**
 * POST /api/storyboards - 创建分镜
 */
export async function POST(request: NextRequest) {
  try {
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please login first' },
        { status: 401 }
      )
    }

    const body = await request.json()

    // 验证输入
    const validatedData = createStoryboardSchema.parse(body)

    // 检查小说是否属于当前用户
    const novel = await prisma.novel.findFirst({
      where: {
        id: validatedData.novelId,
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

    // 检查是否已有分镜
    const existing = await prisma.storyboard.findUnique({
      where: { novelId: validatedData.novelId },
    })

    if (existing) {
      return NextResponse.json(
        { error: 'Storyboard already exists for this novel' },
        { status: 400 }
      )
    }

    // 创建分镜
    const storyboard = await prisma.storyboard.create({
      data: {
        novelId: validatedData.novelId,
        visualStyle: validatedData.visualStyle,
        colorPalette: validatedData.colorPalette,
        aspectRatio: validatedData.aspectRatio || '16:9',
        shots: [],
        status: 'PENDING',
        progress: 0,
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

    return NextResponse.json({ storyboard }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues[0]?.message || 'Invalid input' },
        { status: 400 }
      )
    }

    console.error('Error creating storyboard:', error)
    return NextResponse.json(
      { error: 'Failed to create storyboard' },
      { status: 500 }
    )
  }
}
