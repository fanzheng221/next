import { NextRequest, NextResponse } from 'next/server'
import { ttsService } from '@/lib/tts'

/**
 * GET /api/tts/voices - Get available TTS voices
 */
export async function GET(request: NextRequest) {
  try {
    const voices = ttsService.getAvailableVoices()
    return NextResponse.json({ voices })
  } catch (error) {
    console.error('Error fetching voices:', error)
    return NextResponse.json(
      { error: 'Failed to fetch available voices' },
      { status: 500 }
    )
  }
}
