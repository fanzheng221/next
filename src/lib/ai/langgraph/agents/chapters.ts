/**
 * chaptersAgent - 章节生成 Agent
 *
 * 功能：
 * - 根据大纲生成章节内容
 * - 支持并行生成
 * - 返回更新后的状态
 */

import { VideoStateAnnotation, type VideoState } from '../state';
import type { Chapter, Character } from '@/types/novel';
import type { ChapterOutline } from '@/types/novel';
import type { NovelOutput } from '../state';
import { generateChapter } from '@/lib/ai/langchain';

// ============ 类型定义 ============

/**
 * 章节生成配置
 */
export interface ChaptersGenerateConfig {
  /** 并发数量（默认 3） */
  concurrency?: number;
  /** 是否使用前文上下文（默认 true） */
  usePreviousContext?: boolean;
}

/**
 * 章节生成结果
 */
export interface ChapterGenerateResult {
  /** 章节编号 */
  number: number;
  /** 章节标题 */
  title: string;
  /** 章节内容 */
  content: string;
  /** 字数 */
  wordCount: number;
}

// ============ 常量定义 ============

/**
 * 默认并发数量
 */
const DEFAULT_CONCURRENCY = 3;

/**
 * Chapters Agent 进度权重
 */
const CHAPTERS_PROGRESS_WEIGHT = 40;

/**
 * Chapters Agent 完成后的总体进度
 */
const CHAPTERS_OVERALL_PROGRESS = 55; // novel (20) + chapters (40) = 60，实际是 55

// ============ 辅助函数 ============

/**
 * 分批处理数组
 */
function chunk<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

/**
 * 统计字数
 */
function countWords(text: string): number {
  // 中文字符 + 英文单词
  const chineseChars = text.match(/[\u4e00-\u9fa5]/g)?.length || 0;
  const englishWords = text.match(/[a-zA-Z]+/g)?.length || 0;
  return chineseChars + englishWords;
}

/**
 * 生成单个章节
 */
async function generateSingleChapter(
  chapterInfo: ChapterOutline,
  novelId: string,
  previousContext: string,
  characters: Character[] | undefined
): Promise<ChapterGenerateResult> {
  // 构建人物信息字符串
  const charactersInfo = characters
    ?.map((c: Character) => `${c.name}: ${c.personality}`)
    .join('\n') || '';

  const content = await generateChapter({
    chapterTitle: chapterInfo.title,
    chapterNumber: chapterInfo.number,
    outline: JSON.stringify({
      summary: chapterInfo.summary,
      keyEvents: chapterInfo.keyEvents,
      location: chapterInfo.location,
      emotionalArc: chapterInfo.emotionalArc,
    }),
    genre: '', // 从 Novel 中获取
    targetWords: chapterInfo.wordCountTarget,
    previousContext,
    characters: charactersInfo,
  });

  return {
    number: chapterInfo.number,
    title: chapterInfo.title,
    content,
    wordCount: countWords(content),
  };
}

// ============ 主函数 ============

/**
 * chaptersAgent 节点函数
 *
 * 根据大纲生成章节内容
 *
 * @param state - 当前状态
 * @param config - 生成配置
 * @returns 更新后的状态
 */
export async function chaptersAgent(
  state: VideoState,
  config: ChaptersGenerateConfig = {}
): Promise<Partial<VideoState>> {
  // 1. 验证输入
  if (!state.novel?.outline) {
    return {
      error: {
        type: 'ValidationError',
        message: 'outline 数据缺失',
        step: 'chapters',
        retryable: false,
      },
    };
  }

  const outlineChapters = state.novel.outline.chapters as unknown as ChapterOutline[];

  if (!outlineChapters || outlineChapters.length === 0) {
    return {
      error: {
        type: 'ValidationError',
        message: 'outline 中没有章节信息',
        step: 'chapters',
        retryable: false,
      },
    };
  }

  try {
    // 2. 配置参数
    const concurrency = config.concurrency || DEFAULT_CONCURRENCY;
    const usePreviousContext = config.usePreviousContext !== false;

    // 3. 生成章节内容（分批并行处理）
    const novelId = `novel-${Date.now()}`;
    const results: ChapterGenerateResult[] = [];
    let previousContext = '';

    // 分批处理
    const batches = chunk(outlineChapters, concurrency);

    for (const batch of batches) {
      const batchResults = await Promise.all(
        batch.map(chapterInfo =>
          generateSingleChapter(
            chapterInfo,
            novelId,
            usePreviousContext ? previousContext : '',
            state.novel!.characters
          )
        )
      );

      results.push(...batchResults);

      // 更新上下文（使用最后一章的内容）
      if (usePreviousContext && batchResults.length > 0) {
        previousContext = batchResults[batchResults.length - 1].content;
      }
    }

    // 4. 转换为数据库 Chapter 格式
    const chapters: Chapter[] = results.map(result => ({
      id: `chapter-${Date.now()}-${result.number}`,
      novelId,
      chapterNumber: result.number,
      title: result.title,
      content: result.content,
      summary: '', // 从 outline 中获取
      wordCount: result.wordCount,
      status: 'DRAFT' as any,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    // 5. 按章节编号排序
    chapters.sort((a, b) => a.chapterNumber - b.chapterNumber);

    // 6. 返回更新后的状态
    return {
      novel: {
        ...state.novel,
        chapters,
      },
      progress: {
        currentStep: 'chapters',
        stepProgress: 100,
        overallProgress: CHAPTERS_OVERALL_PROGRESS,
        message: `完成 ${chapters.length} 章内容生成`,
      },
    };
  } catch (error) {
    return {
      error: {
        type: 'ExecutionError',
        message: `chaptersAgent 执行失败: ${error instanceof Error ? error.message : String(error)}`,
        step: 'chapters',
        retryable: true,
      },
    };
  }
}

// ============ 导出工具函数 ============

/**
 * 计算章节生成的预计时间
 */
export function estimateChapterGenerationTime(
  chapterCount: number,
  concurrency: number = DEFAULT_CONCURRENCY
): number {
  const batches = Math.ceil(chapterCount / concurrency);
  const timePerBatch = 30000; // 每批 30 秒（估算）
  return batches * timePerBatch;
}

/**
 * 验证章节数据
 */
export function validateChapter(chapter: Chapter): { valid: boolean; error?: string } {
  if (!chapter.content || chapter.content.trim().length === 0) {
    return { valid: false, error: '章节内容不能为空' };
  }

  if (chapter.wordCount < 100) {
    return { valid: false, error: '章节字数太少（至少 100 字）' };
  }

  return { valid: true };
}
