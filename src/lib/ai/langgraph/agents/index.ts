/**
 * LangGraph Agents - 统一导出
 *
 * 导出所有 Agent 节点函数
 */

// ============ Agent 节点 ============

export {
  validateConfigAgent,
  validateConfigOrThrow,
  getDefaultConfig,
} from './validate';

export type { ValidationError, ValidationResult } from './validate';

export {
  novelAgent,
  validateNovelInput,
  extractNovelInput,
} from './novel';

export type { NovelAgentInput, NovelAgentOutput } from './novel';

export {
  chaptersAgent,
  estimateChapterGenerationTime,
  validateChapter,
} from './chapters';

export type { ChaptersGenerateConfig, ChapterGenerateResult } from './chapters';

export {
  analyzeScenesAgent,
  calculateTotalScenes,
  validateScene,
} from './scenes';

export type {
  SceneDensityConfig,
  InternalSceneResult,
} from './scenes';

export {
  generateAudioAgent,
  estimateAudioGenerationTime,
  calculateTotalDuration,
  validateAudioTrack,
} from './audio';

export type { TTSGenerateConfig } from './audio';

export {
  storyboardAgent,
  calculateTotalShots,
  validateShot,
} from './storyboard';

export type { ShotDensityConfig } from './storyboard';
export { ShotType } from './storyboard';

export {
  veoVideoAgent,
  ffmpegAgent,
  estimateVideoGenerationTime,
  validateVideoConfig,
} from './video';

export type { VeoVideoConfig, FFmpegComposeConfig } from './video';
