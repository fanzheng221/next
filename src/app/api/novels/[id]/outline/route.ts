import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { nanoid } from 'nanoid'
import { generateOutline, generateChapter, generateCharacters } from '@/lib/ai/langchain/tools/novel-tools'
import { getCurrentUserId } from '@/lib/auth/session'

/**
 * POST /api/novels/[id]/outline - Generate outline for a novel
 * This endpoint now also generates characters and chapters automatically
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
    const body = await request.json()
    const {
      idea,
      chapterCount,
      worldBuilding
    } = body

    if (!idea) {
      return NextResponse.json(
        { error: 'Missing required field: idea' },
        { status: 400 }
      )
    }

    // Fetch novel
    const novel = await prisma.novel.findFirst({
      where: {
        id,
        userId
      }
    })

    if (!novel) {
      return NextResponse.json(
        { error: 'Novel not found or access denied' },
        { status: 404 }
      )
    }

    // Generate outline using LangChain
    const outline = await generateOutline({
      title: novel.title,
      genre: novel.genre,
      theme: idea,
      chapterCount: chapterCount || 10
    })

    // Save outline to database
    const savedOutline = await prisma.outline.create({
      data: {
        id: nanoid(),
        novelId: id,
        summary: outline.summary || '',
        theme: idea || '',
        worldBuilding: outline.worldBuilding || worldBuilding || '',
        chapters: outline.chapters || [],
        conflicts: outline.conflicts || []
      }
    })

    // Generate characters from outline (using LangChain)
    let charactersGenerated = 0
    try {
      const characters = await generateCharacters({
        genre: novel.genre,
        theme: idea,
        count: 3
      })

      for (const char of characters) {
        // Check if character already exists
        const existing = await prisma.character.findFirst({
          where: {
            novelId: id,
            name: char.name
          }
        })

        if (!existing) {
          await prisma.character.create({
            data: {
              id: nanoid(),
              novelId: id,
              name: char.name,
              role: char.role === 'protagonist' ? '主角' : char.role === 'antagonist' ? '反派' : '配角',
              appearance: char.appearance || '暂无描述',
              personality: char.personality || '暂无描述',
              background: char.background || ''
            }
          })
          charactersGenerated++
        }
      }
    } catch (error) {
      console.error('Failed to generate characters:', error)
      // Continue without characters
    }

    // Generate chapters from outline using LangChain
    let chaptersGenerated = 0
    if (outline.chapters && Array.isArray(outline.chapters)) {
      for (const chapterOutline of outline.chapters) {
        // Check if chapter already exists
        const chapterNumber = chapterOutline.number
        const existing = await prisma.chapter.findFirst({
          where: {
            novelId: id,
            chapterNumber: chapterNumber
          }
        })

        if (!existing) {
          const title = chapterOutline.title || `第${chapterNumber}章`

          // Generate chapter content using LangChain
          let content = ''
          try {
            content = await generateChapter({
              chapterTitle: title,
              chapterNumber: chapterNumber,
              outline: JSON.stringify({
                summary: chapterOutline.summary || '',
                keyEvents: chapterOutline.keyEvents || [],
                characters: chapterOutline.characters || [],
                location: chapterOutline.location || '',
                emotionalArc: chapterOutline.emotionalArc || ''
              }),
              genre: novel.genre,
              targetWords: 2000,
              previousContext: undefined,
              characters: undefined
            })
          } catch (error) {
            console.error(`Failed to generate content for chapter ${chapterNumber}:`, error)
            content = `# ${title}\n\n${chapterOutline.summary || '本章内容待生成...'}`
          }

          await prisma.chapter.create({
            data: {
              id: nanoid(),
              novelId: id,
              chapterNumber: chapterNumber,
              title: title,
              content: content,
              summary: chapterOutline.summary || '',
              wordCount: content.length,
              status: 'COMPLETED'
            }
          })
          chaptersGenerated++
        }
      }
    }

    // Update novel status to WRITING since we now have chapters
    await prisma.novel.update({
      where: { id },
      data: { status: 'WRITING' }
    })

    return NextResponse.json({
      outline: savedOutline,
      charactersGenerated,
      chaptersGenerated
    })
  } catch (error) {
    console.error('Error generating outline:', error)
    return NextResponse.json(
      { error: 'Failed to generate outline', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/novels/[id]/outline - Get novel outline
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const outline = await prisma.outline.findUnique({
      where: { novelId: id }
    })

    if (!outline) {
      return NextResponse.json(
        { error: 'Outline not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ outline })
  } catch (error) {
    console.error('Error fetching outline:', error)
    return NextResponse.json(
      { error: 'Failed to fetch outline' },
      { status: 500 }
    )
  }
}
