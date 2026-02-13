/**
 * AI 场景分析 API
 * POST /api/ai/analyze-scene
 */

import { NextRequest, NextResponse } from 'next/server'
import { aiService } from '@/lib/ai'
import { z } from 'zod'

const analyzeSceneSchema = z.object({
  chapterContent: z.string().min(1, '章节内容不能为空'),
  chapterNumber: z.number().int().min(1),
  visualStyle: z.string().optional(),
  aspectRatio: z.string().optional(),
  shotDensity: z.enum(['sparse', 'medium', 'dense']).optional(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const params = analyzeSceneSchema.parse(body)

    const analysis = await aiService.analyzeChapterScenes(
      params.chapterContent,
      params.chapterNumber
    )

    return NextResponse.json({
      success: true,
      data: analysis,
    })
  } catch (error) {
    console.error('Analyze scene error:', error)

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          error: '参数验证失败',
          details: error.issues,
        },
        { status: 400 }
      )
    }

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '场景分析失败',
      },
      { status: 500 }
    )
  }
}
