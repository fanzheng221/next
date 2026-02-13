/**
 * 分镜相关 React Query Hooks
 *
 * 提供分镜数据的查询、变更和乐观更新
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { Storyboard, Scene, Shot, StoryboardStatus } from '@/types/storyboard'

// ============ 查询Keys ============

export const storyboardKeys = {
  all: ['storyboards'] as const,
  lists: () => [...storyboardKeys.all, 'list'] as const,
  list: (filters: { status?: StoryboardStatus; novelId?: string }) =>
    [...storyboardKeys.lists(), filters] as const,
  details: () => [...storyboardKeys.all, 'detail'] as const,
  detail: (id: string) => [...storyboardKeys.details(), id] as const,
  forNovel: (novelId: string) => [...storyboardKeys.all, 'novel', novelId] as const,
  scenes: (storyboardId: string) => [...storyboardKeys.detail(storyboardId), 'scenes'] as const,
  shots: (storyboardId: string) => [...storyboardKeys.detail(storyboardId), 'shots'] as const,
}

// ============ 查询Hooks ============

/**
 * 获取分镜列表
 */
export function useStoryboards(filters: { status?: StoryboardStatus; novelId?: string } = {}) {
  return useQuery({
    queryKey: storyboardKeys.list(filters),
    queryFn: async () => {
      const params = new URLSearchParams()
      if (filters.status) params.set('status', filters.status)
      if (filters.novelId) params.set('novelId', filters.novelId)

      const response = await fetch(`/api/storyboards?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch storyboards')

      const data: { storyboards: Storyboard[] } = await response.json()
      return data.storyboards
    },
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * 获取单个分镜
 */
export function useStoryboard(id: string) {
  return useQuery({
    queryKey: storyboardKeys.detail(id),
    queryFn: async () => {
      const response = await fetch(`/api/storyboards/${id}`)
      if (!response.ok) throw new Error('Failed to fetch storyboard')

      const data: { storyboard: Storyboard } = await response.json()
      return data.storyboard
    },
    enabled: !!id,
  })
}

/**
 * 获取小说的分镜
 */
export function useStoryboardForNovel(novelId: string) {
  return useQuery({
    queryKey: storyboardKeys.forNovel(novelId),
    queryFn: async () => {
      const response = await fetch(`/api/novels/${novelId}/storyboard`)
      if (!response.ok) throw new Error('Failed to fetch storyboard for novel')

      const data: { storyboard?: Storyboard } = await response.json()
      return data.storyboard
    },
    enabled: !!novelId,
  })
}

/**
 * 获取分镜场景列表
 */
export function useStoryboardScenes(storyboardId: string) {
  return useQuery({
    queryKey: storyboardKeys.scenes(storyboardId),
    queryFn: async () => {
      const response = await fetch(`/api/storyboards/${storyboardId}/scenes`)
      if (!response.ok) throw new Error('Failed to fetch scenes')

      const data: { scenes: Scene[] } = await response.json()
      return data.scenes
    },
    enabled: !!storyboardId,
  })
}

/**
 * 获取分镜镜头列表
 */
export function useStoryboardShots(storyboardId: string) {
  return useQuery({
    queryKey: storyboardKeys.shots(storyboardId),
    queryFn: async () => {
      const response = await fetch(`/api/storyboards/${storyboardId}/shots`)
      if (!response.ok) throw new Error('Failed to fetch shots')

      const data: { shots: Shot[] } = await response.json()
      return data.shots
    },
    enabled: !!storyboardId,
  })
}

// ============ 变更Hooks ============

/**
 * 创建分镜
 */
export function useCreateStoryboard() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: {
      novelId: string
      visualStyle: string
      colorPalette?: string
      aspectRatio?: string
    }) => {
      const response = await fetch('/api/storyboards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (!response.ok) throw new Error('Failed to create storyboard')

      const result: { storyboard: Storyboard } = await response.json()
      return result.storyboard
    },
    onSuccess: (storyboard) => {
      queryClient.setQueryData(storyboardKeys.detail(storyboard.id), storyboard)
      queryClient.invalidateQueries({ queryKey: storyboardKeys.forNovel(storyboard.novelId) })
      queryClient.invalidateQueries({ queryKey: storyboardKeys.lists() })
    },
  })
}

/**
 * 更新分镜
 */
export function useUpdateStoryboard() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, ...data }: Partial<Storyboard> & { id: string }) => {
      const response = await fetch(`/api/storyboards/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (!response.ok) throw new Error('Failed to update storyboard')

      const result: { storyboard: Storyboard } = await response.json()
      return result.storyboard
    },
    onSuccess: (storyboard) => {
      queryClient.setQueryData(storyboardKeys.detail(storyboard.id), storyboard)
    },
  })
}

/**
 * 更新分镜状态
 */
export function useUpdateStoryboardStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: StoryboardStatus }) => {
      const response = await fetch(`/api/storyboards/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })

      if (!response.ok) throw new Error('Failed to update storyboard status')

      const result: { storyboard: Storyboard } = await response.json()
      return result.storyboard
    },
    onSuccess: (storyboard) => {
      queryClient.setQueryData(storyboardKeys.detail(storyboard.id), storyboard)
      queryClient.invalidateQueries({ queryKey: storyboardKeys.lists() })
    },
  })
}

/**
 * 删除分镜
 */
export function useDeleteStoryboard() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/storyboards/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete storyboard')
    },
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: storyboardKeys.detail(id) })
      queryClient.invalidateQueries({ queryKey: storyboardKeys.lists() })
    },
  })
}

/**
 * 分析场景生成分镜
 */
export function useAnalyzeScenes() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      storyboardId,
      chapterIds,
    }: {
      storyboardId: string
      chapterIds?: string[]
    }) => {
      const response = await fetch(`/api/storyboards/${storyboardId}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chapterIds }),
      })

      if (!response.ok) throw new Error('Failed to analyze scenes')

      const result = await response.json()
      return result
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: storyboardKeys.scenes(variables.storyboardId) })
    },
  })
}

