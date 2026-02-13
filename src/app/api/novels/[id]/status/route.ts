/**
 * 小说状态更新 API 路由
 *
 * PATCH /api/novels/[id]/status - 更新小说状态
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { getCurrentUserId } from '@/lib/auth/session'
import { z } from 'zod'

// 更新状态的验证 schema
const updateStatusSchema = z.object({
  status: z.enum(['DRAFT', 'OUTLINE', 'WRITING', 'COMPLETED', 'PUBLISHED']),
})

/**
 * PATCH /api/novels/[id]/status - 更新小说状态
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

    // 先验证小说是否属于当前用户
    const existing = await prisma.novel.findFirst({
      where: {
        id,
        userId,
      },
      select: { id: true },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Novel not found or access denied' },
        { status: 404 }
      )
    }

    // 更新小说状态
    const novel = await prisma.novel.update({
      where: { id },
      data: {
        status: validatedData.status,
      },
    })

    return NextResponse.json({ novel })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues[0]?.message || 'Invalid input' },
        { status: 400 }
      )
    }

    console.error('Error updating novel status:', error)
    return NextResponse.json(
      { error: 'Failed to update novel status' },
      { status: 500 }
    )
  }
}
