/**
 * novelAgent - 小说生成 Agent
 *
 * 功能：
 * - 生成大纲（outline）
 * - 生成人物（characters）
 * - 返回更新后的状态
 */

import { VideoStateAnnotation, type VideoState } from '../state';
import type { NovelOutput } from '../state';
import {
  generateOutline,
  generateCharacters,
  type GenerateOutlineInput,
  type GenerateCharactersInput,
  type GenerateOutlineOutput,
  type Character as LangChainCharacter,
} from '@/lib/ai/langchain';
import type { Character } from '@/types/novel';

// ============ 类型定义 ============

/**
 * Novel Agent 输入
 */
export interface NovelAgentInput {
  /** 小说标题 */
  title: string;
  /** 类型 */
  genre: string;
  /** 主题 */
  theme: string;
  /** 章节数量 */
  chapterCount: number;
}

/**
 * Novel Agent 输出
 */
export interface NovelAgentOutput {
  /** 小说输出数据 */
  novel: NovelOutput;
  /** 进度更新 */
  progress: {
    currentStep: string;
    stepProgress: number;
    overallProgress: number;
    message: string;
  };
}

// ============ 常量定义 ============

/**
 * Novel Agent 进度权重
 */
const NOVEL_PROGRESS_WEIGHT = 15;

/**
 * Novel Agent 完成后的总体进度
 */
const NOVEL_OVERALL_PROGRESS = 20;

// ============ 类型转换函数 ============

/**
 * 将 LangChain Character 转换为数据库 Character
 */
function convertLangChainCharacterToDbCharacter(
  lcChar: LangChainCharacter,
  index: number,
  novelId: string,
  userId: string
): Character {
  return {
    id: `char-${Date.now()}-${index}`,
    name: lcChar.name,
    novelId,
    role: lcChar.role,
    appearance: lcChar.appearance,
    personality: lcChar.personality,
    background: lcChar.background,
    avatarPrompt: lcChar.abilities || null, // 使用 abilities 作为 avatarPrompt
    avatarUrl: null,
    avatarFrontUrl: null,
    avatarSideUrl: null,
    avatarBackUrl: null,
    avatarNeutralUrl: null,
    avatarHappyUrl: null,
    avatarSadUrl: null,
    avatarAngryUrl: null,
    avatarSurprisedUrl: null,
    avatarUrls: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    userId,
  };
}

/**
 * 将 GenerateOutlineOutput 转换为数据库 Outline
 *
 * 注意：数据库中的 Outline 模型不包含 title, genre, protagonist 等字段
 * 这些字段存储在 Novel 模型中
 */
function convertToOutline(
  output: GenerateOutlineOutput,
  novelId: string
): NovelOutput['outline'] {
  return {
    id: `outline-${Date.now()}`,
    novelId,
    summary: output.summary,
    theme: '', // 从 Novel 中获取
    worldBuilding: output.worldBuilding,
    chapters: output.chapters as any, // JsonValue 类型
    conflicts: output.conflicts as any, // JsonValue 类型
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

// ============ 主函数 ============

/**
 * novelAgent 节点函数
 *
 * 生成小说大纲和人物
 *
 * @param state - 当前状态
 * @returns 更新后的状态
 */
export async function novelAgent(
  state: VideoState
): Promise<Partial<VideoState>> {
  // 1. 验证输入
  if (!state.config.novel) {
    return {
      error: {
        type: 'ValidationError',
        message: 'novel 配置缺失',
        step: 'novel',
        retryable: false,
      },
    };
  }

  const { title, genre, theme, chapterCount } = state.config.novel;

  // 验证必需字段
  if (!title || !genre || !theme) {
    return {
      error: {
        type: 'ValidationError',
        message: 'novel 配置缺少必需字段 (title, genre, theme)',
        step: 'novel',
        retryable: false,
      },
    };
  }

  try {
    // 2. 生成大纲
    const outlineResult = await generateOutline({
      title,
      genre,
      theme,
      chapterCount,
    } as GenerateOutlineInput);

    // 3. 生成人物
    // 根据大纲中的主要人物数量生成人物
    const characterCount = outlineResult.chapters.length > 0
      ? Math.max(3, outlineResult.chapters[0].characters.length)
      : 3;

    const charactersResult = await generateCharacters({
      genre,
      theme,
      count: characterCount,
    } as GenerateCharactersInput);

    // 4. 转换数据格式
    // 为人物生成临时 ID（后续保存到数据库时会替换）
    const novelId = `novel-${Date.now()}`;
    const characters = charactersResult.map((char, index) =>
      convertLangChainCharacterToDbCharacter(char, index, novelId, state.config.userId)
    );

    const outline = convertToOutline(outlineResult, novelId);

    // 5. 返回更新后的状态
    return {
      novel: {
        outline,
        characters,
        chapters: [], // 章节内容由 chaptersAgent 生成
      },
      progress: {
        currentStep: 'novel',
        stepProgress: 100,
        overallProgress: NOVEL_OVERALL_PROGRESS,
        message: `小说大纲和 ${characters.length} 个人物生成完成`,
      },
    };
  } catch (error) {
    return {
      error: {
        type: 'ExecutionError',
        message: `novelAgent 执行失败: ${error instanceof Error ? error.message : String(error)}`,
        step: 'novel',
        retryable: true,
      },
    };
  }
}

// ============ 辅助函数 ============

/**
 * 验证 Novel Agent 输入
 */
export function validateNovelInput(
  input: NovelAgentInput
): { valid: boolean; error?: string } {
  if (!input.title || input.title.trim().length === 0) {
    return { valid: false, error: 'title 不能为空' };
  }

  if (!input.genre || input.genre.trim().length === 0) {
    return { valid: false, error: 'genre 不能为空' };
  }

  if (!input.theme || input.theme.trim().length === 0) {
    return { valid: false, error: 'theme 不能为空' };
  }

  if (input.chapterCount < 1 || input.chapterCount > 100) {
    return { valid: false, error: 'chapterCount 必须在 1-100 之间' };
  }

  return { valid: true };
}

/**
 * 从状态中提取 Novel Agent 输入
 */
export function extractNovelInput(
  state: VideoState
): NovelAgentInput | null {
  if (!state.config.novel) {
    return null;
  }

  const { title, genre, theme, chapterCount } = state.config.novel;

  // 使用默认值填充缺失字段
  return {
    title: title || '',
    genre: genre || '',
    theme: theme || '',
    chapterCount: chapterCount || 5,
  };
}
