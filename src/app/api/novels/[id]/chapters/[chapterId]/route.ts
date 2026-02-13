/**
 * 单个章节详情 API 路由
 *
 * GET /api/novels/[id]/chapters/[chapterId] - 获取单个章节详情
 * POST /api/novels/[id]/chapters/[chapterId] - 生成章节内容（使用 ?action=generate）
 * PATCH /api/novels/[id]/chapters/[chapterId] - 更新章节
 * DELETE /api/novels/[id]/chapters/[chapterId] - 删除章节
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { getCurrentUserId } from '@/lib/auth/session'
import { generateChapter, polishContent } from '@/lib/ai/langchain/tools/novel-tools'
import { nanoid } from 'nanoid'

/**
 * GET /api/novels/[id]/chapters/[chapterId] - 获取单个章节详情
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; chapterId: string }> }
) {
  try {
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please login first' },
        { status: 401 }
      )
    }

    const { id: novelId, chapterId } = await params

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

    // 获取章节详情
    const chapter = await prisma.chapter.findFirst({
      where: {
        id: chapterId,
        novelId,
      },
    })

    if (!chapter) {
      return NextResponse.json(
        { error: 'Chapter not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ chapter })
  } catch (error) {
    console.error('Error fetching chapter:', error)
    return NextResponse.json(
      { error: 'Failed to fetch chapter' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/novels/[id]/chapters/[chapterId] - 生成章节内容
 * 使用查询参数 ?action=generate 来触发生成功能
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; chapterId: string }> }
) {
  try {
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please login first' },
        { status: 401 }
      )
    }

    const { id: novelId, chapterId } = await params
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')

    // 如果不是 generate 操作，返回错误
    if (action !== 'generate') {
      return NextResponse.json(
        { error: 'Invalid action. Use ?action=generate' },
        { status: 400 }
      )
    }

    const body = await request.json()
    const { chapterOutline, previousChapter, wordCountTarget } = body

    // 验证小说是否属于当前用户
    const novel = await prisma.novel.findFirst({
      where: {
        id: novelId,
        userId,
      },
      include: {
        outline: true,
      },
    })

    if (!novel) {
      return NextResponse.json(
        { error: 'Novel not found or access denied' },
        { status: 404 }
      )
    }

    // 如果没有提供章节大纲，尝试从大纲中获取
    let outline = chapterOutline
    if (!outline && novel.outline) {
      const chapters = novel.outline.chapters as any[] || []
      // chapterId 可能是数字或章节号
      const chapterData = chapters.find((ch: any) =>
        ch.number === parseInt(chapterId) || ch.id === chapterId
      )
      if (chapterData) {
        outline = chapterData
      }
    }

    if (!outline) {
      return NextResponse.json(
        { error: 'Chapter outline not found. Please provide chapterOutline or ensure novel has an outline.' },
        { status: 400 }
      )
    }

    // 生成章节内容 using LangChain
    const content = await generateChapter({
      chapterTitle: outline.title || `第${outline.number || 1}章`,
      chapterNumber: outline.number || 1,
      outline: JSON.stringify({
        summary: outline.summary || '',
        keyEvents: outline.keyEvents || [],
        characters: outline.characters || [],
        location: outline.location || '',
        emotionalArc: outline.emotionalArc || ''
      }),
      genre: novel.genre,
      targetWords: wordCountTarget || 3000,
      previousContext: previousChapter?.content || undefined,
      characters: undefined
    })

    // 检查章节是否已存在
    const existing = await prisma.chapter.findFirst({
      where: {
        id: chapterId,
      },
      select: { id: true, chapterNumber: true },
    })

    let chapter
    if (existing) {
      // 更新现有章节
      chapter = await prisma.chapter.update({
        where: { id: chapterId },
        data: {
          title: outline.title || `第${existing.chapterNumber}章`,
          content,
          summary: outline.summary || '',
          wordCount: content.length,
          status: 'COMPLETED'
        }
      })
    } else {
      // 创建新章节
      chapter = await prisma.chapter.create({
        data: {
          id: chapterId,
          novelId,
          chapterNumber: outline.number || 1,
          title: outline.title || `第${outline.number || 1}章`,
          content,
          summary: outline.summary || '',
          wordCount: content.length,
          status: 'COMPLETED'
        }
      })
    }

    // 更新小说状态
    await prisma.novel.update({
      where: { id: novelId },
      data: { status: 'WRITING' }
    })

    return NextResponse.json({ chapter })
  } catch (error) {
    console.error('Error generating chapter:', error)
    return NextResponse.json(
      { error: 'Failed to generate chapter' },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/novels/[id]/chapters/[chapterId] - 更新章节
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; chapterId: string }> }
) {
  try {
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please login first' },
        { status: 401 }
      )
    }

    const { id: novelId, chapterId } = await params
    const body = await request.json()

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

    // 验证章节存在
    const existing = await prisma.chapter.findFirst({
      where: {
        id: chapterId,
        novelId,
      },
      select: { id: true },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Chapter not found' },
        { status: 404 }
      )
    }

    // 如果包含 polish 操作，使用 LangChain 润色
    if (body.action === 'polish' && body.content) {
      try {
        const polishedContent = await polishContent({
          content: body.content,
          scope: body.scope || 'full',
          focus: body.focus || 'all',
          style: body.style || 'literary'
        })

        // 更新章节为润色后的内容
        const chapter = await prisma.chapter.update({
          where: { id: chapterId },
          data: {
            content: polishedContent,
            wordCount: polishedContent.length
          },
        })

        return NextResponse.json({ chapter })
      } catch (error) {
        console.error('Error polishing content:', error)
        return NextResponse.json(
          { error: 'Failed to polish content' },
          { status: 500 }
        )
      }
    }

    // 普通更新章节
    const chapter = await prisma.chapter.update({
      where: { id: chapterId },
      data: {
        ...(body.title !== undefined && { title: body.title }),
        ...(body.content !== undefined && {
          content: body.content,
          wordCount: body.content.length
        }),
        ...(body.summary !== undefined && { summary: body.summary }),
        ...(body.status !== undefined && { status: body.status }),
      },
    })

    return NextResponse.json({ chapter })
  } catch (error) {
    console.error('Error updating chapter:', error)
    return NextResponse.json(
      { error: 'Failed to update chapter' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/novels/[id]/chapters/[chapterId] - 删除章节
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; chapterId: string }> }
) {
  try {
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please login first' },
        { status: 401 }
      )
    }

    const { id: novelId, chapterId } = await params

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

    // 验证章节存在
    const existing = await prisma.chapter.findFirst({
      where: {
        id: chapterId,
        novelId,
      },
      select: { id: true },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Chapter not found' },
        { status: 404 }
      )
    }

    // 删除章节
    await prisma.chapter.delete({
      where: { id: chapterId },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting chapter:', error)
    return NextResponse.json(
      { error: 'Failed to delete chapter' },
      { status: 500 }
    )
  }
}
