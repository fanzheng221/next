/**
 * Gemini AI 客户端
 *
 * 支持动态模型选择，根据任务类型和速率限制自动选择最合适的模型
 *
 * 模型限制参考（免费层）：
 * - gemini-2.0-flash-exp: 14 RPM (免费) / 10 RPM (付费)
 * - gemini-2.0-flash-lite: 4000 RPM, 4M TPM (推荐用于高频请求)
 * - gemini-2.0-flash: 2000 RPM, 4M TPM
 * - gemini-2.5-flash-lite: 4000 RPM, 4M TPM (推荐用于高频请求)
 * - gemini-2.5-flash: 1000 RPM, 1M TPM (用于场景分析和镜头生成)
 * - gemini-2.5-pro: 150 RPM, 2M TPM (高质量但低限额)
 */

import { GoogleGenerativeAI } from '@google/generative-ai'
import {
  createRateLimiter,
  checkRateLimit,
  recordRequest,
  cleanup,
  type RateLimiterState,
} from '@/lib/ai/providers/gemini/rate-limiter'

const apiKey = process.env.GEMINI_API_KEY

if (!apiKey) {
  throw new Error('GEMINI_API_KEY is not defined')
}

const genAI = new GoogleGenerativeAI(apiKey)

// ============ 模型配置 ============

/**
 * 模型能力配置
 * 按优先级排序：从高限额/低成本到低限额/高质量
 */
const MODEL_CONFIG = {
  // 高频请求模型（推荐用于批量处理）
  'gemini-2.0-flash-lite': {
    rpm: 4000,
    tpm: 4000000,
    priority: 1,
    description: '超高速，适合批量处理',
    supportsMultimodal: false,
    supportsImageGeneration: false,
  },
  'gemini-2.5-flash-lite': {
    rpm: 4000,
    tpm: 4000000,
    priority: 1,
    description: '超高速，适合批量处理',
    supportsMultimodal: false,
    supportsImageGeneration: false,
  },
  'gemini-2.0-flash': {
    rpm: 2000,
    tpm: 4000000,
    priority: 2,
    description: '高速，平衡性能',
    supportsMultimodal: true,
    supportsImageGeneration: false,
  },

  // 中等速度模型
  'gemini-2.5-flash': {
    rpm: 1000,
    tpm: 1000000,
    priority: 3,
    description: '中等速度，较高质量，支持多模态',
    supportsMultimodal: true,
    supportsImageGeneration: false,
  },

  // 高质量模型（低限额，谨慎使用）
  'gemini-2.0-flash-exp': {
    rpm: 14,
    tpm: 250000,
    priority: 4,
    description: '实验性模型，极低限额',
    supportsMultimodal: true,
    supportsImageGeneration: false,
  },
  'gemini-2.5-pro': {
    rpm: 150,
    tpm: 2000000,
    priority: 5,
    description: '高质量，低限额',
    supportsMultimodal: false,
    supportsImageGeneration: false,
  },
  'gemini-3-pro': {
    rpm: 25,
    tpm: 1000000,
    priority: 6,
    description: '最高质量，极低限额',
    supportsMultimodal: false,
    supportsImageGeneration: false,
  },

  // ========== 图片生成模型（Nano Banana 系列）==========
  // Gemini 原生图片生成模型，参考: https://ai.google.dev/gemini-api/docs/image-generation
  'gemini-2.5-flash-image': {
    rpm: 15, // 参考 gemini-2.5-flash 的速率
    tpm: 1000000,
    priority: 2,
    description: 'Nano Banana - 快速图片生成，1024px',
    supportsMultimodal: true,
    supportsImageGeneration: true,
    maxResolution: '1024px',
    supportsMultipleImages: true,
    maxInputImages: 3,
  },
  'gemini-3-pro-image-preview': {
    rpm: 10, // 较低的速率限制
    tpm: 500000,
    priority: 5,
    description: 'Nano Banana Pro - 专业图片生成，最高4K，支持思考模式',
    supportsMultimodal: true,
    supportsImageGeneration: true,
    maxResolution: '4K',
    supportsMultipleImages: true,
    maxInputImages: 14,
    supportsGoogleSearch: true,
    supportsThinking: true,
  },
} as const

