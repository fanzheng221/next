/**
 * AI 生成章节 API
 * POST /api/ai/generate-chapter
 */

import { NextRequest, NextResponse } from 'next/server'
import { aiService } from '@/lib/ai'
import { z } from 'zod'

const generateChapterSchema = z.object({
  outline: z.string().min(1, '大纲不能为空'),
  chapterTitle: z.string().min(1, '章节标题不能为空'),
  chapterNumber: z.number().int().min(1),
  previousContext: z.string().optional(),
  targetWords: z.number().int().min(100).max(10000).optional(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const params = generateChapterSchema.parse(body)

    const content = await aiService.generateChapterContent(params)

    return NextResponse.json({
      success: true,
      data: { content },
    })
  } catch (error) {
    console.error('Generate chapter error:', error)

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
        error: error instanceof Error ? error.message : '生成章节失败',
      },
      { status: 500 }
    )
  }
}
