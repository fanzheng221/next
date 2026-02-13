import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db/prisma'
import { aiService } from '@/lib/ai'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { v4 as uuidv4 } from 'uuid'

/**
 * 生成角色多角度头像
 * POST /api/characters/[id]/generate-avatars
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: '未登录' }, { status: 401 })
    }

    const { id } = await params

    // 获取角色信息
    const character = await prisma.character.findUnique({
      where: { id },
      include: {
        novel: {
          select: {
            userId: true,
            genre: true,
          },
        },
      },
    })

    if (!character) {
      return NextResponse.json({ error: '角色不存在' }, { status: 404 })
    }

    // Check ownership - character can belong to a novel or be independent
    if (character.novel && character.novel.userId !== session.user.id) {
      return NextResponse.json({ error: '无权访问' }, { status: 403 })
    }

    // For independent characters, check userId directly
    if (!character.novel && character.userId !== session.user.id) {
      return NextResponse.json({ error: '无权访问' }, { status: 403 })
    }

    // 创建存储目录
    const storageDir = join(process.cwd(), 'public', 'character-avatars')
    await mkdir(storageDir, { recursive: true })

    const genre = character.novel?.genre || '通用'

    // 生成头像的函数
    const generateAvatar = async (
      type: 'front' | 'side' | 'back',
      expression?: 'neutral' | 'happy' | 'sad' | 'angry' | 'surprised'
    ): Promise<string | null> => {
      try {
        const prompt = buildAvatarPrompt(character.name, genre, character.appearance, character.role, type, expression)

        const result = await aiService.generateImage(prompt, {
          width: 512,
          height: 512,
        })

        if (result.success && result.image) {
          const filename = `character-${character.name}-${type}${expression ? '-' + expression : ''}-${uuidv4()}.png`
          const filepath = join(storageDir, filename)
          await writeFile(filepath, result.image)
          return `/character-avatars/${filename}`
        }
        return null
      } catch (error) {
        console.error(`生成头像失败 (${type}${expression ? '-' + expression : ''}):`, error)
        return null
      }
    }

    // 并发生成所有头像
    const [frontUrl, sideUrl, backUrl, neutralUrl, happyUrl, sadUrl, angryUrl, surprisedUrl] = await Promise.all([
      generateAvatar('front'),
      generateAvatar('side'),
      generateAvatar('back'),
      generateAvatar('front', 'neutral'),
      generateAvatar('front', 'happy'),
      generateAvatar('front', 'sad'),
      generateAvatar('front', 'angry'),
      generateAvatar('front', 'surprised'),
    ])

    // 构建 avatarUrls 对象
    const avatarUrls = {
      front: frontUrl || undefined,
      side: sideUrl || undefined,
      back: backUrl || undefined,
      expressions: {
        neutral: neutralUrl || undefined,
        happy: happyUrl || undefined,
        sad: sadUrl || undefined,
        angry: angryUrl || undefined,
        surprised: surprisedUrl || undefined,
      },
    }

    // 更新角色数据
    const updated = await prisma.character.update({
      where: { id },
      data: {
        avatarFrontUrl: frontUrl || undefined,
        avatarSideUrl: sideUrl || undefined,
        avatarBackUrl: backUrl || undefined,
        avatarNeutralUrl: neutralUrl || undefined,
        avatarHappyUrl: happyUrl || undefined,
        avatarSadUrl: sadUrl || undefined,
        avatarAngryUrl: angryUrl || undefined,
        avatarSurprisedUrl: surprisedUrl || undefined,
        avatarUrls: avatarUrls as any,
        avatarUrl: frontUrl || undefined, // 设置默认头像为正面头像
      },
    })

    return NextResponse.json({
      success: true,
      data: updated,
    })
  } catch (error) {
    console.error('生成角色头像失败:', error)
    return NextResponse.json({ error: '生成角色头像失败' }, { status: 500 })
  }
}

/**
 * 构建角色头像生成提示词
 */
function buildAvatarPrompt(
  name: string,
  genre: string,
  appearance: string,
  role: string,
  type: 'front' | 'side' | 'back',
  expression?: 'neutral' | 'happy' | 'sad' | 'angry' | 'surprised'
): string {
  const expressionMap = {
    neutral: 'neutral expression, calm',
    happy: 'happy expression, smiling',
    sad: 'sad expression, melancholy',
    angry: 'angry expression, fierce',
    surprised: 'surprised expression, shocked',
  }

  const angleMap = {
    front: 'front view, facing camera directly',
    side: 'side profile view, looking to the side',
    back: 'back view, showing back of character',
  }

  const expressionText = expression ? expressionMap[expression] : expressionMap.neutral
  const angleText = angleMap[type]

  return `Professional character portrait for ${genre} genre novel:

Character: ${name}
Role: ${role}
Appearance: ${appearance}

View: ${angleText}
Expression: ${expressionText}

Style requirements:
- Consistent character design for ${genre} genre
- High quality, detailed character art
- Professional illustration style
- Clean solid background (light gray or white)
- Sharp focus on character face and features
- Cinematic lighting, studio portrait quality
- No text, no watermark, no frame

Render in high detail, suitable for character reference sheet.`
}