export type GeminiModel = keyof typeof MODEL_CONFIG

// ============ 速率限制追踪（纯函数式） ============

/**
 * 模块级速率限制器状态
 * 使用函数式模式：状态通过参数传递，返回新状态
 */
let rateLimiterState: RateLimiterState = createRateLimiter()

/**
 * 等待直到模型可用
 */
async function waitForAvailability(
  model: GeminiModel,
  maxWait = 60000
): Promise<boolean> {
  const startTime = Date.now()

  while (Date.now() - startTime < maxWait) {
    const check = checkRateLimit(rateLimiterState, model)
    if (check.canRequest) {
      return true
    }
    await new Promise(resolve => setTimeout(resolve, 1000))
  }

  return false
}

/**
 * 获取当前请求计数
 */
function getRequestCount(model: GeminiModel): number {
  const cleanedState = cleanup(rateLimiterState)
  const timestamps = cleanedState.requests[model] || []
  return timestamps.length
}

// ============ 智能模型选择 ============

/**
 * 根据任务类型和速率限制选择最佳模型
 */
function selectBestModel(
  requiresMultimodal: boolean,
  priority: 'speed' | 'quality' | 'balanced' = 'balanced'
): GeminiModel {
  // 按优先级排序的模型列表
  const sortedModels = Object.entries(MODEL_CONFIG)
    .filter(([_, config]) => !requiresMultimodal || config.supportsMultimodal)
    .sort((a, b) => {
      const [nameA, configA] = a
      const [nameB, configB] = b

      // 优先检查速率限制（使用新的函数式 API）
      const checkA = checkRateLimit(rateLimiterState, nameA as GeminiModel)
      const checkB = checkRateLimit(rateLimiterState, nameB as GeminiModel)
      const availableA = checkA.canRequest
      const availableB = checkB.canRequest

      if (availableA && !availableB) return -1
      if (!availableA && availableB) return 1

      // 根据优先级策略排序
      if (priority === 'speed') {
        return configA.rpm - configB.rpm // RPM 越高越优先
      } else if (priority === 'quality') {
        return configB.priority - configA.priority // priority 数值越大越优先（高质量）
      } else {
        // balanced: 优先考虑可用性，然后是 RPM
        return configB.rpm - configA.rpm
      }
    })

  // 返回第一个可用模型
  for (const [modelName] of sortedModels) {
    if (checkRateLimit(rateLimiterState, modelName as GeminiModel).canRequest) {
      return modelName as GeminiModel
    }
  }

  // 如果所有模型都不可用，返回默认模型
  return requiresMultimodal ? 'gemini-2.0-flash' : 'gemini-2.0-flash-lite'
}

/**
 * 获取或创建模型实例
 */
const modelCache = new Map<string, any>()

function getModel(modelName: GeminiModel) {
  if (!modelCache.has(modelName)) {
    const model = genAI.getGenerativeModel({
      model: modelName,
      generationConfig: {
        temperature: 0.7,
        topP: 0.9,
        // 移除 maxOutputTokens 限制，让模型输出完整内容
        // maxOutputTokens: 8192,
      },
    })
    modelCache.set(modelName, model)
  }
  return modelCache.get(modelName)
}

// ============ 通用请求函数 ============

/**
 * 执行 Gemini 请求（带自动重试和模型降级）
 */
