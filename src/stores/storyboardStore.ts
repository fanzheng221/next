/**
 * 分镜管理 Store
 *
 * 管理分镜编辑的状态和操作
 * 支持从 LangGraph 同步分镜数据（场景、镜头、脚本）
 */

import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import type {
  Storyboard,
  Scene,
  Shot,
  SceneAnalysisResult,
  StoryboardStatus
} from '@/types/storyboard'
import type { StoryboardOutput } from '@/lib/ai/langgraph/state'

/**
 * 分镜状态接口
 */
export interface StoryboardState {
  // === 数据状态 ===
  /** 当前分镜 */
  currentStoryboard: Storyboard | null
  /** 场景列表 */
  scenes: Scene[]
  /** 镜头列表 */
  shots: Shot[]
  /** 分析结果 */
  analyzedScenes: SceneAnalysisResult | null

  // === UI 状态 ===
  /** 是否正在分析 */
  isAnalyzing: boolean
  /** 是否正在生成镜头 */
  isGeneratingShots: boolean
  /** 当前选中的镜头 */
  selectedShot: Shot | null
  /** 预览模式 */
  shotPreviewMode: 'grid' | 'timeline' | 'detail'

  // === 基本操作 ===
  /** 设置当前分镜 */
  setCurrentStoryboard: (storyboard: Storyboard | null) => void
  /** 设置场景列表 */
  setScenes: (scenes: Scene[]) => void
  /** 设置镜头列表 */
  setShots: (shots: Shot[]) => void
  /** 添加镜头 */
  addShot: (shot: Shot) => void
  /** 更新镜头 */
  updateShot: (id: string, updates: Partial<Shot>) => void
  /** 删除镜头 */
  removeShot: (id: string) => void
  /** 设置分析结果 */
  setAnalyzedScenes: (result: SceneAnalysisResult | null) => void
  /** 更新分镜状态 */
  updateStoryboardStatus: (status: StoryboardStatus) => void

  // === 选择操作 ===
  /** 选中镜头 */
  selectShot: (shot: Shot | null) => void

  // === 视图模式 ===
  /** 设置预览模式 */
  setShotPreviewMode: (mode: 'grid' | 'timeline' | 'detail') => void

  // === 生成控制 ===
  /** 设置分析状态 */
  setAnalyzing: (isAnalyzing: boolean) => void
  /** 设置生成状态 */
  setGeneratingShots: (isGenerating: boolean) => void
  /** 重置生成状态 */
  resetGeneration: () => void

  // === LangGraph 集成 ===
  /**
   * 从 LangGraph 同步分镜数据
   * @param storyboardOutput LangGraph 输出的分镜数据
   * @param novelId 关联的小说 ID
   */
  syncFromLangGraph: (storyboardOutput: StoryboardOutput | null, novelId: string) => void
}

export const useStoryboardStore = create<StoryboardState>()(
  devtools(
    persist(
      (set) => ({
        // Initial state
        currentStoryboard: null,
        scenes: [],
        shots: [],
        analyzedScenes: null,
        isAnalyzing: false,
        isGeneratingShots: false,
        selectedShot: null,
        shotPreviewMode: 'grid',

        // Actions
        setCurrentStoryboard: (storyboard) => set({ currentStoryboard: storyboard }),
        setScenes: (scenes) => set({ scenes }),
        setShots: (shots) => set({ shots }),

        addShot: (shot) =>
          set((state) => ({
            shots: [...state.shots, shot]
          })),

        updateShot: (id, updates) =>
          set((state) => ({
            shots: state.shots.map((sh) =>
              sh.id === id ? { ...sh, ...updates } : sh
            ),
            selectedShot:
              state.selectedShot?.id === id
                ? { ...state.selectedShot, ...updates }
                : state.selectedShot
          })),

        removeShot: (id) =>
          set((state) => ({
            shots: state.shots.filter((sh) => sh.id !== id),
            selectedShot:
              state.selectedShot?.id === id ? null : state.selectedShot
          })),

        setAnalyzedScenes: (result) => set({ analyzedScenes: result }),

        updateStoryboardStatus: (status) =>
          set((state) => ({
            currentStoryboard: state.currentStoryboard
              ? { ...state.currentStoryboard, status }
              : null
          })),

        selectShot: (shot) => set({ selectedShot: shot }),

        setShotPreviewMode: (mode) => set({ shotPreviewMode: mode }),

        setAnalyzing: (isAnalyzing) => set({ isAnalyzing }),
        setGeneratingShots: (isGenerating) => set({ isGeneratingShots: isGenerating }),

        resetGeneration: () =>
          set({
            isAnalyzing: false,
            isGeneratingShots: false
          }),

        // === LangGraph 集成 ===
        syncFromLangGraph: (storyboardOutput, novelId) => {
          if (!storyboardOutput) {
            return
          }

          set((state) => {
            const updates: Partial<StoryboardState> = {}

            // 同步场景数据（合并策略：添加新场景，不删除现有场景）
            if (storyboardOutput.scenes && storyboardOutput.scenes.length > 0) {
              const existingIds = new Set(state.scenes.map((s) => s.id))
              const newScenes = storyboardOutput.scenes.filter(
                (s) => !existingIds.has(s.id)
              )
              updates.scenes = [...state.scenes, ...newScenes]
            }

            // 同步镜头数据（合并策略：添加新镜头，不删除现有镜头）
            if (storyboardOutput.shots && storyboardOutput.shots.length > 0) {
              const existingIds = new Set(state.shots.map((sh) => sh.id))
              const newShots = storyboardOutput.shots.filter(
                (sh) => !existingIds.has(sh.id)
              )
              updates.shots = [...state.shots, ...newShots]
            }

            // 脚本数据可以存储在 analyzedScenes 的注释中，或单独处理
            if (storyboardOutput.script) {
              // 将脚本存储到当前分镜对象中
              const currentStoryboard = state.currentStoryboard
              if (currentStoryboard) {
                // 处理 shots 字段，可能是数组或对象
                const currentShots = Array.isArray(currentStoryboard.shots)
                  ? currentStoryboard.shots
                  : (currentStoryboard.shots as Record<string, unknown>).shots || []

                updates.currentStoryboard = {
                  ...currentStoryboard,
                  // 将脚本存储到元数据中
                  shots: {
                    shots: currentShots,
                    script: storyboardOutput.script
                  } as any
                }
              }
            }

            // 批量更新状态
            return updates
          })
        }
      }),
      {
        name: 'storyboard-storage',
        partialize: (state) => ({
          currentStoryboard: state.currentStoryboard,
          scenes: state.scenes,
          shots: state.shots
        })
      }
    ),
    { name: 'StoryboardStore' }
  )
)
