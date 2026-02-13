/**
 * AI 生成大纲 API
 * POST /api/ai/generate-outline
 */

import { NextRequest, NextResponse } from 'next/server'
import { aiService } from '@/lib/ai'
import { z } from 'zod'

const generateOutlineSchema = z.object({
  title: z.string().min(1, '标题不能为空'),
  genre: z.string().min(1, '类型不能为空'),
  theme: z.string().min(1, '主题不能为空'),
  chapterCount: z.number().int().min(1).max(100),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const params = generateOutlineSchema.parse(body)

    const outline = await aiService.generateNovelOutline(params)

    return NextResponse.json({
      success: true,
      data: { outline },
    })
  } catch (error) {
    console.error('Generate outline error:', error)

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
        error: error instanceof Error ? error.message : '生成大纲失败',
      },
      { status: 500 }
    )
  }
}
