/**
 * 小说角色 API 路由
 *
 * GET /api/novels/[id]/characters - 获取小说的所有角色
 * POST /api/novels/[id]/characters - 创建新角色
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { getCurrentUserId } from '@/lib/auth/session'
import { z } from 'zod'
import { nanoid } from 'nanoid'

// 创建角色的验证 schema
const createCharacterSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  role: z.string().min(1, 'Role is required'),
  appearance: z.string().min(1, 'Appearance is required'),
  personality: z.string().min(1, 'Personality is required'),
  background: z.string().optional(),
  avatarPrompt: z.string().optional(),
  avatarUrl: z.string().optional(),
})

/**
 * GET /api/novels/[id]/characters - 获取小说的所有角色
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

    const { id: novelId } = await params

    // 先验证小说是否属于当前用户
    const novel = await prisma.novel.findFirst({
      where: {
        id: novelId,
        userId,
      },
      select: { id: true },
    })

    if (!novel) {
      return NextResponse.json(
        { error: 'Novel not found or access denied' },
        { status: 404 }
      )
    }

    // 获取角色列表
    const characters = await prisma.character.findMany({
      where: { novelId },
      orderBy: { createdAt: 'asc' },
    })

    return NextResponse.json({ characters })
  } catch (error) {
    console.error('Error fetching characters:', error)
    return NextResponse.json(
      { error: 'Failed to fetch characters' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/novels/[id]/characters - 创建新角色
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

    const { id: novelId } = await params
    const body = await request.json()

    // 验证输入
    const validatedData = createCharacterSchema.parse(body)

    // 先验证小说是否属于当前用户
    const novel = await prisma.novel.findFirst({
      where: {
        id: novelId,
        userId,
      },
      select: { id: true },
    })

    if (!novel) {
      return NextResponse.json(
        { error: 'Novel not found or access denied' },
        { status: 404 }
      )
    }

    // 创建角色
    const character = await prisma.character.create({
      data: {
        id: nanoid(),
        novelId,
        name: validatedData.name,
        role: validatedData.role,
        appearance: validatedData.appearance,
        personality: validatedData.personality,
        background: validatedData.background,
        avatarPrompt: validatedData.avatarPrompt,
        avatarUrl: validatedData.avatarUrl,
      },
    })

    return NextResponse.json({ character }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues[0]?.message || 'Invalid input' },
        { status: 400 }
      )
    }

    console.error('Error creating character:', error)
    return NextResponse.json(
      { error: 'Failed to create character' },
      { status: 500 }
    )
  }
}
