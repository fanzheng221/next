/**
 * AI 图像生成 API
 * POST /api/ai/generate-image
 */

import { NextRequest, NextResponse } from 'next/server'
import { aiService } from '@/lib/ai'
import { z } from 'zod'

const generateImageSchema = z.object({
  prompt: z.string().min(1, '提示词不能为空'),
  negativePrompt: z.string().optional(),
  width: z.number().int().min(256).max(2048).optional(),
  height: z.number().int().min(256).max(2048).optional(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const params = generateImageSchema.parse(body)

    const result = await aiService.generateImage(params.prompt, {
      negativePrompt: params.negativePrompt,
      width: params.width,
      height: params.height,
    })

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.error || '图像生成失败',
        },
        { status: 500 }
      )
    }

    // 如果返回的是 Buffer，转换为 base64
    if (result.image) {
      const base64Image = result.image.toString('base64')
      return NextResponse.json({
        success: true,
        data: {
          image: `data:image/png;base64,${base64Image}`,
        },
      })
    }

    // 如果返回的是 URL
    if (result.imageUrl) {
      return NextResponse.json({
        success: true,
        data: {
          imageUrl: result.imageUrl,
        },
      })
    }

    return NextResponse.json(
      {
        success: false,
        error: '未知的返回格式',
      },
      { status: 500 }
    )
  } catch (error) {
    console.error('Generate image error:', error)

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
        error: error instanceof Error ? error.message : '图像生成失败',
      },
      { status: 500 }
    )
  }
}
