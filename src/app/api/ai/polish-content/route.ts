/**
 * AI 内容润色 API
 * POST /api/ai/polish-content
 */

import { NextRequest, NextResponse } from 'next/server'
import { aiService } from '@/lib/ai'
import { z } from 'zod'

const polishContentSchema = z.object({
  content: z.string().min(1, '内容不能为空'),
  scope: z.enum(['opening', 'full', 'selection']),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const params = polishContentSchema.parse(body)

    const polished = await aiService.polishContent(params.content, params.scope)

    return NextResponse.json({
      success: true,
      data: { content: polished },
    })
  } catch (error) {
    console.error('Polish content error:', error)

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
        error: error instanceof Error ? error.message : '内容润色失败',
      },
      { status: 500 }
    )
  }
}
