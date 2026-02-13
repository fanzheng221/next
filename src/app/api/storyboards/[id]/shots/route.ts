/**
 * 分镜镜头 API 路由
 *
 * GET /api/storyboards/[id]/shots - 获取分镜的镜头列表
 * POST /api/storyboards/[id]/shots - 添加镜头
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { getCurrentUserId } from '@/lib/auth/session'
import { z } from 'zod'
import { nanoid } from 'nanoid'

/**
 * GET /api/storyboards/[id]/shots - 获取分镜的镜头列表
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

    const shots = storyboard.shots as any[] || []

    return NextResponse.json({ shots })
  } catch (error) {
    console.error('Error fetching shots:', error)
    return NextResponse.json(
      { error: 'Failed to fetch shots' },
      { status: 500 }
    )
  }
}

// 添加镜头的验证 schema
const addShotSchema = z.object({
  sceneId: z.string().optional(),
  shot: z.object({
    sceneNumber: z.number(),
    shotNumber: z.number(),
    shotType: z.string(),
    angle: z.string().optional(),
    movement: z.string().optional(),
    duration: z.number(),
    description: z.string(),
    dialogue: z.string().optional(),
    audioPrompt: z.string().optional(),
    imagePrompt: z.string().optional(),
    imageUrl: z.string().optional(),
  }),
})

/**
 * POST /api/storyboards/[id]/shots - 添加镜头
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
    const validatedData = addShotSchema.parse(body)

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

    // 添加新镜头
    const newShot = {
      id: nanoid(),
      sceneId: validatedData.sceneId,
      ...validatedData.shot,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    const shots = storyboard.shots as any[] || []
    shots.push(newShot)

    // 更新分镜
    const updated = await prisma.storyboard.update({
      where: { id: storyboardId },
      data: { shots },
    })

    return NextResponse.json({ shot: newShot }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues[0]?.message || 'Invalid input' },
        { status: 400 }
      )
    }

    console.error('Error adding shot:', error)
    return NextResponse.json(
      { error: 'Failed to add shot' },
      { status: 500 }
    )
  }
}
