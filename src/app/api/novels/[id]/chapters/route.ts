import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { nanoid } from 'nanoid'
import { getCurrentUserId } from '@/lib/auth/session'
import { generateChapter } from '@/lib/ai/langchain/tools/novel-tools'

/**
 * POST /api/novels/[id]/chapters - Generate a chapter
 */
export async function POST(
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
    const body = await request.json()
    const { chapterOutline, previousChapter, wordCountTarget } = body

    if (!chapterOutline) {
      return NextResponse.json(
        { error: 'Missing required field: chapterOutline' },
        { status: 400 }
      )
    }

    // Fetch novel and verify ownership
    const novel = await prisma.novel.findFirst({
      where: {
        id,
        userId // 只能访问当前用户的小说
      }
    })

    if (!novel) {
      return NextResponse.json(
        { error: 'Novel not found or access denied' },
        { status: 404 }
      )
    }

    // Generate chapter content using LangChain
    const content = await generateChapter({
      chapterTitle: chapterOutline.title || `第${chapterOutline.number || 1}章`,
      chapterNumber: chapterOutline.number || 1,
      outline: JSON.stringify({
        summary: chapterOutline.summary || '',
        keyEvents: chapterOutline.keyEvents || [],
        characters: chapterOutline.characters || [],
        location: chapterOutline.location || '',
        emotionalArc: chapterOutline.emotionalArc || ''
      }),
      genre: novel.genre,
      targetWords: wordCountTarget || 3000,
      previousContext: previousChapter?.content || undefined,
      characters: undefined
    })

    // Save chapter to database
    const chapter = await prisma.chapter.create({
      data: {
        id: nanoid(),
        novelId: id,
        chapterNumber: chapterOutline.number,
        title: chapterOutline.title,
        content,
        summary: chapterOutline.summary,
        wordCount: content.length,
        status: 'COMPLETED'
      }
    })

    // Update novel status
    await prisma.novel.update({
      where: { id },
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
 * GET /api/novels/[id]/chapters - Get all chapters for a novel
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

    // 验证小说是否属于当前用户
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

    const chapters = await prisma.chapter.findMany({
      where: { novelId: id },
      orderBy: { chapterNumber: 'asc' }
    })

    return NextResponse.json({ chapters })
  } catch (error) {
    console.error('Error fetching chapters:', error)
    return NextResponse.json(
      { error: 'Failed to fetch chapters' },
      { status: 500 }
    )
  }
}
