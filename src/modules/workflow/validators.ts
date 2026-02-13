/**
 * 工作流步骤结果验证器
 *
 * 职责：
 * - 验证用户编辑的步骤结果数据
 * - 提取和合并步骤结果
 * - 提供类型安全的验证模式
 */

import { z } from 'zod'
import type { StepType } from '@/modules/workflow/functional/types'
import type { WorkflowResult } from '@/modules/workflow/functional/types'

// ============ 验证 Schema ============

// 大纲验证
const outlineSchema = z.object({
  summary: z.string().min(10, '摘要至少10个字符'),
  theme: z.string().min(1, '主题不能为空'),
  worldBuilding: z.string().optional(),
  chapters: z.array(z.object({
    number: z.number().int().positive(),
    title: z.string().min(1, '章节标题不能为空'),
    summary: z.string().min(1, '章节摘要不能为空'),
    keyEvents: z.array(z.string()),
    characters: z.array(z.string()),
    location: z.string(),
    emotionalArc: z.string(),
    wordCountTarget: z.number().int().positive(),
    notes: z.string().optional(),
  })),
  conflicts: z.array(z.string()).optional(),
})

// 人物验证
const charactersSchema = z.array(z.object({
  name: z.string().min(1, '人物名称不能为空'),
  role: z.string().min(1, '角色不能为空'),
  appearance: z.string().min(1, '外貌描述不能为空'),
  personality: z.string().min(1, '性格描述不能为空'),
  background: z.string().optional(),
  avatarPrompt: z.string().optional(),
  avatarUrl: z.string().optional(),
}))

// 章节验证
const chaptersSchema = z.array(z.object({
  chapterNumber: z.number().int().positive(),
  title: z.string().min(1, '章节标题不能为空'),
  content: z.string().min(100, '章节内容至少100个字符'),
  summary: z.string().optional(),
  wordCount: z.number().int().nonnegative(),
}))

// 场景分析验证
const scenesSchema = z.array(z.object({
  id: z.string(),
  chapterNumber: z.number().int().positive().optional(),
  description: z.string().min(10, '场景描述至少10个字符'),
  location: z.string().min(1, '地点不能为空'),
  timeOfDay: z.enum(['morning', 'noon', 'afternoon', 'evening', 'night']),
  mood: z.enum(['tense', 'relaxed', 'romantic', 'mysterious', 'melancholic', 'joyful', 'dramatic', 'peaceful']),
  characters: z.array(z.string()),
  suggestedShots: z.number().int().positive(),
}))

// 镜头验证
const shotsSchema = z.array(z.object({
  id: z.string(),
  sceneId: z.string(),
  shotNumber: z.number().int().positive(),
  shotType: z.enum(['EXTREME_WIDE', 'WIDE', 'FULL', 'MEDIUM', 'CLOSE_UP', 'EXTREME_CLOSE']),
  angle: z.string().optional(),
  movement: z.string().optional(),
  duration: z.number().positive(),
  description: z.string().min(10, '镜头描述至少10个字符'),
  dialogue: z.string().optional(),
  audioPrompt: z.string().optional(),
  imagePrompt: z.string().min(1, '图像提示词不能为空'),
  imageUrl: z.string().optional(),
}))

// 图像生成验证（与镜头相同）
const imagesSchema = shotsSchema

// 音频验证
const audioSchema = z.object({
  audioPath: z.string().optional(),
  duration: z.number().positive().optional(),
  segments: z.array(z.object({
    shotId: z.string(),
    text: z.string(),
    startTime: z.number().nonnegative(),
    duration: z.number().positive(),
    audioPath: z.string().optional(),
  })).optional(),
})

// 视频验证
const videoSchema = z.object({
  outputPath: z.string().min(1, '输出路径不能为空'),
  duration: z.number().positive(),
  resolution: z.string().optional(),
  fps: z.number().int().positive().optional(),
  format: z.string().optional(),
})

/**
 * 步骤类型到验证 Schema 的映射
 */
const STEP_SCHEMAS: Record<StepType, z.ZodSchema> = {
  generate_outline: outlineSchema,
  generate_characters: charactersSchema,
  generate_chapters: chaptersSchema,
  analyze_scenes: scenesSchema,
  generate_shots: shotsSchema,
  generate_images: imagesSchema,
  generate_audio: audioSchema,
  compose_video: videoSchema,
}

