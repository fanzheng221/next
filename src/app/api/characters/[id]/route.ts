import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db/prisma'
import { z } from 'zod'

// 角色更新验证 Schema
const updateCharacterSchema = z.object({
  name: z.string().min(1).optional(),
  role: z.string().min(1).optional(),
  appearance: z.string().min(1).optional(),
  personality: z.string().min(1).optional(),
  background: z.string().optional(),
  avatarPrompt: z.string().optional(),
  avatarUrl: z.string().optional(),
  avatarFrontUrl: z.string().optional(),
  avatarSideUrl: z.string().optional(),
  avatarBackUrl: z.string().optional(),
  avatarNeutralUrl: z.string().optional(),
  avatarHappyUrl: z.string().optional(),
  avatarSadUrl: z.string().optional(),
  avatarAngryUrl: z.string().optional(),
  avatarSurprisedUrl: z.string().optional(),
  avatarUrls: z.any().optional(),
})

// 获取单个角色详情
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: '未登录' }, { status: 401 })
    }

    const { id } = await params

    const character = await prisma.character.findUnique({
      where: { id },
      include: {
        novel: {
          select: {
            userId: true,
          },
        },
      },
    })

    if (!character) {
      return NextResponse.json({ error: '角色不存在' }, { status: 404 })
    }

    // 验证用户是否有权限访问该角色
    // Character can belong to a novel (check novel.userId) or be independent (check character.userId)
    if (character.novel && character.novel.userId !== session.user.id) {
      return NextResponse.json({ error: '无权访问' }, { status: 403 })
    }

    if (!character.novel && character.userId !== session.user.id) {
      return NextResponse.json({ error: '无权访问' }, { status: 403 })
    }

    return NextResponse.json({ success: true, data: character })
  } catch (error) {
    console.error('获取角色详情失败:', error)
    return NextResponse.json({ error: '获取角色详情失败' }, { status: 500 })
  }
}

// 更新角色
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: '未登录' }, { status: 401 })
    }

    const { id } = await params
    const body = await req.json()

    // 验证角色存在及权限
    const character = await prisma.character.findUnique({
      where: { id },
      include: {
        novel: {
          select: {
            userId: true,
          },
        },
      },
    })

    if (!character) {
      return NextResponse.json({ error: '角色不存在' }, { status: 404 })
    }

    // Check permission - novel character or independent character
    if (character.novel && character.novel.userId !== session.user.id) {
      return NextResponse.json({ error: '无权修改' }, { status: 403 })
    }

    if (!character.novel && character.userId !== session.user.id) {
      return NextResponse.json({ error: '无权修改' }, { status: 403 })
    }

    const validatedData = updateCharacterSchema.parse(body)

    const updated = await prisma.character.update({
      where: { id },
      data: validatedData,
    })

    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '参数验证失败', issues: error.issues },
        { status: 400 }
      )
    }
    console.error('更新角色失败:', error)
    return NextResponse.json({ error: '更新角色失败' }, { status: 500 })
  }
}

// 删除角色
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: '未登录' }, { status: 401 })
    }

    const { id } = await params

    // 验证角色存在及权限
    const character = await prisma.character.findUnique({
      where: { id },
      include: {
        novel: {
          select: {
            userId: true,
          },
        },
      },
    })

    if (!character) {
      return NextResponse.json({ error: '角色不存在' }, { status: 404 })
    }

    // Check permission - novel character or independent character
    if (character.novel && character.novel.userId !== session.user.id) {
      return NextResponse.json({ error: '无权删除' }, { status: 403 })
    }

    if (!character.novel && character.userId !== session.user.id) {
      return NextResponse.json({ error: '无权删除' }, { status: 403 })
    }

    await prisma.character.delete({
      where: { id },
    })

    return NextResponse.json({ success: true, message: '删除成功' })
  } catch (error) {
    console.error('删除角色失败:', error)
    return NextResponse.json({ error: '删除角色失败' }, { status: 500 })
  }
}
