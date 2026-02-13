/**
 * 分镜图像生成 API 路由
 *
 * POST /api/storyboards/[id]/generate-images - 生成镜头图像
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { getCurrentUserId } from '@/lib/auth/session'
import { aiService } from '@/lib/ai'
import { z } from 'zod'

// 生成图像的验证 schema
const generateImagesSchema = z.object({
  shotIds: z.array(z.string()).min(1, 'At least one shot ID is required'),
})

/**
 * 将图片 Buffer 转换为 base64 data URL
 * 这样可以避免文件存储问题，图片数据直接存储在数据库中
 */
function bufferToDataUrl(buffer: Buffer, mimeType: string = 'image/png'): string {
  const base64 = buffer.toString('base64')
  return `data:${mimeType};base64,${base64}`
}

/**
 * POST /api/storyboards/[id]/generate-images - 生成镜头图像
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please login first' },
        { status: 401 }
      )
    }

    const { id: storyboardId } = await params
    const body = await request.json()

    // 验证输入
    const validatedData = generateImagesSchema.parse(body)

    // 先检查分镜是否属于当前用户
    const storyboard = await prisma.storyboard.findFirst({
      where: {
        id: storyboardId,
        novel: {
          userId,
        },
      },
      select: { id: true, shots: true, status: true },
    })

    if (!storyboard) {
      return NextResponse.json(
        { error: 'Storyboard not found or access denied' },
        { status: 404 }
      )
    }

    const shots = storyboard.shots as any[] || []

    // 更新状态为生成中
    await prisma.storyboard.update({
      where: { id: storyboardId },
      data: { status: 'GENERATING' },
    })

    // 生成图像
    const results = []
    for (const shotId of validatedData.shotIds) {
      const shot = shots.find(s => s.id === shotId)
      if (!shot) {
        results.push({ shotId, success: false, error: 'Shot not found' })
        continue
      }

      try {
        // 使用 imagePrompt 或 description 作为生成提示词
        const prompt = shot.imagePrompt || shot.description || 'A scene from a story'

        // 调用 AI 服务生成图像
        // 注意：aiService.generateImage 第一个参数是 prompt，第二个是 options
        const imageResult = await aiService.generateImage(
          prompt,
          {
            negativePrompt: 'low quality, blurry, distorted, ugly, bad composition',
          }
        )

        if (imageResult.success && imageResult.image) {
          // 转换为 base64 data URL，避免文件存储问题
          const imageUrl = bufferToDataUrl(imageResult.image, 'image/png')

          // 更新镜头的 imageUrl
          const shotIndex = shots.findIndex(s => s.id === shotId)
          if (shotIndex !== -1) {
            shots[shotIndex].imageUrl = imageUrl
          }
          results.push({ shotId, success: true, imageUrl })
        } else {
          results.push({ shotId, success: false, error: imageResult.error || 'Failed to generate image' })
        }
      } catch (error) {
        console.error(`Error generating image for shot ${shotId}:`, error)
        results.push({ shotId, success: false, error: error instanceof Error ? error.message : 'Generation failed' })
      }
    }

    // 保存更新后的镜头
    await prisma.storyboard.update({
      where: { id: storyboardId },
      data: {
        shots,
        status: 'COMPLETED',
      },
    })

    return NextResponse.json({
      success: true,
      results,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues[0]?.message || 'Invalid input' },
        { status: 400 }
      )
    }

    console.error('Error generating images:', error)

    // 更新状态为失败
    try {
      await prisma.storyboard.update({
        where: { id: (await params).id },
        data: { status: 'PENDING' },
      })
    } catch {}

    return NextResponse.json(
      { error: 'Failed to generate images' },
      { status: 500 }
    )
  }
}
