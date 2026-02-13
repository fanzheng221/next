import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { getCurrentUserId } from '@/lib/auth/session'

/**
 * GET /api/novels/[id]/export - Export novel as text file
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

    // Fetch novel with all chapters
    const novel = await prisma.novel.findFirst({
      where: {
        id,
        userId
      },
      include: {
        chapters: {
          orderBy: { chapterNumber: 'asc' }
        }
      }
    })

    if (!novel) {
      return NextResponse.json(
        { error: 'Novel not found or access denied' },
        { status: 404 }
      )
    }

    // Build text content
    let content = ''

    // Title and metadata
    content += `${novel.title}\n`
    content += `${'='.repeat(novel.title.length)}\n\n`

    if (novel.subtitle) {
      content += `${novel.subtitle}\n\n`
    }

    if (novel.description) {
      content += `简介：\n${novel.description}\n\n`
    }

    content += `类型：${novel.genre}\n`
    content += `风格：${novel.style}\n\n`
    content += `${'-'.repeat(50)}\n\n`

    // Chapters
    if (novel.chapters.length > 0) {
      for (const chapter of novel.chapters) {
        content += `第 ${chapter.chapterNumber} 章：${chapter.title}\n\n`
        content += `${chapter.content}\n\n`
        content += `${'-'.repeat(50)}\n\n`
      }
    } else {
      content += '暂无章节内容\n'
    }

    // Return as downloadable text file
    return new NextResponse(content, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(novel.title)}.txt"`
      }
    })
  } catch (error) {
    console.error('Error exporting novel:', error)
    return NextResponse.json(
      { error: 'Failed to export novel' },
      { status: 500 }
    )
  }
}
