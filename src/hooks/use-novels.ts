/**
 * 小说相关 React Query Hooks
 *
 * 提供小说数据的查询、变更和乐观更新
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type {
  Novel,
  Outline,
  Chapter,
  Character,
  NovelStatus,
  ChapterStatus,
} from '@/types/novel'

// ============ API函数类型定义 ============

type NovelsApiResponse = {
  novels: Novel[]
  total: number
  page: number
  pageSize: number
}

type NovelApiResponse = {
  novel: Novel
  outline?: Outline
  chapters?: Chapter[]
  characters?: Character[]
}

// ============ 查询Keys ============

export const novelKeys = {
  all: ['novels'] as const,
  lists: () => [...novelKeys.all, 'list'] as const,
  list: (filters: { status?: NovelStatus; page?: number; pageSize?: number }) =>
    [...novelKeys.lists(), filters] as const,
  details: () => [...novelKeys.all, 'detail'] as const,
  detail: (id: string) => [...novelKeys.details(), id] as const,
  outlines: () => [...novelKeys.all, 'outline'] as const,
  outline: (id: string) => [...novelKeys.outlines(), id] as const,
  chapters: (novelId: string) => [...novelKeys.detail(novelId), 'chapters'] as const,
  chapter: (novelId: string, chapterId: string) =>
    [...novelKeys.chapters(novelId), chapterId] as const,
  characters: (novelId: string) => [...novelKeys.detail(novelId), 'characters'] as const,
}

// ============ 查询Hooks ============

/**
 * 获取小说列表
 */
export function useNovels(filters: {
  status?: NovelStatus
  page?: number
  pageSize?: number
} = {}) {
  return useQuery({
    queryKey: novelKeys.list(filters),
    queryFn: async () => {
      const params = new URLSearchParams()
      if (filters.status) params.set('status', filters.status)
      if (filters.page) params.set('page', filters.page.toString())
      if (filters.pageSize) params.set('pageSize', filters.pageSize.toString())

      const response = await fetch(`/api/novels?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch novels')

      const data: NovelsApiResponse = await response.json()
      return data
    },
    staleTime: 5 * 60 * 1000, // 5分钟
  })
}

/**
 * 获取单个小说详情
 */
export function useNovel(id: string) {
  return useQuery({
    queryKey: novelKeys.detail(id),
    queryFn: async () => {
      const response = await fetch(`/api/novels/${id}`)
      if (!response.ok) throw new Error('Failed to fetch novel')

      const data: NovelApiResponse = await response.json()
      return data
    },
    enabled: !!id,
    staleTime: 10 * 60 * 1000, // 10分钟
  })
}

/**
 * 获取小说大纲
 */
export function useNovelOutline(novelId: string) {
  return useQuery({
    queryKey: novelKeys.outline(novelId),
    queryFn: async () => {
      const response = await fetch(`/api/novels/${novelId}/outline`)
      if (!response.ok) throw new Error('Failed to fetch outline')

      const data: Outline = await response.json()
      return data
    },
    enabled: !!novelId,
  })
}

/**
 * 获取小说章节列表
 */
export function useNovelChapters(novelId: string) {
  return useQuery({
    queryKey: novelKeys.chapters(novelId),
    queryFn: async () => {
      const response = await fetch(`/api/novels/${novelId}/chapters`)
      if (!response.ok) throw new Error('Failed to fetch chapters')

      const data: Chapter[] = await response.json()
      return data
    },
    enabled: !!novelId,
  })
}

/**
 * 获取单个章节
 */
export function useChapter(novelId: string, chapterId: string) {
  return useQuery({
    queryKey: novelKeys.chapter(novelId, chapterId),
    queryFn: async () => {
      const response = await fetch(`/api/novels/${novelId}/chapters/${chapterId}`)
      if (!response.ok) throw new Error('Failed to fetch chapter')

      const data: Chapter = await response.json()
      return data
    },
    enabled: !!(novelId && chapterId),
  })
}

/**
 * 获取小说人物列表
 */
export function useNovelCharacters(novelId: string) {
  return useQuery({
    queryKey: novelKeys.characters(novelId),
    queryFn: async () => {
      const response = await fetch(`/api/novels/${novelId}/characters`)
      if (!response.ok) throw new Error('Failed to fetch characters')

      const data: Character[] = await response.json()
      return data
    },
    enabled: !!novelId,
  })
}

// ============ 变更Hooks ============

/**
 * 创建小说
 */
export function useCreateNovel() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: {
      title: string
      subtitle?: string
      description?: string
      genre: string
      style: string
    }) => {
      const response = await fetch('/api/novels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (!response.ok) throw new Error('Failed to create novel')

      const result: { novel: Novel } = await response.json()
      return result.novel
    },
    onSuccess: (novel) => {
      // 使小说列表缓存失效
      queryClient.invalidateQueries({ queryKey: novelKeys.lists() })
      // 设置新小说缓存
      queryClient.setQueryData(novelKeys.detail(novel.id), { novel })
    },
  })
}

/**
 * 更新小说
 */
export function useUpdateNovel() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, ...data }: Partial<Novel> & { id: string }) => {
      const response = await fetch(`/api/novels/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (!response.ok) throw new Error('Failed to update novel')

      const result: { novel: Novel } = await response.json()
      return result.novel
    },
    onSuccess: (novel) => {
      // 更新缓存
      queryClient.setQueryData(novelKeys.detail(novel.id), { novel })
      queryClient.invalidateQueries({ queryKey: novelKeys.lists() })
    },
  })
}

/**
 * 更新小说状态
 */
export function useUpdateNovelStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: NovelStatus }) => {
      const response = await fetch(`/api/novels/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })

      if (!response.ok) throw new Error('Failed to update novel status')

      const result: { novel: Novel } = await response.json()
      return result.novel
    },
    onSuccess: (novel) => {
      queryClient.setQueryData(novelKeys.detail(novel.id), { novel })
      queryClient.invalidateQueries({ queryKey: novelKeys.lists() })
    },
  })
}

/**
 * 删除小说
 */
export function useDeleteNovel() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/novels/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete novel')
    },
    onSuccess: (_, id) => {
      // 移除缓存
      queryClient.removeQueries({ queryKey: novelKeys.detail(id) })
      queryClient.invalidateQueries({ queryKey: novelKeys.lists() })
    },
  })
}

/**
 * 生成小说大纲
 */
export function useGenerateOutline() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ novelId, params }: { novelId: string; params: any }) => {
      const response = await fetch(`/api/novels/${novelId}/outline/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      })

      if (!response.ok) throw new Error('Failed to generate outline')

      const result: { outline: Outline } = await response.json()
      return result
    },
    onSuccess: (data, variables) => {
      queryClient.setQueryData(novelKeys.outline(variables.novelId), data.outline)
    },
  })
}

