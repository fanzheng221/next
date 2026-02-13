/**
 * Zustand Stores 统一导出
 *
 * 状态管理架构：
 * - useNovelStore: 小说创作状态（大纲、章节、人物）
 * - useCharacterStore: 角色管理状态（人物列表、选中状态、LangGraph 同步）
 * - useStoryboardStore: 分镜编辑状态（场景、镜头、分析结果）
 * - useVideoStore: 视频合成状态（音频、时间轴、导出）
 * - useProjectStore: 项目管理状态（项目列表、当前项目）
 * - useUIStore: UI全局状态（主题、通知、加载状态）
 */

export { useNovelStore } from '@/stores/novelStore'
export { useCharacterStore } from '@/stores/characterStore'
export { useStoryboardStore } from '@/stores/storyboardStore'
export { useVideoStore } from '@/stores/videoStore'
export { useProjectStore } from '@/stores/projectStore'
export { useUIStore } from '@/stores/uiStore'

// 类型导出
export type { NovelState } from '@/stores/novelStore'
export type { CharacterState } from '@/stores/characterStore'
export type { StoryboardState } from '@/stores/storyboardStore'
export type { VideoState } from '@/stores/videoStore'
export type { ProjectState } from '@/stores/projectStore'
export type { UIState } from '@/stores/uiStore'
