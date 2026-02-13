/**
 * 图像生成 API 路由
 *
 * 提供简化的图像生成接口：
 * - 文本转图像
 * - 自动保存到本地
 * - 返回可访问的 URL
 */

import { NextRequest, NextResponse } from 'next/server'
import { aiService } from '@/lib/ai'
import { saveImageToLocal } from '@/lib/storage/image-storage'

/**
 * POST /api/images/generate - 生成图像
 */
export async function POST(request: NextRequest) {
  try {
    const { prompt, aspectRatio = '16:9' } = await request.json()

    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Invalid prompt parameter' },
        { status: 400 }
      )
    }

    // 转换 aspectRatio 为宽度和高度
    const dimensionMap: Record<string, { width: number; height: number }> = {
      '16:9': { width: 1920, height: 1080 },
      '9:16': { width: 1080, height: 1920 },
      '4:3': { width: 1440, height: 1080 },
      '1:1': { width: 1080, height: 1080 },
    }

    const dimensions = dimensionMap[aspectRatio] || dimensionMap['16:9']

    // 调用 AI 服务生成图像
    const result = await aiService.generateImage(prompt, {
      width: dimensions.width,
      height: dimensions.height,
    })

    if (!result.success || !result.image) {
      return NextResponse.json(
        {
          success: false,
          error: result.error || 'Failed to generate image',
        },
        { status: 500 }
      )
    }

    // 保存图像到本地
    const imageUrl = await saveImageToLocal(result.image, 'shot')

    return NextResponse.json({
      success: true,
      data: {
        imageUrl,
        prompt,
      },
    })
  } catch (error) {
    console.error('Image generation error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate image',
      },
      { status: 500 }
    )
  }
}
