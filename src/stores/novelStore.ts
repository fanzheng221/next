/**
 * 小说管理 Store
 *
 * 管理小说创作的状态和操作
 * 支持从 LangGraph 同步小说数据（大纲、章节、人物）
 */

import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import type { Novel, Outline, Chapter, Character, NovelStatus } from '@/types/novel'
import type { NovelOutput } from '@/lib/ai/langgraph/state'

/**
 * 小说状态接口
 */
export interface NovelState {
  // === 数据状态 ===
  /** 当前激活的小说 */
  currentNovel: Novel | null
  /** 当前大纲 */
  currentOutline: Outline | null
  /** 章节列表 */
  chapters: Chapter[]
  /** 人物列表 */
  characters: Character[]

  // === UI 状态 ===
  /** 是否正在生成 */
  isGenerating: boolean
  /** 生成步骤描述 */
  generationStep: string
  /** 生成进度 (0-100) */
  generationProgress: number

  // === 基本操作 ===
  /** 设置当前小说 */
  setCurrentNovel: (novel: Novel | null) => void
  /** 设置当前大纲 */
  setCurrentOutline: (outline: Outline | null) => void
  /** 设置章节列表 */
  setChapters: (chapters: Chapter[]) => void
  /** 设置人物列表 */
  setCharacters: (characters: Character[]) => void
  /** 添加章节 */
  addChapter: (chapter: Chapter) => void
  /** 更新章节 */
  updateChapter: (id: string, updates: Partial<Chapter>) => void
  /** 更新小说状态 */
  updateNovelStatus: (status: NovelStatus) => void

  // === 生成控制 ===
  /** 设置生成状态 */
  setGenerating: (isGenerating: boolean, step?: string) => void
  /** 设置生成进度 */
  setGenerationProgress: (progress: number) => void
  /** 重置生成状态 */
  resetGeneration: () => void

  // === LangGraph 集成 ===
  /**
   * 从 LangGraph 同步小说数据
   * @param novelOutput LangGraph 输出的小说数据
   */
  syncFromLangGraph: (novelOutput: NovelOutput | null) => void
}

export const useNovelStore = create<NovelState>()(
  devtools(
    persist(
      (set, get) => ({
        // Initial state
        currentNovel: null,
        currentOutline: null,
        chapters: [],
        characters: [],
        isGenerating: false,
        generationStep: '',
        generationProgress: 0,

        // Actions
        setCurrentNovel: (novel) => set({ currentNovel: novel }),
        setCurrentOutline: (outline) => set({ currentOutline: outline }),
        setChapters: (chapters) => set({ chapters }),
        setCharacters: (characters) => set({ characters }),

        addChapter: (chapter) =>
          set((state) => ({
            chapters: [...state.chapters, chapter]
          })),

        updateChapter: (id, updates) =>
          set((state) => ({
            chapters: state.chapters.map((ch) =>
              ch.id === id ? { ...ch, ...updates } : ch
            )
          })),

        updateNovelStatus: (status) =>
          set((state) => ({
            currentNovel: state.currentNovel
              ? { ...state.currentNovel, status }
              : null
          })),

        setGenerating: (isGenerating, step = '') =>
          set({
            isGenerating,
            generationStep: step,
            generationProgress: isGenerating ? 0 : 0
          }),

        setGenerationProgress: (progress) =>
          set({ generationProgress: progress }),

        resetGeneration: () =>
          set({
            isGenerating: false,
            generationStep: '',
            generationProgress: 0
          }),

        // === LangGraph 集成 ===
        syncFromLangGraph: (novelOutput) => {
          if (!novelOutput) {
            return
          }

          // 检查是否有当前小说
          const currentNovel = get().currentNovel
          if (!currentNovel) {
            console.warn('syncFromLangGraph: 没有当前小说，跳过同步')
            return
          }

          const updates: Partial<NovelState> = {}

          // 同步大纲
          if (novelOutput.outline) {
            updates.currentOutline = novelOutput.outline
          }

          // 同步章节（合并策略：添加新章节，不删除现有章节）
          if (novelOutput.chapters && novelOutput.chapters.length > 0) {
            const existingIds = new Set(get().chapters.map((c) => c.id))
            const newChapters = novelOutput.chapters.filter(
              (c) => !existingIds.has(c.id)
            )
            updates.chapters = [...get().chapters, ...newChapters]
          }

          // 同步人物（合并策略：添加新人物，不删除现有人物）
          if (novelOutput.characters && novelOutput.characters.length > 0) {
            const existingIds = new Set(get().characters.map((c) => c.id))
            const newCharacters = novelOutput.characters.filter(
              (c) => !existingIds.has(c.id)
            )
            updates.characters = [...get().characters, ...newCharacters]
          }

          // 批量更新状态
          set(updates)
        }
      }),
      {
        name: 'novel-storage',
        partialize: (state) => ({
          currentNovel: state.currentNovel,
          chapters: state.chapters,
          characters: state.characters
        })
      }
    ),
    { name: 'NovelStore' }
  )
)