/**
 * 添加镜头
 */
export function useAddShot() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      storyboardId,
      sceneId,
      shot,
    }: {
      storyboardId: string
      sceneId?: string
      shot: Omit<Shot, 'id' | 'sceneId' | 'createdAt' | 'updatedAt'>
    }) => {
      const response = await fetch(`/api/storyboards/${storyboardId}/shots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sceneId, shot }),
      })

      if (!response.ok) throw new Error('Failed to add shot')

      const result: { shot: Shot } = await response.json()
      return result.shot
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: storyboardKeys.shots(variables.storyboardId) })
    },
  })
}

/**
 * 更新镜头
 */
export function useUpdateShot() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      storyboardId,
      shotId,
      data,
    }: {
      storyboardId: string
      shotId: string
      data: Partial<Shot>
    }) => {
      const response = await fetch(
        `/api/storyboards/${storyboardId}/shots/${shotId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      )

      if (!response.ok) throw new Error('Failed to update shot')

      const result: { shot: Shot } = await response.json()
      return result.shot
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: storyboardKeys.shots(variables.storyboardId) })
    },
  })
}

/**
 * 删除镜头
 */
export function useDeleteShot() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ storyboardId, shotId }: { storyboardId: string; shotId: string }) => {
      const response = await fetch(
        `/api/storyboards/${storyboardId}/shots/${shotId}`,
        {
          method: 'DELETE',
        }
      )

      if (!response.ok) throw new Error('Failed to delete shot')
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: storyboardKeys.shots(variables.storyboardId) })
    },
  })
}

/**
 * 生成镜头图像
 */
export function useGenerateShotImages() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      storyboardId,
      shotIds,
    }: {
      storyboardId: string
      shotIds: string[]
    }) => {
      const response = await fetch(`/api/storyboards/${storyboardId}/generate-images`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shotIds }),
      })

      if (!response.ok) throw new Error('Failed to generate shot images')

      const result = await response.json()
      return result
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: storyboardKeys.shots(variables.storyboardId) })
    },
  })
}
