import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db/prisma'
import { z } from 'zod'
import { nanoid } from 'nanoid'

// 角色创建验证 Schema - novelId 改为可选
const createCharacterSchema = z.object({
  novelId: z.string().optional(),
  name: z.string().min(1, '角色名称不能为空'),
  role: z.string().min(1, '角色定位不能为空'),
  appearance: z.string().min(1, '外貌描述不能为空'),
  personality: z.string().min(1, '性格特点不能为空'),
  background: z.string().optional(),
  avatarPrompt: z.string().optional(),
})

/**
 * GET /api/characters - 获取角色列表
 * 支持两种模式：
 * 1. novelId 存在：获取该小说的所有角色
 * 2. novelId 不存在：获取当前用户的所有独立角色（novelId 为 null）
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth()

    // 如果未登录，返回空数组而不是错误
    if (!session?.user) {
      return NextResponse.json({ success: true, data: [] })
    }

    const { searchParams } = new URL(req.url)
    const novelId = searchParams.get('novelId')

    let characters = []

    if (novelId) {
      // 模式1：获取指定小说的角色
      // 验证用户是否有权限访问该小说
      const novel = await prisma.novel.findFirst({
        where: {
          id: novelId,
          userId: session.user.id,
        },
      })

      if (!novel) {
        return NextResponse.json({ success: true, data: [] })
      }

      characters = await prisma.character.findMany({
        where: { novelId },
        orderBy: { createdAt: 'asc' },
      })
    } else {
      // 模式2：获取独立角色（不属于任何小说）
      characters = await prisma.character.findMany({
        where: {
          userId: session.user.id,
          novelId: null as any,
        },
        orderBy: { createdAt: 'asc' },
      })
    }

    return NextResponse.json({ success: true, data: characters })
  } catch (error) {
    console.error('获取角色列表失败:', error)
    return NextResponse.json({ success: true, data: [] })
  }
}

/**
 * POST /api/characters - 创建新角色
 * 支持两种模式：
 * 1. novelId 存在：创建属于某部小说的角色
 * 2. novelId 不存在：创建独立角色（存储 userId）
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: '未登录' }, { status: 401 })
    }

    const body = await req.json()
    const validatedData = createCharacterSchema.parse(body)

    // 如果指定了 novelId，验证权限
    if (validatedData.novelId) {
      const novel = await prisma.novel.findFirst({
        where: {
          id: validatedData.novelId,
          userId: session.user.id,
        },
      })

      if (!novel) {
        return NextResponse.json({ error: '小说不存在或无权访问' }, { status: 404 })
      }
    }

    const character = await prisma.character.create({
      data: {
        id: nanoid(),
        ...validatedData,
        userId: session.user.id, // 记录创建者
      },
    })

    return NextResponse.json({ success: true, data: character })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '参数验证失败', issues: error.issues },
        { status: 400 }
      )
    }
    console.error('创建角色失败:', error)
    return NextResponse.json({ error: '创建角色失败' }, { status: 500 })
  }
}