// ============ 验证函数 ============

/**
 * 验证步骤结果数据
 * @param stepType 步骤类型
 * @param data 要验证的数据
 * @returns 验证结果
 */
export function validateStepResult(stepType: StepType, data: any): {
  success: boolean
  data?: any
  error?: string
} {
  try {
    const schema = STEP_SCHEMAS[stepType]
    if (!schema) {
      return {
        success: false,
        error: `未知的步骤类型: ${stepType}`,
      }
    }

    const validatedData = schema.parse(data)
    return {
      success: true,
      data: validatedData,
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      const firstError = error.issues[0]
      return {
        success: false,
        error: `${firstError.path.join('.')}: ${firstError.message}`,
      }
    }
    return {
      success: false,
      error: '数据验证失败',
    }
  }
}

/**
 * 从检查点结果中提取特定步骤的数据
 * @param stepType 步骤类型
 * @param result 完整的工作流结果
 * @returns 步骤特定的数据
 */
export function extractStepResult(
  stepType: StepType,
  result: Partial<WorkflowResult>
): any {
  switch (stepType) {
    case 'generate_outline':
      return result.novel?.outline

    case 'generate_characters':
      return result.novel?.characters

    case 'generate_chapters':
      return result.novel?.chapters

    case 'analyze_scenes':
      return result.storyboard?.scenes

    case 'generate_shots':
    case 'generate_images':
      return result.storyboard?.shots

    case 'generate_audio':
      return result.video

    case 'compose_video':
      return result.video

    default:
      return null
  }
}

/**
 * 将编辑后的数据合并回检查点结果
 * @param stepType 步骤类型
 * @param currentResult 当前的工作流结果
 * @param editedData 编辑后的数据
 * @returns 合并后的结果
 */
export function mergeStepEdit(
  stepType: StepType,
  currentResult: Partial<WorkflowResult>,
  editedData: any
): Partial<WorkflowResult> {
  const merged = { ...currentResult }

  switch (stepType) {
    case 'generate_outline':
      merged.novel = {
        outline: editedData,
        chapters: (merged.novel as any)?.chapters || [],
        characters: (merged.novel as any)?.characters || [],
      } as any
      break

    case 'generate_characters':
      merged.novel = {
        ...((merged.novel as any) || {}),
        characters: editedData,
      } as any
      break

    case 'generate_chapters':
      merged.novel = {
        ...((merged.novel as any) || {}),
        chapters: editedData,
      } as any
      break

    case 'analyze_scenes':
      merged.storyboard = {
        ...((merged.storyboard as any) || {}),
        scenes: editedData,
        shots: (merged.storyboard as any)?.shots || [],
      } as any
      break

    case 'generate_shots':
    case 'generate_images':
      merged.storyboard = {
        ...((merged.storyboard as any) || {}),
        shots: editedData,
      } as any
      break

    case 'generate_audio':
      merged.video = {
        ...(merged.video || {}),
        ...editedData,
      }
      break

    case 'compose_video':
      merged.video = {
        ...(merged.video || {}),
        ...editedData,
      }
      break
  }

  return merged
}

/**
 * 获取步骤的可编辑字段列表
 * @param stepType 步骤类型
 * @returns 可编辑字段的描述
 */
export function getEditableFields(stepType: StepType): string[] {
  const fields: Record<StepType, string[]> = {
    generate_outline: ['summary', 'theme', 'worldBuilding', 'chapters', 'conflicts'],
    generate_characters: ['name', 'role', 'appearance', 'personality', 'background'],
    generate_chapters: ['title', 'content', 'summary'],
    analyze_scenes: ['description', 'location', 'timeOfDay', 'mood', 'characters'],
    generate_shots: ['shotType', 'angle', 'duration', 'description', 'imagePrompt'],
    generate_images: ['shotType', 'angle', 'duration', 'description', 'imagePrompt'],
    generate_audio: ['segments', 'duration'],
    compose_video: ['outputPath', 'duration', 'resolution', 'fps', 'format'],
  }

  return fields[stepType] || []
}
