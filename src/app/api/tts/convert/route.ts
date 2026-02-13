import { NextRequest, NextResponse } from 'next/server'
import { ttsService } from '@/lib/tts'

/**
 * POST /api/tts/convert - Convert text to speech
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { text, voice, rate, pitch, volume } = body

    if (!text) {
      return NextResponse.json(
        { error: 'Missing required field: text' },
        { status: 400 }
      )
    }

    // Convert text to speech
    const result = await ttsService.synthesize(text, {
      voice,
      rate,
      pitch,
      volume
    })

    if (!result.success) {
      throw new Error(result.error || 'Unknown error')
    }

    // Adapt to old response format if needed, or send new format
    return NextResponse.json({
      result: {
        audioUrl: result.url,
        duration: result.duration,
        wordCount: text.length
      }
    })
  } catch (error) {
    console.error('Error converting text to speech:', error)
    return NextResponse.json(
      { error: 'Failed to convert text to speech' },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/tts/convert - Batch convert multiple texts
 */
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { chapters, options } = body

    if (!chapters || !Array.isArray(chapters)) {
      return NextResponse.json(
        { error: 'Missing required field: chapters (array)' },
        { status: 400 }
      )
    }

    // Convert chapters one by one
    const results = await Promise.all(
      chapters.map((chapter: { content: string }) =>
        ttsService.synthesize(chapter.content || '', options)
      )
    )

    return NextResponse.json({ results })
  } catch (error) {
    console.error('Error in batch conversion:', error)
    return NextResponse.json(
      { error: 'Failed to convert texts to speech' },
      { status: 500 }
    )
  }
}