async function executeWithFallback<T>(
  requiresMultimodal: boolean,
  priority: 'speed' | 'quality' | 'balanced',
  executor: (model: any) => Promise<T>
): Promise<T> {
  let lastError: Error | null = null
  const triedModels: GeminiModel[] = []

  // 尝试最多 3 个不同的模型
  for (let attempt = 0; attempt < 3; attempt++) {
    const modelName = selectBestModel(requiresMultimodal, priority)

    // 避免重复尝试同一个模型
    if (triedModels.includes(modelName)) {
      continue
    }
    triedModels.push(modelName)

    try {
      // 等待模型可用（使用函数式 API）
      const available = await waitForAvailability(modelName, 5000)
      if (!available) {
        console.warn(`Model ${modelName} is rate limited, trying next model...`)
        continue
      }

      // 记录请求（更新模块状态）
      rateLimiterState = recordRequest(rateLimiterState, modelName)

      // 执行请求
      const model = getModel(modelName)
      const result = await executor(model)

      console.log(`Gemini request succeeded with model: ${modelName} (${getRequestCount(modelName)}/${MODEL_CONFIG[modelName].rpm} RPM)`)
      return result
    } catch (error) {
      lastError = error as Error
      console.warn(`Model ${modelName} failed:`, error)

      // 如果是速率限制错误，尝试下一个模型
      if (error instanceof Error && error.message.includes('quota')) {
        continue
      }
    }
  }

  throw new Error(`All Gemini models failed. Last error: ${lastError?.message}`)
}

// ============ 文本生成 ============

export async function generateText(
  prompt: string,
  options?: {
    model?: GeminiModel
    temperature?: number
    maxTokens?: number
    priority?: 'speed' | 'quality' | 'balanced'
  }
) {
  return executeWithFallback(false, options?.priority || 'speed', async (model) => {
    const result = await model.generateContent(prompt)
    const response = await result.response
    return response.text()
  })
}

export async function generateTextStream(
  prompt: string,
  onChunk: (chunk: string) => void,
  options?: {
    model?: GeminiModel
    temperature?: number
    priority?: 'speed' | 'quality' | 'balanced'
  }
) {
  return executeWithFallback(false, options?.priority || 'speed', async (model) => {
    const result = await model.generateContentStream(prompt)

    for await (const chunk of result.stream) {
      const chunkText = chunk.text()
      if (chunkText) {
        onChunk(chunkText)
      }
    }
  })
}

// ============ 多模态分析 ============

/**
 * 分析文本内容（用于场景分析、分镜规划）
 * 使用高速模型处理
 */
export async function analyzeContent(
  content: string,
  prompt?: string
) {
  const fullPrompt = prompt || `
请分析以下小说片段，提取关键信息用于视频分镜制作：
1. 主要场景描述（地点、时间、环境）
2. 出场人物及动作
3. 情绪氛围
4. 建议的镜头类型（全景/中景/特写等）
5. 关键画面元素

内容:
${content}

请以JSON格式返回结果，包含 scene, characters, mood, shots, keyElements 字段。
`

  return executeWithFallback(false, 'speed', async (model) => {
    const result = await model.generateContent(fullPrompt)
    const response = await result.response
    return response.text()
  })
}

/**
 * 图像理解分析（使用多模态能力）
 */
export async function analyzeImage(
  imageData: Buffer | string,
  prompt: string
) {
  return executeWithFallback(true, 'balanced', async (model) => {
    const result = await model.generateContent([
      {
        inlineData: {
          data: Buffer.isBuffer(imageData) ? imageData.toString('base64') : imageData,
          mimeType: 'image/jpeg',
        },
      },
      prompt,
    ])

    const response = await result.response
    return response.text()
  })
}

/**
 * 批量图像分析（用于角色一致性检查）
 */
export async function analyzeImages(
  images: Array<{ data: Buffer | string; description?: string }>,
  prompt: string
) {
  return executeWithFallback(true, 'balanced', async (model) => {
    const parts: Array<{ text?: string; inlineData?: { data: string; mimeType: string } }> = []

    for (const image of images) {
      parts.push({
        inlineData: {
          data: Buffer.isBuffer(image.data) ? image.data.toString('base64') : image.data,
          mimeType: 'image/jpeg',
        },
      })
      if (image.description) {
        parts.push({ text: `图像描述: ${image.description}` })
      }
    }

    parts.push({ text: prompt })

    const result = await model.generateContent(parts)
    const response = await result.response
    return response.text()
  })
}

// ============ 分镜生成专用函数 ============

