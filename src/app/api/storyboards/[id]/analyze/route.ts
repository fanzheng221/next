/**
 * 分镜场景分析 API 路由
 *
 * POST /api/storyboards/[id]/analyze - 分析分镜场景
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { getCurrentUserId } from '@/lib/auth/session'
import { storyboardGenerator } from '@/modules/storyboard-generator'
import { z } from 'zod'

// 分析场景的验证 schema
const analyzeSchema = z.object({
  chapterIds: z.array(z.string()).optional(),
})

/**
 * POST /api/storyboards/[id]/analyze - 分析分镜场景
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
    const validatedData = analyzeSchema.parse(body)

    // 先检查分镜是否属于当前用户
    const storyboard = await prisma.storyboard.findFirst({
      where: {
        id: storyboardId,
        novel: {
          userId,
        },
      },
      include: {
        novel: {
          include: {
            chapters: {
              orderBy: { chapterNumber: 'asc' },
            },
          },
        },
      },
    })

    if (!storyboard) {
      return NextResponse.json(
        { error: 'Storyboard not found or access denied' },
        { status: 404 }
      )
    }

    // 获取要分析的章节
    let chaptersToAnalyze = storyboard.novel.chapters
    if (validatedData.chapterIds && validatedData.chapterIds.length > 0) {
      chaptersToAnalyze = chaptersToAnalyze.filter(ch =>
        validatedData.chapterIds!.includes(ch.id)
      )
    }

    // 转换为 storyboard-generator 需要的格式
    const chaptersForAnalysis = chaptersToAnalyze.map(ch => ({
      number: ch.chapterNumber,
      title: ch.title,
      content: ch.content,
    }))

    // 分析场景
    const analysisResult = await storyboardGenerator.analyzeScenes(
      chaptersForAnalysis,
      {
        visualStyle: storyboard.visualStyle,
        aspectRatio: (storyboard.aspectRatio || '16:9') as '16:9' | '9:16' | '4:3' | '1:1',
        shotDensity: 'medium',
        cameraStyle: 'cinematic',
      }
    )

    return NextResponse.json({
      scenes: analysisResult.scenes,
      success: true,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues[0]?.message || 'Invalid input' },
        { status: 400 }
      )
    }

    console.error('Error analyzing scenes:', error)
    return NextResponse.json(
      { error: 'Failed to analyze scenes' },
      { status: 500 }
    )
  }
}
