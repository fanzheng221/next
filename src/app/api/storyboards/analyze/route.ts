import { NextRequest, NextResponse } from 'next/server'
import { analyzeChapter } from '@/lib/ai/langchain/tools/storyboard-tools'
import { getCurrentUserId } from '@/lib/auth/session'

/**
 * POST /api/storyboards/analyze - Analyze chapter content for scenes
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
    const { chapterContent, chapterNumber, visualStyle, shotCount } = body

    if (!chapterContent) {
      return NextResponse.json(
        { error: 'Missing required field: chapterContent' },
        { status: 400 }
      )
    }

    // Analyze chapter for scenes using LangChain
    const analysisResult = await analyzeChapter({
      chapterContent,
      chapterNumber: chapterNumber || 1,
      visualStyle: visualStyle || 'cinematic',
      shotCount: shotCount || 5
    })

    return NextResponse.json({ result: analysisResult })
  } catch (error) {
    console.error('Error analyzing chapter:', error)
    return NextResponse.json(
      { error: 'Failed to analyze chapter', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