/**
 * 生成场景分析（使用 Gemini 2.5 Flash）
 * 使用 gemini-2.5-flash 模型进行高质量场景分析
 */
export async function analyzeScene(
  textContent: string,
  options?: {
    visualStyle?: string
    shotCount?: number
  }
) {
  const prompt = `
请分析以下文本内容，生成详细的分镜场景描述：

文本内容:
${textContent}

${options?.visualStyle ? `视觉风格: ${options.visualStyle}` : ''}
${options?.shotCount ? `建议镜头数: ${options.shotCount}` : ''}

请为每个场景提供:
1. 场景ID (唯一标识)
2. 地点 (location)
3. 时间 (timeOfDay: morning/afternoon/evening/night)
4. 氛围 (mood: tense/romantic/peaceful/mysterious等)
5. 出场人物 (characters数组)
6. 场景叙述 (narrative)
7. 对话 (dialogue数组，如果有)
8. 动作 (actions数组，如果有)
9. 建议镜头数 (suggestedShots)

以JSON格式返回，包含 scenes 数组，每个场景包含上述字段。
`

  // 使用 gemini-2.5-flash 模型（支持场景分析的高速模型）
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: {
      temperature: 0.7,
      topP: 0.9,
    },
  })

  try {
    const result = await model.generateContent(prompt)
    const response = result.response
    const text = response.text()

    // 记录请求（更新模块状态）
    rateLimiterState = recordRequest(rateLimiterState, 'gemini-2.5-flash')

    return text
  } catch (error) {
    console.error('Gemini 2.5 Flash scene analysis failed:', error)
    throw error
  }
}

/**
 * 为场景生成详细镜头列表（使用 Gemini 2.5 Flash）
 * 基于场景信息生成每个镜头的详细描述
 */
export async function generateShotsForScene(
  scene: {
    id: string
    location: string
    timeOfDay: string
    mood: string
    characters: string[]
    narrative: string
    dialogue?: string[]
    actions?: string[]
    suggestedShots?: number
  },
  visualStyle?: string
) {
  const shotCount = scene.suggestedShots || 5

  const prompt = `
请为以下场景生成详细的分镜镜头列表：

场景信息:
- 地点: ${scene.location}
- 时间: ${scene.timeOfDay}
- 氛围: ${scene.mood}
- 人物: ${scene.characters.join(', ')}
- 叙述: ${scene.narrative}
${scene.dialogue?.length ? `- 对话: ${scene.dialogue.join('\n')}` : ''}
${scene.actions?.length ? `- 动作: ${scene.actions.join('\n')}` : ''}
${visualStyle ? `- 视觉风格: ${visualStyle}` : ''}

请生成 ${shotCount} 个镜头，每个镜头包含:
1. shotNumber: 镜头编号
2. shotType: 镜头类型 (WIDE/FULL/MEDIUM/CLOSE_UP/EXTREME_CLOSE)
3. angle: 角度 (eye-level/low-angle/high-angle/dutch-angle)
4. movement: 运动方式 (static/pan/tilt/zoom/push-in/pull-out/tracking)
5. duration: 时长(秒)
6. description: 画面描述
7. dialogue: 对话内容(如果有)
8. audioPrompt: 音效提示

以JSON格式返回，包含 shots 数组。
`

  // 使用 gemini-2.5-flash 模型（支持场景分析的高速模型）
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: {
      temperature: 0.7,
      topP: 0.9,
    },
  })

  try {
    const result = await model.generateContent(prompt)
    const response = result.response
    const text = response.text()

    // 记录请求（更新模块状态）
    rateLimiterState = recordRequest(rateLimiterState, 'gemini-2.5-flash')

    return text
  } catch (error) {
    console.error('Gemini 2.5 Flash shot generation failed:', error)
    throw error
  }
}

/**
 * 生成图像生成提示词
 * 使用平衡型模型生成高质量提示词
 */
