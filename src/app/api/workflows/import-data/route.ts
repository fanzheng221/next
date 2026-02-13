/**
 * 获取可导入的工作流数据
 *
 * GET /api/workflows/import-data
 * 返回用户的小说、分镜等可导入数据
 */

import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUserId } from '@/lib/auth/session'
import { prisma } from '@/lib/db/prisma'

export async function GET(request: NextRequest) {
  try {
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { success: false, error: '未授权 - 请先登录' },
        { status: 401 }
      )
    }

    // 获取用户的小说列表（包含大纲、章节、人物）
    const novels = await prisma.novel.findMany({
      where: { userId },
      include: {
        outline: true,
        chapters: {
          orderBy: { chapterNumber: 'asc' },
        },
        characters: true,
        storyboard: true,
      },
      orderBy: { updatedAt: 'desc' },
      take: 20,
    })

    // 获取用户的分镜列表
    const storyboards = await prisma.storyboard.findMany({
      where: {
        novel: {
          userId,
        },
      },
      include: {
        novel: {
          select: {
            id: true,
            title: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: 20,
    })

    // 转换数据格式
    const formattedNovels = novels.map(novel => ({
      id: novel.id,
      title: novel.title,
      genre: novel.genre,
      status: novel.status,
      hasOutline: !!novel.outline,
      hasCharacters: novel.characters.length > 0,
      chapterCount: novel.chapters.length,
      hasStoryboard: !!novel.storyboard,
      createdAt: novel.createdAt.toISOString(),
      updatedAt: novel.updatedAt.toISOString(),
      // 完整数据
      outline: novel.outline ? {
        summary: novel.outline.summary,
        theme: novel.outline.theme,
        worldBuilding: novel.outline.worldBuilding,
        chapters: novel.outline.chapters,
        conflicts: novel.outline.conflicts,
      } : null,
      chapters: novel.chapters.map(ch => ({
        chapterNumber: ch.chapterNumber,
        title: ch.title,
        content: ch.content,
        summary: ch.summary,
        wordCount: ch.wordCount,
      })),
      characters: novel.characters.map(char => ({
        name: char.name,
        role: char.role,
        appearance: char.appearance,
        personality: char.personality,
        background: char.background,
        avatarPrompt: char.avatarPrompt,
        avatarUrl: char.avatarUrl,
      })),
    }))

    const formattedStoryboards = storyboards.map(sb => ({
      id: sb.id,
      novelId: sb.novelId,
      novelTitle: sb.novel.title,
      visualStyle: sb.visualStyle,
      aspectRatio: sb.aspectRatio,
      status: sb.status,
      progress: sb.progress,
      // 解析 shots JSON
      shots: sb.shots,
      createdAt: sb.createdAt.toISOString(),
      updatedAt: sb.updatedAt.toISOString(),
    }))

    return NextResponse.json({
      success: true,
      data: {
        novels: formattedNovels,
        storyboards: formattedStoryboards,
      },
    })
  } catch (error) {
    console.error('获取导入数据失败:', error)
    return NextResponse.json(
      { success: false, error: '获取导入数据失败' },
      { status: 500 }
    )
  }
}
