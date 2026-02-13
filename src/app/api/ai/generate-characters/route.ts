/**
 * AI 生成人物 API
 * POST /api/ai/generate-characters
 */

import { NextRequest, NextResponse } from 'next/server'
import { aiService } from '@/lib/ai'
import { z } from 'zod'

const generateCharactersSchema = z.object({
  genre: z.string().min(1, '类型不能为空'),
  theme: z.string().min(1, '主题不能为空'),
  count: z.number().int().min(1).max(10).optional().default(3),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const params = generateCharactersSchema.parse(body)

    const characters = await aiService.generateCharacters(params)

    return NextResponse.json({
      success: true,
      data: { characters },
    })
  } catch (error) {
    console.error('Generate characters error:', error)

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
        error: error instanceof Error ? error.message : '生成人物失败',
      },
      { status: 500 }
    )
  }
}