export async function generateImagePrompt(
  scene: {
    location: string
    timeOfDay: string
    mood: string
    characters: string[]
    description: string
    shotType?: string
  },
  visualStyle: string
) {
  const prompt = `
根据以下场景信息，生成详细的Stable Diffusion XL图像生成提示词：

地点: ${scene.location}
时间: ${scene.timeOfDay}
情绪: ${scene.mood}
人物: ${scene.characters.join(', ')}
描述: ${scene.description}
镜头类型: ${scene.shotType || '中景'}

视觉风格: ${visualStyle}

请生成英文提示词，包含：
1.正向提示词(positive_prompt): 画面主体、环境细节、光照效果、色彩氛围、构图建议
2.负向提示词(negative_prompt): 需要避免的元素

以JSON格式返回，包含 positive_prompt 和 negative_prompt 字段。
`

  return executeWithFallback(false, 'balanced', async (model) => {
    const result = await model.generateContent(prompt)
    const response = await result.response
    return response.text()
  })
}

/**
 * 角色一致性检查
 * 使用多模态模型比较两张图片
 */
export async function checkCharacterConsistency(
  referenceImage: Buffer | string,
  newImage: Buffer | string,
  characterDescription: string
) {
  const prompt = `
请比较两张图片中的角色是否为同一人。

参考角色描述: ${characterDescription}

请分析:
1. 面部特征相似度 (1-10分)
2. 服饰/发型一致性 (1-10分)
3. 整体相似度评分 (1-10分)
4. 如果不一致，请指出差异

以JSON格式返回，包含 faceScore, costumeScore, overallScore, differences 字段。
`

  return executeWithFallback(true, 'balanced', async (model) => {
    const result = await model.generateContent([
      {
        inlineData: {
          data: Buffer.isBuffer(referenceImage) ? referenceImage.toString('base64') : referenceImage,
          mimeType: 'image/jpeg',
        },
      },
      {
        inlineData: {
          data: Buffer.isBuffer(newImage) ? newImage.toString('base64') : newImage,
          mimeType: 'image/jpeg',
        },
      },
      prompt,
    ])

    const response = await result.response
    return response.text()
  })
}

// ============ Gemini 原生图片生成（Nano Banana 系列）============
// 参考: https://ai.google.dev/gemini-api/docs/image-generation

/**
 * 图片生成配置选项
 */
export interface ImageGenerationConfig {
  /**
   * 图片宽高比
   * 可选值: "1:1", "2:3", "3:2", "3:4", "4:3", "4:5", "5:4", "9:16", "16:9", "21:9"
   */
  aspectRatio?: '1:1' | '2:3' | '3:2' | '3:4' | '4:3' | '4:5' | '5:4' | '9:16' | '16:9' | '21:9'

  /**
   * 图片分辨率（仅 gemini-3-pro-image-preview 支持）
   * "1K" = ~1024px, "2K" = ~2048px, "4K" = ~4096px
   */
  imageSize?: '1K' | '2K' | '4K'

  /**
   * 响应模态类型
   */
  responseModalities?: ('TEXT' | 'IMAGE')[]

  /**
   * 是否启用 Google 搜索（仅 gemini-3-pro-image-preview 支持）
   * 用于根据实时信息生成图片
   */
  enableGoogleSearch?: boolean

  /**
   * 负面提示词（需要避免的元素）
   */
  negativePrompt?: string

  /**
   * 自定义种子值（用于可重复生成）
   */
  seed?: number
}

/**
 * 根据文本生成图片
 *
 * 使用 Gemini 原生图片生成模型（Nano Banana 系列）
 *
 * @param prompt 文本提示词
 * @param options 配置选项
 * @returns 生成的图片数据
 *
 * @example
 * ```ts
 * const result = await generateImageFromText("A sunset over mountains")
 * if (result.success) {
 *   fs.writeFileSync("output.png", result.image)
 * }
 * ```
 */
