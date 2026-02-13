/**
 * 分镜场景 API 路由
 *
 * GET /api/storyboards/[id]/scenes - 获取分镜的场景列表
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { getCurrentUserId } from '@/lib/auth/session'

/**
 * GET /api/storyboards/[id]/scenes - 获取分镜的场景列表
 */
export async function GET(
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

    // 先检查分镜是否属于当前用户
    const storyboard = await prisma.storyboard.findFirst({
      where: {
        id: storyboardId,
        novel: {
          userId,
        },
      },
      select: { id: true, shots: true },
    })

    if (!storyboard) {
      return NextResponse.json(
        { error: 'Storyboard not found or access denied' },
        { status: 404 }
      )
    }

    // 从 shots 数组中提取场景信息
    const shots = storyboard.shots as any[] || []
    const scenesMap = new Map()

    shots.forEach((shot: any) => {
      const sceneKey = `${shot.chapterId || shot.chapterNumber}_${shot.sceneNumber}`
      if (!scenesMap.has(sceneKey)) {
        scenesMap.set(sceneKey, {
          id: sceneKey,
          chapterNumber: shot.chapterNumber,
          sceneNumber: shot.sceneNumber,
          title: shot.title || `场景 ${shot.sceneNumber}`,
          description: shot.description || '',
          location: shot.location || '',
          timeOfDay: shot.timeOfDay || '',
          mood: shot.mood || '',
          shotCount: 0,
        })
      }
      const scene = scenesMap.get(sceneKey)
      scene.shotCount++
    })

    const scenes = Array.from(scenesMap.values()).sort((a, b) => {
      if (a.chapterNumber !== b.chapterNumber) {
        return a.chapterNumber - b.chapterNumber
      }
      return a.sceneNumber - b.sceneNumber
    })

    return NextResponse.json({ scenes })
  } catch (error) {
    console.error('Error fetching scenes:', error)
    return NextResponse.json(
      { error: 'Failed to fetch scenes' },
      { status: 500 }
    )
  }
}
