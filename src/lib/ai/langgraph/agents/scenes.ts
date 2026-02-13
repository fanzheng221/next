/**
 * analyzeScenesAgent - 场景分析 Agent
 *
 * 功能：
 * - 分析小说章节，提取场景信息
 * - 为每个场景生成描述
 * - 返回更新后的状态
 */

import { VideoStateAnnotation, type VideoState } from '../state';
import type { Scene } from '@/types/storyboard';
import type { Chapter } from '@/types/novel';

// ============ 类型定义 ============

/**
 * 场景密度配置
 */
export interface SceneDensityConfig {
  /** sparse: 每章 1 个场景 */
  sparse: number;
  /** medium: 每章 2 个场景 */
  medium: number;
  /** dense: 每章 3 个场景 */
  dense: number;
}

/**
 * 内部场景分析结果（非数据库类型）
 */
export interface InternalSceneResult {
  chapterNumber: number;
  sceneIndex: number;
  title: string;
  description: string;
  location: string;
  mood: string;
  timeOfDay: string;
  visualStyle: string;
}

// ============ 常量定义 ============

/**
 * 场景密度映射
 */
const SCENE_DENSITY: SceneDensityConfig = {
  sparse: 1,
  medium: 2,
  dense: 3,
} as const;

/**
 * AnalyzeScenes Agent 进度权重
 */
const SCENES_PROGRESS_WEIGHT = 10;

/**
 * AnalyzeScenes Agent 完成后的总体进度
 */
const SCENES_OVERALL_PROGRESS = 65; // 55 + 10

// ============ 辅助函数 ============

/**
 * 获取每章场景数量
 */
function getScenesPerChapter(density: 'sparse' | 'medium' | 'dense'): number {
  return SCENE_DENSITY[density] || SCENE_DENSITY.medium;
}

/**
 * 生成场景标题
 */
function generateSceneTitle(chapter: Chapter, sceneIndex: number): string {
  const sceneTitles = ['开场', '发展', '高潮', '转折', '结局'];
  const baseTitle = sceneTitles[sceneIndex % sceneTitles.length];
  return `场景${sceneIndex + 1}：${baseTitle}`;
}

/**
 * 生成场景描述
 */
function generateSceneDescription(
  chapter: Chapter,
  sceneIndex: number,
  visualStyle: string
): string {
  const summary = chapter.summary || '';
  return `基于章节"${chapter.title}"的场景${sceneIndex + 1}。${summary} 视觉风格：${visualStyle}。`;
}

/**
 * 分析单个章节的场景
 */
function analyzeChapterScenes(
  chapter: Chapter,
  scenesPerChapter: number,
  visualStyle: string
): InternalSceneResult[] {
  const results: InternalSceneResult[] = [];

  for (let sceneIndex = 0; sceneIndex < scenesPerChapter; sceneIndex++) {
    const title = generateSceneTitle(chapter, sceneIndex);
    const description = generateSceneDescription(chapter, sceneIndex, visualStyle);

    // 从摘要中推断位置和情绪
    const locationPatterns = {
      '村庄': 'village',
      '森林': 'forest',
      '洞穴': 'cave',
      '城市': 'city',
      '山脉': 'mountain',
      '河流': 'river',
    };

    let location = 'indoor';
    for (const [cn, en] of Object.entries(locationPatterns)) {
      if (description.includes(cn)) {
        location = en;
        break;
      }
    }

    // 根据场景索引推断情绪
    const moods = ['calm', 'tense', 'dramatic'];
    const mood = moods[sceneIndex % moods.length];

    // 根据场景索引推断时间
    const timeOfDay = ['morning', 'afternoon', 'evening', 'night'][sceneIndex % 4];

    results.push({
      chapterNumber: chapter.chapterNumber,
      sceneIndex,
      title,
      description,
      location,
      mood,
      timeOfDay,
      visualStyle,
    });
  }

  return results;
}

// ============ 主函数 ============

/**
 * analyzeScenesAgent 节点函数
 *
 * 分析小说章节，提取场景信息
 *
 * @param state - 当前状态
 * @returns 更新后的状态
 */
export async function analyzeScenesAgent(
  state: VideoState
): Promise<Partial<VideoState>> {
  // 1. 验证输入
  if (!state.novel?.chapters || state.novel.chapters.length === 0) {
    return {
      error: {
        type: 'ValidationError',
        message: 'chapters 数据缺失',
        step: 'analyze_scenes',
        retryable: false,
      },
    };
  }

  if (!state.config.storyboard) {
    return {
      error: {
        type: 'ValidationError',
        message: 'storyboard 配置缺失',
        step: 'analyze_scenes',
        retryable: false,
      },
    };
  }

  try {
    // 2. 获取配置
    const shotDensity = state.config.storyboard.shotDensity || 'medium';
    const visualStyle = state.config.storyboard.visualStyle || '电影感';
    const scenesPerChapter = getScenesPerChapter(shotDensity);

    // 3. 分析每个章节的场景
    const allResults: InternalSceneResult[] = [];

    for (const chapter of state.novel.chapters) {
      const chapterScenes = analyzeChapterScenes(
        chapter,
        scenesPerChapter,
        visualStyle
      );
      allResults.push(...chapterScenes);
    }

    // 4. 转换为数据库 Scene 格式
    const scenes: Scene[] = allResults.map((result, index) => ({
      id: `scene-${result.chapterNumber}-${result.sceneIndex + 1}`, // 格式: scene-{chapter}-{scene}
      chapterId: null, // 暂时为空，后续关联
      sceneNumber: result.sceneIndex + 1,
      title: result.title,
      description: result.description,
      location: result.location,
      timeOfDay: result.timeOfDay,
      mood: result.mood,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    // 5. 返回更新后的状态
    return {
      storyboard: {
        scenes,
        shots: [],
        script: '',
      },
      progress: {
        currentStep: 'analyze_scenes',
        stepProgress: 100,
        overallProgress: SCENES_OVERALL_PROGRESS,
        message: `完成 ${scenes.length} 个场景分析`,
      },
    };
  } catch (error) {
    return {
      error: {
        type: 'ExecutionError',
        message: `analyzeScenesAgent 执行失败: ${error instanceof Error ? error.message : String(error)}`,
        step: 'analyze_scenes',
        retryable: true,
      },
    };
  }
}

// ============ 导出工具函数 ============

/**
 * 计算场景总数
 */
export function calculateTotalScenes(
  chapterCount: number,
  shotDensity: 'sparse' | 'medium' | 'dense'
): number {
  const scenesPerChapter = getScenesPerChapter(shotDensity);
  return chapterCount * scenesPerChapter;
}

/**
 * 验证场景数据
 */
export function validateScene(scene: Scene): { valid: boolean; error?: string } {
  if (!scene.description || scene.description.trim().length === 0) {
    return { valid: false, error: '场景描述不能为空' };
  }

  if (!scene.title || scene.title.trim().length === 0) {
    return { valid: false, error: '场景标题不能为空' };
  }

  return { valid: true };
}