export async function generateImageFromText(
  prompt: string,
  options?: {
    /**
     * 图片生成模型
     * - gemini-2.5-flash-image: 快速生成，1024px 分辨率
     * - gemini-3-pro-image-preview: 专业质量，最高 4K，支持思考模式
     */
    model?: 'gemini-2.5-flash-image' | 'gemini-3-pro-image-preview'
  } & ImageGenerationConfig
) {
  try {
    const modelName = options?.model || 'gemini-2.5-flash-image'
    const model = genAI.getGenerativeModel({ model: modelName })

    // 调用 generateContent
    // 注意：根据 Google 官方文档，直接传入字符串即可
    // 图片生成配置通过模型的 generationConfig 设置
    const result = await model.generateContent(prompt)
    console.log('图片生成:', result)
    // 解析响应
    const response = result.response
    const candidates = response.candidates

    if (!candidates || candidates.length === 0) {
      throw new Error('No image generated')
    }

    // 提取图片和文本
    const parts = candidates[0].content?.parts || []
    let imageData: Buffer | null = null
    let textResponse = ''

    for (const part of parts) {
      if (part.inlineData?.data) {
        imageData = Buffer.from(part.inlineData.data, 'base64')
      }
      if (part.text) {
        textResponse += part.text
      }
    }

    if (!imageData) {
      throw new Error('No image data in response')
    }

    return {
      success: true,
      image: imageData,
      text: textResponse || undefined,
      model: modelName,
    }
  } catch (error) {
    console.error('Image generation error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * 根据文本和参考图片生成新图片（图片编辑）
 *
 * 可以用于：
 * - 添加/移除/修改图片中的元素
 * - 更改风格
 * - 调整色彩分级
 *
 * @param prompt 文本描述
 * @param referenceImages 参考图片数组
 * @param options 配置选项
 * @returns 生成的图片数据
 *
 * @example
 * ```ts
 * const result = await generateImageFromTextAndImages(
 *   "Add a wizard hat to the cat",
 *   [{ data: fs.readFileSync("cat.png"), mimeType: "image/png" }]
 * )
 * ```
 */
export async function generateImageFromTextAndImages(
  prompt: string,
  referenceImages: Array<{
    data: Buffer | string
    mimeType?: 'image/png' | 'image/jpeg' | 'image/webp'
    description?: string
  }>,
  options?: {
    model?: 'gemini-2.5-flash-image' | 'gemini-3-pro-image-preview'
  } & ImageGenerationConfig
) {
  try {
    const modelName = options?.model || 'gemini-2.5-flash-image'

    // 检查输入图片数量限制
    const maxInputs = MODEL_CONFIG[modelName].maxInputImages || 3
    if (referenceImages.length > maxInputs) {
      throw new Error(`Maximum ${maxInputs} input images allowed for ${modelName}`)
    }

    const model = genAI.getGenerativeModel({ model: modelName })

    // 构建内容部分
    const contents: any[] = []

    // 添加参考图片
    for (const refImage of referenceImages) {
      contents.push({
        inlineData: {
          mimeType: refImage.mimeType || 'image/jpeg',
          data: Buffer.isBuffer(refImage.data) ? refImage.data.toString('base64') : refImage.data,
        },
      })
      if (refImage.description) {
        contents.push({ text: refImage.description })
      }
    }

    // 添加提示词（可以包含负面提示）
    const fullPrompt = options?.negativePrompt
      ? `${prompt}\n\n请避免以下元素: ${options.negativePrompt}`
      : prompt
    contents.push({ text: fullPrompt })

    // 调用 generateContent（传入数组格式）
    const result = await model.generateContent(contents)

    // 解析响应
    const response = result.response
    const candidates = response.candidates

    if (!candidates || candidates.length === 0) {
      throw new Error('No image generated')
    }

    // 提取图片和文本
    const parts = candidates[0].content?.parts || []
    let imageData: Buffer | null = null
    let textResponse = ''

    for (const part of parts) {
      if (part.inlineData?.data) {
        imageData = Buffer.from(part.inlineData.data, 'base64')
      }
      if (part.text) {
        textResponse += part.text
      }
    }

    if (!imageData) {
      throw new Error('No image data in response')
    }

    return {
      success: true,
      image: imageData,
      text: textResponse || undefined,
      model: modelName,
    }
  } catch (error) {
    console.error('Image generation from text and images error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * 多轮图片生成和编辑（聊天模式）
 *
 * 用于连续的图片修改迭代，保持对话上下文
 *
 * @param prompt 首次提示词
 * @param options 配置选项
 * @returns 聊天会话对象和首次生成的图片
 *
 * @example
 * ```ts
 * const { session, result } = await createImageGenerationSession(
 *   "Create a futuristic car sketch",
 *   { model: "gemini-3-pro-image-preview" }
 * )
 *
 * // 后续修改
 * const updated = await continueImageGeneration(session, [
 *   "Make it red and add neon lights"
 * ])
 * ```
 */
export async function createImageGenerationSession(
  prompt: string,
  options?: {
    model?: 'gemini-2.5-flash-image' | 'gemini-3-pro-image-preview'
  } & ImageGenerationConfig
) {
  try {
    const modelName = options?.model || 'gemini-3-pro-image-preview'

    // 创建聊天会话
    const chat = genAI.getGenerativeModel({ model: modelName }).startChat()

    // 发送首次请求
    const result = await chat.sendMessage(prompt)
    const response = result.response

    // 提取图片和文本
    const parts = response.candidates?.[0]?.content?.parts || []
    let imageData: Buffer | null = null
    let textResponse = ''

    for (const part of parts) {
      if (part.inlineData?.data) {
        imageData = Buffer.from(part.inlineData.data, 'base64')
      }
      if (part.text) {
        textResponse += part.text
      }
    }

    if (!imageData) {
      throw new Error('No image data in response')
    }

    return {
      success: true,
      session: chat,
      image: imageData,
      text: textResponse || undefined,
      model: modelName,
    }
  } catch (error) {
    console.error('Image generation session creation error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * 继续图片生成会话
 *
 * @param session 聊天会话对象
 * @param prompts 后续提示词数组
 * @returns 更新后的图片
 */
export async function continueImageGeneration(
  session: any,
  prompts: string[]
) {
  try {
    let imageData: Buffer | null = null
    let textResponse = ''

    for (const prompt of prompts) {
      const result = await session.sendMessage(prompt)
      const response = await result.response

      // 提取图片和文本
      const parts = response.candidates?.[0]?.content?.parts || []

      for (const part of parts) {
        if (part.inlineData?.data) {
          imageData = Buffer.from(part.inlineData.data, 'base64')
        }
        if (part.text) {
          textResponse += part.text
        }
      }
    }

    if (!imageData) {
      throw new Error('No image data in response')
    }

    return {
      success: true,
      image: imageData,
      text: textResponse || undefined,
    }
  } catch (error) {
    console.error('Continue image generation error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

// ============ 兼容性: 保留旧的 Imagen 接口 ============

/**
 * @deprecated 使用 generateImageFromText 代替
 * 保留此函数以保持向后兼容性
 */
export async function generateImage(
  prompt: string,
  options?: {
    negativePrompt?: string
    aspectRatio?: '1:1' | '16:9' | '9:16' | '4:3' | '3:4'
    numberOfImages?: number
    model?: 'imagen-4.0-fast-generate' | 'imagen-4.0-generate' | 'imagen-4.0-ultra-generate'
  }
) {
  // 映射到新的 API
  return generateImageFromText(prompt, {
    model: 'gemini-2.5-flash-image',
    aspectRatio: options?.aspectRatio || '1:1',
    negativePrompt: options?.negativePrompt,
  })
}

// ============ 导出工具函数 ============

/**
 * 获取当前速率限制状态
 */
export function getRateLimitStatus() {
  const status: Record<string, { used: number; limit: number; percentage: number }> = {}

  for (const [modelName, config] of Object.entries(MODEL_CONFIG)) {
    const used = getRequestCount(modelName as GeminiModel)
    status[modelName] = {
      used,
      limit: config.rpm,
      percentage: Math.round((used / config.rpm) * 100),
    }
  }

  return status
}

/**
 * 重置速率限制追踪（仅用于测试）
 */
export function resetRateLimiter() {
  rateLimiterState = createRateLimiter()
}
