/**
 * LangGraph 多代理架构 - 统一导出
 *
 * 提供 LangGraph 工作流的核心功能导出
 */

// ============ 工作流图 ============
export {
  createVideoWorkflow,
  runVideoWorkflow,
  streamVideoWorkflow,
  streamResumeVideoWorkflow,
  getWorkflowNodeNames,
  getWorkflowSteps,
  getWorkflowMermaidGraph,
} from './graph';

export type { WorkflowInput } from './graph';

export {
  NORMALIZED_WORKFLOW_STEPS,
  normalizeWorkflowStep,
  getNormalizedStepIndex,
  normalizeWorkflowProgress,
  deriveWorkflowStatusFromState,
  extractWorkflowResultFromState,
} from './progress';
export type {
  NormalizedWorkflowStep,
  WorkflowExecutionStatus,
  NormalizedWorkflowProgress,
} from './progress';

// ============ Agent 节点 ============
export {
  validateConfigAgent,
  validateConfigOrThrow,
  getDefaultConfig,
  novelAgent,
  chaptersAgent,
  analyzeScenesAgent,
  generateAudioAgent,
  storyboardAgent,
  veoVideoAgent,
  ffmpegAgent,
} from './agents';

// ============ 状态定义 ============
export {
  VideoStateAnnotation,
  type VideoState,
  // 类型导出
  type WorkflowMode,
  type AspectRatio,
  type ShotDensity,
  type Resolution,
  type VideoFormat,
  type NovelConfig,
  type StoryboardConfig,
  type VideoConfig,
  type TTSConfig,
  type ExistingData,
  type WorkflowConfigFull,
  type NovelOutput,
  type StoryboardOutput,
  type AudioTrack,
  type ChapterVideo,
  type VideoOutput,
  type ProgressInfo,
  type ErrorInfo,
  type MessageRole,
  type Message,
} from './state';

// ============ 常量 ============
/**
 * 默认配置值
 */
export const DEFAULT_CONFIG = {
  novel: {
    chapterCount: 5,
  },
  storyboard: {
    visualStyle: '电影感',
    aspectRatio: '16:9' as const,
    shotDensity: 'medium' as const,
  },
  video: {
    resolution: '1080p' as const,
    fps: 30,
    format: 'mp4' as const,
    useVeo: true,
    enableMerge: false,
  },
  tts: {
    voice: 'zh-CN-XiaoxiaoNeural',
    rate: 1.0,
  },
} as const;

/**
 * 步骤权重（用于进度计算）
 */
export const STEP_WEIGHTS = {
  validate_config: 5,
  novel: 15, // 包含大纲和人物生成
  chapters: 40, // 章节内容生成（最耗时）
  analyze_scenes: 10,
  images: 15,
  storyboard: 5,
  audio: 5, // TTS 配音
  video: 5,
} as const;

// 计算总权重
export const TOTAL_WEIGHT = Object.values(STEP_WEIGHTS).reduce((sum, weight) => sum + weight, 0);

/**
 * 预定义的 TTS 音色
 */
export const TTS_VOICES = {
  // 女声
  'zh-CN-XiaoxiaoNeural': '晓晓（女声，温柔）',
  'zh-CN-XiaoyiNeural': '晓伊（女声，亲和）',
  'zh-CN-XiaohanNeural': '晓涵（女声，成熟）',
  'zh-CN-XiaomengNeural': '晓梦（女声，专业）',
  'zh-CN-XiaoyanNeural': '晓颜（女声，亲切）',
  // 男声
  'zh-CN-YunxiNeural': '云希（男声，磁性）',
  'zh-CN-YunjianNeural': '云健（男声，沉稳）',
  'zh-CN-YunyangNeural': '云扬（男声，活力）',
  'zh-CN-YunxiaNeural': '云夏（男声，温暖）',
} as const;

/**
 * 预定义的视觉风格
 */
export const VISUAL_STYLES = [
  '电影感（Cinematic）',
  '动漫风（Anime）',
  '写实风格（Realistic）',
  '水墨风格（Ink Wash）',
  '赛博朋克（Cyberpunk）',
  '古风（Historical）',
  '科幻（Sci-Fi）',
  '奇幻（Fantasy）',
] as const;

/**
 * 支持的 LLM 模型
 */
export const LLM_MODELS = {
  // 智谱 AI
  ZHIPU_FLASH: 'glm-4-flash',
  ZHIPU_AIR: 'glm-4-air',
  ZHIPU_PLUS: 'glm-4-plus',
  ZHIPU: 'glm-4',
  // Gemini
  GEMINI_2_FLASH: 'gemini-2.0-flash',
  GEMINI_2_FLASH_EXP: 'gemini-2.0-flash-exp',
  GEMINI_25_FLASH: 'gemini-2.5-flash',
  GEMINI_15_PRO: 'gemini-1.5-pro',
  GEMINI_15_FLASH: 'gemini-1.5-flash',
} as const;
