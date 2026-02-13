/**
 * 角色管理 Store
 *
 * 管理小说人物的状态和操作
 * 支持从 LangGraph 同步人物数据
 */

import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import type { Character } from '@/types/novel'
import type { NovelOutput } from '@/lib/ai/langgraph/state'
import { createId } from '@/lib/utils/id'

/**
 * 角色状态接口
 */
export interface CharacterState {
  // === 数据状态 ===
  /** 所有角色列表 */
  characters: Character[]
  /** 当前选中的角色 */
  selectedCharacter: Character | null

  // === UI 状态 ===
  /** 是否正在加载 */
  isLoading: boolean
  /** 是否正在编辑 */
  isEditing: boolean
  /** 编辑错误信息 */
  error: string | null

  // === 基本操作 ===
  /** 设置角色列表 */
  setCharacters: (characters: Character[]) => void
  /** 添加单个角色 */
  addCharacter: (character: Character) => void
  /** 更新角色 */
  updateCharacter: (id: string, updates: Partial<Character>) => void
  /** 删除角色 */
  removeCharacter: (id: string) => void
  /** 选中角色 */
  selectCharacter: (character: Character | null) => void

  // === UI 操作 ===
  /** 设置加载状态 */
  setLoading: (isLoading: boolean) => void
  /** 设置编辑状态 */
  setEditing: (isEditing: boolean) => void
  /** 设置错误信息 */
  setError: (error: string | null) => void

  // === LangGraph 集成 ===
  /**
   * 从 LangGraph 同步人物数据
   * @param novelOutput LangGraph 输出的小说数据
   * @param novelId 关联的小说 ID
   */
  syncFromLangGraph: (novelOutput: NovelOutput | null, novelId: string) => void
}

/**
 * 角色管理 Store
 *
 * 使用 Zustand 管理角色状态，支持持久化存储
 */
export const useCharacterStore = create<CharacterState>()(
  devtools(
    persist(
      (set, get) => ({
        // === 初始状态 ===
        characters: [],
        selectedCharacter: null,
        isLoading: false,
        isEditing: false,
        error: null,

        // === 基本操作 ===
        setCharacters: (characters) => set({ characters }),

        addCharacter: (character) =>
          set((state) => ({
            characters: [...state.characters, character]
          })),

        updateCharacter: (id, updates) =>
          set((state) => ({
            characters: state.characters.map((ch) =>
              ch.id === id ? { ...ch, ...updates } : ch
            ),
            selectedCharacter:
              state.selectedCharacter?.id === id
                ? { ...state.selectedCharacter, ...updates }
                : state.selectedCharacter
          })),

        removeCharacter: (id) =>
          set((state) => ({
            characters: state.characters.filter((ch) => ch.id !== id),
            selectedCharacter:
              state.selectedCharacter?.id === id ? null : state.selectedCharacter
          })),

        selectCharacter: (character) => set({ selectedCharacter: character }),

        // === UI 操作 ===
        setLoading: (isLoading) => set({ isLoading }),
        setEditing: (isEditing) => set({ isEditing }),
        setError: (error) => set({ error }),

        // === LangGraph 集成 ===
        syncFromLangGraph: (novelOutput, novelId) => {
          if (!novelOutput || !novelOutput.characters) {
            return
          }

          // 处理空 novelId 的情况
          const effectiveNovelId = novelId || null

          // 转换 LangGraph 角色数据为 Prisma Character 格式
          const syncedCharacters = novelOutput.characters.map((char) => ({
            ...char,
            // 确保有 ID
            id: char.id || createId(),
            // 设置正确的 novelId
            novelId: effectiveNovelId,
            // 确保必填字段有值
            name: char.name || '未命名角色',
            role: char.role || 'other',
            appearance: char.appearance || '',
            personality: char.personality || '',
            // 可选字段
            background: char.background || null,
            avatarPrompt: char.avatarPrompt || null,
            avatarUrl: char.avatarUrl || null,
            avatarFrontUrl: char.avatarFrontUrl || null,
            avatarSideUrl: char.avatarSideUrl || null,
            avatarBackUrl: char.avatarBackUrl || null,
            avatarNeutralUrl: char.avatarNeutralUrl || null,
            avatarHappyUrl: char.avatarHappyUrl || null,
            avatarSadUrl: char.avatarSadUrl || null,
            avatarAngryUrl: char.avatarAngryUrl || null,
            avatarSurprisedUrl: char.avatarSurprisedUrl || null,
            avatarUrls: char.avatarUrls || null,
          }))

          // 合并策略：添加新同步的角色，不删除现有角色
          // 这样可以支持多次同步和增量更新
          const existingIds = new Set(get().characters.map((c) => c.id))
          const newCharacters = syncedCharacters.filter(
            (c) => !existingIds.has(c.id)
          )

          set({
            characters: [...get().characters, ...newCharacters]
          })
        }
      }),
      {
        name: 'character-storage',
        partialize: (state) => ({
          characters: state.characters
        })
      }
    ),
    { name: 'CharacterStore' }
  )
)
