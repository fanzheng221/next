/**
 * 单个角色 API 路由
 *
 * PATCH /api/novels/[id]/characters/[characterId] - 更新角色
 * DELETE /api/novels/[id]/characters/[characterId] - 删除角色
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { getCurrentUserId } from '@/lib/auth/session'

/**
 * PATCH /api/novels/[id]/characters/[characterId] - 更新角色
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; characterId: string }> }
) {
  try {
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please login first' },
        { status: 401 }
      )
    }

    const { id: novelId, characterId } = await params
    const body = await request.json()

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

    // 验证角色存在
    const existing = await prisma.character.findFirst({
      where: {
        id: characterId,
        novelId,
      },
      select: { id: true },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Character not found' },
        { status: 404 }
      )
    }

    // 更新角色
    const character = await prisma.character.update({
      where: { id: characterId },
      data: {
        ...(body.name !== undefined && { name: body.name }),
        ...(body.role !== undefined && { role: body.role }),
        ...(body.appearance !== undefined && { appearance: body.appearance }),
        ...(body.personality !== undefined && { personality: body.personality }),
        ...(body.background !== undefined && { background: body.background }),
        ...(body.avatarPrompt !== undefined && { avatarPrompt: body.avatarPrompt }),
        ...(body.avatarUrl !== undefined && { avatarUrl: body.avatarUrl }),
      },
    })

    return NextResponse.json({ character })
  } catch (error) {
    console.error('Error updating character:', error)
    return NextResponse.json(
      { error: 'Failed to update character' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/novels/[id]/characters/[characterId] - 删除角色
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; characterId: string }> }
) {
  try {
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please login first' },
        { status: 401 }
      )
    }

    const { id: novelId, characterId } = await params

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

    // 验证角色存在
    const existing = await prisma.character.findFirst({
      where: {
        id: characterId,
        novelId,
      },
      select: { id: true },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Character not found' },
        { status: 404 }
      )
    }

    // 删除角色
    await prisma.character.delete({
      where: { id: characterId },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting character:', error)
    return NextResponse.json(
      { error: 'Failed to delete character' },
      { status: 500 }
    )
  }
}
