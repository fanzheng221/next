import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { nanoid } from 'nanoid'
import { getCurrentUserId } from '@/lib/auth/session'
import { generateChapter } from '@/lib/ai/langchain/tools/novel-tools'

/**
 * POST /api/novels/[id]/chapters/generate - Generate all chapters from outline
 */
export async function POST(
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

    // Fetch novel with outline
    const novel = await prisma.novel.findFirst({
      where: {
        id,
        userId
      },
      include: {
        outline: true,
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

    if (!novel.outline) {
      return NextResponse.json(
        { error: 'Novel outline not found. Please generate outline first.' },
        { status: 400 }
      )
    }

    const outlineChapters = novel.outline.chapters as any[]
    if (!outlineChapters || outlineChapters.length === 0) {
      return NextResponse.json(
        { error: 'No chapters found in outline' },
        { status: 400 }
      )
    }

    // Check which chapters already exist
    const existingChapterNumbers = new Set(novel.chapters.map(c => c.chapterNumber))
    const chaptersToGenerate = outlineChapters.filter((c: any) => !existingChapterNumbers.has(c.number))

    if (chaptersToGenerate.length === 0) {
      return NextResponse.json(
        { error: 'All chapters already generated' },
        { status: 400 }
      )
    }

    // Generate chapters one by one
    const generatedChapters = []
    for (let i = 0; i < chaptersToGenerate.length; i++) {
      const chapterOutline = chaptersToGenerate[i]

      // Get previous chapter for context
      const previousChapter = i > 0
        ? novel.chapters.find(c => c.chapterNumber === chaptersToGenerate[i - 1].number)
        : null

      try {
        // Generate content using LangChain
        const content = await generateChapter({
          chapterTitle: chapterOutline.title,
          chapterNumber: chapterOutline.number,
          outline: JSON.stringify({
            summary: chapterOutline.summary,
            keyEvents: chapterOutline.keyEvents || [],
            characters: chapterOutline.characters || [],
            location: chapterOutline.location || '',
            emotionalArc: chapterOutline.emotionalArc || ''
          }),
          genre: novel.genre,
          targetWords: 3000,
          previousContext: previousChapter?.content || undefined,
          characters: undefined // Optional: pass character info if available
        })

        // Save chapter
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

        generatedChapters.push(chapter)
      } catch (error) {
        console.error(`Failed to generate chapter ${chapterOutline.number}:`, error)
        // Continue with next chapter even if one fails
      }
    }

    // Update novel status based on completion
    const allChaptersGenerated = generatedChapters.length === chaptersToGenerate.length
    if (allChaptersGenerated && generatedChapters.length === outlineChapters.length) {
      await prisma.novel.update({
        where: { id },
        data: { status: 'COMPLETED' }
      })
    } else {
      await prisma.novel.update({
        where: { id },
        data: { status: 'WRITING' }
      })
    }

    return NextResponse.json({
      success: true,
      generated: generatedChapters.length,
      total: chaptersToGenerate.length,
      chapters: generatedChapters
    })
  } catch (error) {
    console.error('Error generating chapters:', error)
    return NextResponse.json(
      { error: 'Failed to generate chapters' },
      { status: 500 }
    )
  }
}
