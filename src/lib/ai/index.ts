/**
 * 统一AI服务接口层
 *
 * 为所有AI服务提供统一的调用接口，简化业务代码
 * 支持小说生成、分镜分析、图像生成、语音合成
 *
 * 注意：此模块仅限服务器端使用，客户端需要通过 API 路由调用
 *
 * 服务分工：
 * - 智谱 AI：小说生成（大纲、章节）、通用文本生成
 * - Gemini：图像相关（场景分析、图像提示词、角色一致性检查、图像生成）
 */

// ============ 导入各AI服务 ============

// 智谱AI - 文本生成（小说生成专用）
import {
  generateText as zhipuGenerateText,
  generateTextStream as zhipuGenerateTextStream,
  analyzeImage as zhipuAnalyzeImage,
  analyzeImages as zhipuAnalyzeImages,
  generateOutline,
  generateChapter,
  type ChatMessage,
} from '@/lib/ai/zhipuai/client'

// Gemini - 图像相关功能（场景分析、图像提示词、角色一致性、图像生成）
import {
  analyzeScene as geminiAnalyzeScene,
  generateShotsForScene as geminiGenerateShotsForScene,
  generateImagePrompt,
  checkCharacterConsistency,
  generateImage as geminiGenerateImage,
} from '@/lib/ai/gemini/client'

// Veo - 视频生成（Veo 3.1）
export { veoService } from '@/lib/ai/gemini/veo'
export type {
  VeoService,
  VeoVideoConfig,
  VeoReferenceImage,
  VeoGenerateResult,
} from '@/lib/ai/gemini/veo'

// ============ 类型定义 ============

export interface TextGenerationOptions {
  model?: 'glm-4' | 'glm-4-flash'
  temperature?: number
  maxTokens?: number
  stream?: boolean
}

export interface NovelOutlineOptions {
  title: string
  genre: string
  theme: string
  chapterCount: number
}

export interface ChapterGenerationOptions {
  outline: string
  chapterTitle: string
  chapterNumber: number
  previousContext?: string
  targetWords?: number
}

export interface ImageGenerationOptions {
  prompt?: string  // Optional since it's passed as first parameter to generateImage()
  negativePrompt?: string
  width?: number
  height?: number
  steps?: number
  cfgScale?: number
}

export interface SpeechGenerationOptions {
  voice?: string
  rate?: number
  pitch?: number
}

export interface SceneAnalysisOptions {
  visualStyle?: string
  aspectRatio?: string
  shotDensity?: 'sparse' | 'medium' | 'dense'
}

// ============ 统一接口 ============

export class AIService {
  // ============ 文本生成（智谱 AI）============

  /**
   * 生成文本（通用）
   * 默认使用智谱 AI，适合小说生成等中文文本任务
   */
  async generateText(
    messages: Array<{ role: string; content: string }>,
    options?: TextGenerationOptions
  ): Promise<string> {
    const result = await zhipuGenerateText(messages as ChatMessage[], {
      model: options?.model || 'glm-4-flash',
      temperature: options?.temperature,
      maxTokens: options?.maxTokens,
    })
    return result || ''
  }

  /**
   * 生成文本（流式）
   * 使用智谱 AI 的流式生成能力
   */
  async generateTextStream(
    messages: Array<{ role: string; content: string }>,
    onChunk: (chunk: string) => void,
    options?: TextGenerationOptions
  ): Promise<void> {
    await zhipuGenerateTextStream(messages as ChatMessage[], onChunk, {
      model: options?.model || 'glm-4-air',
      temperature: options?.temperature,
      maxTokens: options?.maxTokens,
    })
  }

  // ============ 小说生成（智谱 AI）============

  /**
   * 生成小说大纲
   * 使用智谱 AI，专门针对中文小说创作优化
   */
  async generateNovelOutline(options: NovelOutlineOptions): Promise<string> {
    const result = await generateOutline(options)
    return result || ''
  }

  /**
   * 生成章节内容
   * 使用智谱 AI，支持长文本生成
   */
  async generateChapterContent(options: ChapterGenerationOptions): Promise<string> {
    const result = await generateChapter(options)
    return result || ''
  }

