/**
 * LangChain 测试 API
 *
 * 演示如何使用函数式 LangChain 链
 */

import { NextRequest, NextResponse } from 'next/server'
import { generateNovel, type NovelChainInput } from '@/lib/ai/langchain/chains/novel-chain'
import { initLangSmith } from '@/lib/ai/langchain/config'

// 初始化 LangSmith (只需一次)
initLangSmith()

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const {
      title,
      genre,
      theme,
      chapterCount = 3,
    } = body as NovelChainInput

    // 验证输入
    if (!title || !genre || !theme) {
      return NextResponse.json(
        { error: 'Missing required fields: title, genre, theme' },
        { status: 400 }
      )
    }

    // 进度回调（可选）
    const progressSteps: string[] = []
    const onProgress = (step: string, progress: number) => {
      console.log(`[${progress}%] ${step}`)
      progressSteps.push(`[${progress}%] ${step}`)
    }

    // 执行链
    const result = await generateNovel({
      title,
      genre,
      theme,
      chapterCount,
      onProgress,
    })

    return NextResponse.json({
      success: true,
      data: {
        outline: result.outline,
        characters: result.characters,
        chapters: result.chapters.map(ch => ({
          number: ch.number,
          title: ch.title,
          wordCount: ch.content.length,
        })),
        progress: progressSteps,
      },
      meta: {
        generatedAt: new Date().toISOString(),
        langsmithProject: process.env.LANGCHAIN_PROJECT,
        langsmithEnabled: !!process.env.LANGCHAIN_API_KEY,
      },
    })
  } catch (error) {
    console.error('LangChain test error:', error)
    return NextResponse.json(
      {
        error: 'Failed to generate novel',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'LangChain Test API',
    usage: {
      method: 'POST',
      body: {
        title: 'string (required)',
        genre: 'string (required)',
        theme: 'string (required)',
        chapterCount: 'number (optional, default: 3)',
      },
      example: {
        title: '我的修仙之路',
        genre: '玄幻',
        theme: '成长与冒险',
        chapterCount: 5,
      },
    },
    langsmith: {
      enabled: !!process.env.LANGCHAIN_API_KEY,
      project: process.env.LANGCHAIN_PROJECT,
      url: `https://smith.langchain.com/${process.env.LANGCHAIN_PROJECT}`,
    },
  })
}
