/**
 * AI 生成图像提示词 API
 * POST /api/ai/generate-prompt
 */

import { NextRequest, NextResponse } from 'next/server'
import { aiService } from '@/lib/ai'
import { z } from 'zod'

const generatePromptSchema = z.object({
  scene: z.union([
    z.string(),
    z.object({
      location: z.string(),
      timeOfDay: z.string(),
      mood: z.string(),
      characters: z.array(z.string()),
      description: z.string(),
    }),
  ]),
  visualStyle: z.string().optional().default('cinematic'),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const params = generatePromptSchema.parse(body)

    let prompt: string

    if (typeof params.scene === 'string') {
      prompt = await aiService.generateShotPrompt(params.scene, params.visualStyle)
    } else {
      prompt = await aiService.generateSceneImagePrompt(params.scene, params.visualStyle)
    }

    return NextResponse.json({
      success: true,
      data: { prompt },
    })
  } catch (error) {
    console.error('Generate prompt error:', error)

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
        error: error instanceof Error ? error.message : '生成提示词失败',
      },
      { status: 500 }
    )
  }
}