  /**
   * 生成主要人物
   * 使用智谱 AI 生成小说的主要角色设定
   */
  async generateCharacters(params: { genre: string; theme: string; count?: number }): Promise<any[]> {
    const systemPrompt = `你是一位专业小说作家，擅长创作${params.genre}题材作品。请生成符合题材的人物设定。`

    const userPrompt = `
主题: ${params.theme}
题材: ${params.genre}
人物数量: ${params.count || 3}

请生成${params.count || 3}个主要人物，每个人物包含：
1. 姓名
2. 角色定位（主角/反派/配角）
3. 外貌描述
4. 性格特点
5. 背景故事

请以JSON数组格式返回，格式如下：
[
  {
    "name": "人物姓名",
    "role": "protagonist|antagonist|supporting",
    "appearance": "外貌描述",
    "personality": "性格特点",
    "background": "背景故事"
  }
]`

    const result = await this.generateText(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      { model: 'glm-4-flash', temperature: 0.8, maxTokens: 4000 }
    )

    try {
      // 尝试提取JSON
      const jsonMatch = result.match(/\[[\s\S]*\]/)
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0])
      }
      return []
    } catch {
      console.error('Failed to parse character generation result')
      return []
    }
  }

  /**
   * 润色内容
   * 使用智谱 AI 优化文本质量
   */
  async polishContent(content: string, scope: 'opening' | 'full' | 'selection'): Promise<string> {
    const promptMap = {
      opening: '请优化以下小说开篇，使其更具吸引力，增强开篇的悬念和吸引力，优化文笔和表达。',
      full: '请对以下小说章节进行全面润色优化：改善文笔表达，增强描写细节，调整节奏和氛围。',
      selection: '请优化以下段落：改善文笔，增强表达效果。'
    }

    const result = await this.generateText(
      [
        {
          role: 'system',
          content: '你是一位专业编辑，擅长优化小说文笔，特别是中文文学创作。'
        },
        {
          role: 'user',
          content: `${promptMap[scope]}\n\n${content}`
        }
      ],
      { model: 'glm-4-flash', temperature: 0.5, maxTokens: 8000 }
    )

    return result
  }

  /**
   * 更新创作记忆
   * 分析章节内容，提取人物发展、情节进展、伏笔等信息
   */
  async updateCreationMemory(chapter: string, chapterNumber: number): Promise<any> {
    const result = await this.generateText(
      [
        {
          role: 'system',
          content: '分析小说章节，提取创作记忆信息。返回JSON格式。'
        },
        {
          role: 'user',
          content: `分析第${chapterNumber}章，提取以下信息：
1. 人物发展 (性格、情绪变化、关系变化)
2. 情节进展 (新事件、转折点)
3. 伏笔 (新埋下的伏笔)
4. 世界观细节 (新设定的世界观信息)

章节内容:
${chapter}

返回JSON格式:
{
  "characterDevelopments": [{"name": "角色名", "changes": "变化描述", "newTraits": ["新特质"]}],
  "plotPoints": ["情节点1", "情节点2"],
  "foreshadowing": [{"content": "伏笔内容", "resolved": false}],
  "worldFacts": ["世界观细节1", "世界观细节2"]
}`
        }
      ],
      { model: 'glm-4-flash', temperature: 0.3, maxTokens: 4000 }
    )

    try {
      // 尝试提取JSON
      const jsonMatch = result.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0])
      }
      return {
        characterDevelopments: [],
        plotPoints: [],
        foreshadowing: [],
        worldFacts: []
      }
    } catch {
      console.error('Failed to parse memory update result')
      return {
        characterDevelopments: [],
        plotPoints: [],
        foreshadowing: [],
        worldFacts: []
      }
    }
  }

  // ============ 图像分析（智谱 AI GLM-4V）============

  /**
   * 分析单张图片
   * 使用智谱 GLM-4V 视觉模型
   */
  async analyzeImage(imageUrl: string, prompt: string): Promise<string> {
    const result = await zhipuAnalyzeImage(imageUrl, prompt)
    return result || ''
  }

  /**
   * 分析多张图片
   * 使用智谱 GLM-4V 批量分析能力
   */
  async analyzeImages(images: Array<{ url: string; description?: string }>, prompt: string): Promise<string> {
    const result = await zhipuAnalyzeImages(images, prompt)
    return result || ''
  }

  // ============ 场景分析（Gemini 3 Flash）============

  /**
   * 分析场景用于分镜板生成
   * 使用 Gemini 3 Flash 分析章节内容并提取场景信息
   */
  async analyzeSceneForStoryboard(
    chapterContent: string,
    options?: SceneAnalysisOptions
  ): Promise<string> {
    const result = await geminiAnalyzeScene(chapterContent, {
      visualStyle: options?.visualStyle || 'cinematic',
      shotCount: this.getShotCountFromDensity(options?.shotDensity || 'medium'),
    })
    return result || ''
  }

  /**
   * 分析章节提取场景（使用 Gemini 3 Flash）
   * 使用 Gemini 3 Flash 分析章节内容并提取场景信息
   */
  private getShotCountFromDensity(density?: 'sparse' | 'medium' | 'dense'): number {
    switch (density) {
      case 'sparse': return 3
      case 'medium': return 5
      case 'dense': return 8
      default: return 5
    }
  }

  /**
   * 分析章节提取场景（使用 Gemini 3 Flash）
   * 使用 Gemini 3 Flash 分析章节内容并提取场景信息
   */
  async analyzeChapterScenes(chapterContent: string, chapterNumber: number): Promise<any> {
    // 直接使用 gemini-3-flash 模型分析场景
    const result = await geminiAnalyzeScene(chapterContent, {
      visualStyle: 'cinematic',
      shotCount: 5,
    })
    console.log('分析章节提取场景:', result)
    try {
      // 尝试解析 JSON
      const jsonMatch = result.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0])
      }
      // 如果没有找到 JSON，返回默认结构
      return {
        scenes: [{
          id: `scene-${chapterNumber}-1`,
          location: '未知',
          timeOfDay: 'day',
          mood: 'neutral',
          characters: [],
          narrative: chapterContent.substring(0, 200),
          suggestedShots: 5,
        }]
      }
    } catch {
      console.error('Failed to parse scene analysis result')
      return {
        scenes: [{
          id: `scene-${chapterNumber}-1`,
          location: '未知',
          timeOfDay: 'day',
          mood: 'neutral',
          characters: [],
          narrative: chapterContent.substring(0, 200),
          suggestedShots: 5,
        }]
      }
    }
  }

  /**
   * 为场景生成镜头规划（使用 Gemini 3 Flash）
   * 基于场景信息生成每个镜头的详细描述
   */
  async generateShotsForScene(scene: {
    id: string
    location: string
    timeOfDay: string
    mood: string
    characters: string[]
    narrative: string
    dialogue?: string[]
    actions?: string[]
    suggestedShots?: number
  }, visualStyle?: string): Promise<string> {
    const result = await geminiGenerateShotsForScene(scene, visualStyle)
    return result || ''
  }

  /**
   * 生成镜头提示词
   * 使用 Gemini 生成 Stable Diffusion XL 的图像提示词
   */
  async generateShotPrompt(scene: string, visualStyle: string): Promise<string> {
    // 将简单的场景字符串转换为 Gemini 需要的场景对象
    const sceneObject = {
      location: scene,
      timeOfDay: 'day',
      mood: 'neutral',
      characters: [],
      description: scene,
    }
    const result = await generateImagePrompt(sceneObject, visualStyle)
    return result || ''
  }

  /**
   * 生成场景图像提示词
   * 基于场景对象生成详细的图像提示词
   */
  async generateSceneImagePrompt(scene: {
    location: string
    timeOfDay: string
    mood: string
    characters: string[]
    description: string
  }, visualStyle: string): Promise<string> {
    const result = await generateImagePrompt(scene, visualStyle)
    return result || ''
  }

  /**
   * 检查人物一致性
   * 使用 Gemini 的视觉理解能力检查角色在不同场景中的一致性
   */
  async checkCharacterConsistency(
    referenceImage: string | Buffer,
    newImage: string | Buffer,
    characterDescription: string
  ): Promise<string> {
    const result = await checkCharacterConsistency(referenceImage, newImage, characterDescription)
    return result || ''
  }

  // ============ 图像生成（Gemini Imagen）============

  /**
   * 生成图像
   * 使用 Gemini Imagen 3 模型
   */
  async generateImage(prompt: string, options?: ImageGenerationOptions): Promise<{
    success: boolean
    image?: Buffer
    imageUrl?: string
    error?: string
  }> {
    const result = await geminiGenerateImage(prompt, {
      negativePrompt: options?.negativePrompt,
      aspectRatio: options?.width && options?.height
        ? `${options.width}:${options.height}` as any
        : '1:1',
    })

    return {
      success: result.success,
      image: result.image,
      error: result.error,
    }
  }

  // ============ 语音合成 ============

  /**
   * 生成语音（TTS）
   * 注意：此功能需要通过 API 路由调用服务器端 TTS 模块
   */
  async generateSpeech(_text: string, _options?: SpeechGenerationOptions): Promise<ArrayBuffer> {
    // 此方法需要通过 API 路由调用
    // 因为 TTS 客户端使用了 Node.js 特定的模块
    throw new Error('TTS must be called through API route')
  }

  /**
   * 估算语音时长
   */
  estimateSpeechDuration(text: string, rate: number = 1.0): number {
    // 中文平均语速约为 200-250 字/分钟
    const baseCharsPerMinute = 220
    const adjustedRate = baseCharsPerMinute * rate
    const durationMinutes = text.length / adjustedRate
    return Math.ceil(durationMinutes * 60) // 返回秒数
  }

  // ============ 内容分析（智谱 AI）============

  /**
   * 分析内容（多模态）
   * 使用智谱 AI 进行内容分析
   */
  async analyzeContent(content: string, images?: string[]): Promise<string> {
    // 如果有图片，使用多模态分析
    if (images && images.length > 0) {
      const imageObjects = images.map(url => ({ url }))
      return this.analyzeImages(imageObjects, content)
    }

    // 纯文本分析，使用通用文本生成
    const messages: ChatMessage[] = [
      {
        role: 'system',
        content: '你是一位专业的内容分析师，擅长分析小说内容和提取关键信息。',
      },
      {
        role: 'user',
        content: `请分析以下内容：\n\n${content}`,
      },
    ]
    return this.generateText(messages)
  }
}

// ============ 默认实例 ============

export const aiService = new AIService()
