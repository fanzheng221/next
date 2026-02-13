/**
 * 分镜状态更新 API 路由
 *
 * PATCH /api/storyboards/[id]/status - 更新分镜状态
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { getCurrentUserId } from '@/lib/auth/session'
import { z } from 'zod'

// 更新状态的验证 schema
const updateStatusSchema = z.object({
  status: z.enum(['PENDING', 'ANALYZING', 'GENERATING', 'REVIEW', 'COMPLETED']),
})

/**
 * PATCH /api/storyboards/[id]/status - 更新分镜状态
 */
export async function PATCH(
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

    const { id } = await params
    const body = await request.json()

    // 验证输入
    const validatedData = updateStatusSchema.parse(body)

    // 先检查分镜是否属于当前用户
    const existing = await prisma.storyboard.findFirst({
      where: {
        id,
        novel: {
          userId,
        },
      },
      select: { id: true },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Storyboard not found or access denied' },
        { status: 404 }
      )
    }

    // 更新分镜状态
    const storyboard = await prisma.storyboard.update({
      where: { id },
      data: {
        status: validatedData.status,
      },
      include: {
        novel: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    })

    return NextResponse.json({ storyboard })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues[0]?.message || 'Invalid input' },
        { status: 400 }
      )
    }

    console.error('Error updating storyboard status:', error)
    return NextResponse.json(
      { error: 'Failed to update storyboard status' },
      { status: 500 }
    )
  }
}