/**
 * 生成章节内容
 */
export function useGenerateChapter() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      novelId,
      chapterId,
      params,
    }: {
      novelId: string
      chapterId: string  // 改为使用 chapterId 而不是 chapterNumber
      params: any
    }) => {
      const response = await fetch(
        `/api/novels/${novelId}/chapters/${chapterId}?action=generate`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        }
      )

      if (!response.ok) throw new Error('Failed to generate chapter')

      const result: { chapter: Chapter } = await response.json()
      return result.chapter
    },
    onSuccess: (chapter, variables) => {
      queryClient.invalidateQueries({ queryKey: novelKeys.chapters(variables.novelId) })
    },
  })
}

/**
 * 更新章节
 */
export function useUpdateChapter() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      novelId,
      chapterId,
      data,
    }: {
      novelId: string
      chapterId: string
      data: Partial<Chapter>
    }) => {
      const response = await fetch(
        `/api/novels/${novelId}/chapters/${chapterId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      )

      if (!response.ok) throw new Error('Failed to update chapter')

      const result: { chapter: Chapter } = await response.json()
      return result.chapter
    },
    onSuccess: (chapter, variables) => {
      queryClient.invalidateQueries({ queryKey: novelKeys.chapters(variables.novelId) })
      queryClient.setQueryData(
        novelKeys.chapter(variables.novelId, variables.chapterId),
        chapter
      )
    },
  })
}

/**
 * 创建人物
 */
export function useCreateCharacter() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      novelId,
      character,
    }: {
      novelId: string
      character: Omit<Character, 'id' | 'novelId' | 'createdAt' | 'updatedAt'>
    }) => {
      const response = await fetch(`/api/novels/${novelId}/characters`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(character),
      })

      if (!response.ok) throw new Error('Failed to create character')

      const result: { character: Character } = await response.json()
      return result.character
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: novelKeys.characters(variables.novelId) })
    },
  })
}

/**
 * 更新人物
 */
export function useUpdateCharacter() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      novelId,
      characterId,
      data,
    }: {
      novelId: string
      characterId: string
      data: Partial<Character>
    }) => {
      const response = await fetch(
        `/api/novels/${novelId}/characters/${characterId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      )

      if (!response.ok) throw new Error('Failed to update character')

      const result: { character: Character } = await response.json()
      return result.character
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: novelKeys.characters(variables.novelId) })
    },
  })
}

/**
 * 删除人物
 */
export function useDeleteCharacter() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ novelId, characterId }: { novelId: string; characterId: string }) => {
      const response = await fetch(
        `/api/novels/${novelId}/characters/${characterId}`,
        {
          method: 'DELETE',
        }
      )

      if (!response.ok) throw new Error('Failed to delete character')
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: novelKeys.characters(variables.novelId) })
    },
  })
}
