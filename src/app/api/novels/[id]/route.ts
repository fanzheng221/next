import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { getCurrentUserId } from '@/lib/auth/session'
import { z } from 'zod'

// PATCH 请求验证 Schema
const updateNovelSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  genre: z.string().min(1).optional(),
  style: z.string().min(1).max(50).optional(),
  description: z.string().optional(),
})

/**
 * GET /api/novels/[id] - Get a specific novel
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 获取当前用户 ID
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please login first' },
        { status: 401 }
      )
    }

    const { id } = await params
    const novel = await prisma.novel.findFirst({
      where: {
        id,
        userId // 只能访问当前用户的小说
      },
      include: {
        chapters: {
          orderBy: { chapterNumber: 'asc' }
        },
        characters: true,
        outline: true
      }
    })

    if (!novel) {
      return NextResponse.json(
        { error: 'Novel not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true, data: novel })
  } catch (error) {
    console.error('Error fetching novel:', error)
    return NextResponse.json(
      { error: 'Failed to fetch novel' },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/novels/[id] - Update a novel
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

    // 验证请求数据
    const validatedData = updateNovelSchema.parse(body)

    // 检查小说是否属于当前用户
    const existing = await prisma.novel.findFirst({
      where: {
        id,
        userId
      }
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Novel not found or access denied' },
        { status: 404 }
      )
    }

    // 更新小说
    const novel = await prisma.novel.update({
      where: { id },
      data: validatedData
    })

    return NextResponse.json({ success: true, data: novel })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '参数验证失败', issues: error.issues },
        { status: 400 }
      )
    }
    console.error('Error updating novel:', error)
    return NextResponse.json(
      { error: 'Failed to update novel' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/novels/[id] - Delete a novel
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 获取当前用户 ID
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please login first' },
        { status: 401 }
      )
    }

    const { id } = await params

    // 先检查小说是否属于当前用户
    const novel = await prisma.novel.findFirst({
      where: {
        id,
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

    await prisma.novel.delete({
      where: { id }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting novel:', error)
    return NextResponse.json(
      { error: 'Failed to delete novel' },
      { status: 500 }
    )
  }
}
