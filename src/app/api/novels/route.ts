import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { nanoid } from 'nanoid'
import { getCurrentUserId } from '@/lib/auth/session'

/**
 * POST /api/novels - Create a new novel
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
    const { title, subtitle, description, genre, style } = body

    if (!title || !genre || !style) {
      return NextResponse.json(
        { error: 'Missing required fields: title, genre, style' },
        { status: 400 }
      )
    }

    // Create novel in database with authenticated user
    const novel = await prisma.novel.create({
      data: {
        id: nanoid(),
        title,
        subtitle,
        description,
        genre,
        style,
        status: 'DRAFT',
        userId // 使用认证用户的 ID
      }
    })

    return NextResponse.json({ success: true, data: novel }, { status: 201 })
  } catch (error) {
    console.error('Error creating novel:', error)
    return NextResponse.json(
      { error: 'Failed to create novel' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/novels - List all novels for current user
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

    // 获取分页参数
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = parseInt(searchParams.get('pageSize') || '20')
    const skip = (page - 1) * pageSize

    // 获取总数
    const total = await prisma.novel.count({
      where: { userId }
    })

    // 获取小说列表
    const novels = await prisma.novel.findMany({
      where: { userId }, // 只返回当前用户的小说
      orderBy: { updatedAt: 'desc' },
      skip,
      take: pageSize,
      include: {
        chapters: {
          select: {
            id: true,
            chapterNumber: true,
            title: true,
            wordCount: true,
            status: true
          },
          orderBy: { chapterNumber: 'asc' }
        },
        _count: {
          select: { chapters: true }
        }
      }
    })

    return NextResponse.json({
      success: true,
      data: {
        novels,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize)
      }
    })
  } catch (error) {
    console.error('Error fetching novels:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch novels' },
      { status: 500 }
    )
  }
}
