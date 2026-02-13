import { NextRequest, NextResponse } from 'next/server'
import { generateShots } from '@/lib/ai/langchain/tools/storyboard-tools'
import { getCurrentUserId } from '@/lib/auth/session'

/**
 * POST /api/storyboards/shots - Plan shots for a scene
 */
export async function POST(request: NextRequest) {
  try {
    // 获取当前用户 ID
    const userId = await getCurrentUserId()

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please login first' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { scene, visualStyle } = body

    if (!scene) {
      return NextResponse.json(
        { error: 'Missing required field: scene' },
        { status: 400 }
      )
    }

    // Plan shots for the scene using LangChain
    const result = await generateShots({
      scene,
      visualStyle: visualStyle || 'cinematic'
    })

    return NextResponse.json({ shots: result.shots })
  } catch (error) {
    console.error('Error planning shots:', error)
    return NextResponse.json(
      { error: 'Failed to plan shots' },
      { status: 500 }
    )
  }
}
