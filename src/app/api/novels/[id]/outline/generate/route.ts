/**
 * 大纲生成 API 路由
 *
 * POST /api/novels/[id]/outline/generate - 生成大纲（别名路由）
 */

import { NextRequest, NextResponse } from 'next/server'
import { generateOutline } from '@/lib/ai/langchain/tools/novel-tools'
import { prisma } from '@/lib/db/prisma'
import { nanoid } from 'nanoid'
import { getCurrentUserId } from '@/lib/auth/session'

/**
 * POST /api/novels/[id]/outline/generate - 生成大纲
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

    const { id } = await params
    const body = await request.json()
    const {
      idea,
      chapterCount,
      worldBuilding
    } = body

    if (!idea) {
      return NextResponse.json(
        { error: 'Missing required field: idea' },
        { status: 400 }
      )
    }

    // 验证小说是否属于当前用户
    const novel = await prisma.novel.findFirst({
      where: {
        id,
        userId,
      },
    })

    if (!novel) {
      return NextResponse.json(
        { error: 'Novel not found or access denied' },
        { status: 404 }
      )
    }

    // 使用 LangChain 生成大纲
    const outlineResult = await generateOutline({
      title: novel.title,
      genre: novel.genre,
      theme: idea,
      chapterCount: chapterCount || 10,
    })

    // 保存大纲到数据库
    const savedOutline = await prisma.outline.create({
      data: {
        id: nanoid(),
        novelId: id,
        summary: outlineResult.summary || '',
        theme: idea || '',
        worldBuilding: outlineResult.worldBuilding || worldBuilding || '',
        chapters: outlineResult.chapters || [],
        conflicts: outlineResult.conflicts || []
      }
    })

    // 更新小说状态
    await prisma.novel.update({
      where: { id },
      data: { status: 'OUTLINE' }
    })

    return NextResponse.json({ outline: savedOutline })
  } catch (error) {
    console.error('Error generating outline:', error)
    return NextResponse.json(
      { error: 'Failed to generate outline' },
      { status: 500 }
    )
  }
}
