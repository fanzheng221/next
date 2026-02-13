import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import type { Video, AudioTrack, TimedShot, VideoStatus } from '@/types/video'

export interface VideoState {
  // Current video
  currentVideo: Video | null
  audioTracks: AudioTrack[]
  timedShots: TimedShot[]

  // Preview state
  previewUrl: string | null
  isPreviewPlaying: boolean
  currentTime: number
  duration: number

  // Generation state
  isGenerating: boolean
  generationStage: string
  generationProgress: number
  generationLogs: string[]

  // Export state
  isExporting: boolean
  exportProgress: number
  exportFormat: 'mp4' | 'webm' | 'mov'

  // Actions
  setCurrentVideo: (video: Video | null) => void
  setAudioTracks: (tracks: AudioTrack[]) => void
  addAudioTrack: (track: AudioTrack) => void
  updateAudioTrack: (id: string, updates: Partial<AudioTrack>) => void
  removeAudioTrack: (id: string) => void
  setTimedShots: (shots: TimedShot[]) => void
  addTimedShot: (shot: TimedShot) => void
  updateTimedShot: (index: number, updates: Partial<TimedShot>) => void
  updateVideoStatus: (status: VideoStatus) => void

  // Preview control
  setPreviewUrl: (url: string | null) => void
  setPreviewPlaying: (isPlaying: boolean) => void
  setCurrentTime: (time: number) => void
  setDuration: (duration: number) => void

  // Generation control
  setGenerating: (isGenerating: boolean, stage?: string) => void
  setGenerationProgress: (progress: number) => void
  addGenerationLog: (log: string) => void
  clearGenerationLogs: () => void

  // Export control
  setExporting: (isExporting: boolean) => void
  setExportProgress: (progress: number) => void
  setExportFormat: (format: 'mp4' | 'webm' | 'mov') => void
  resetExport: () => void
}

export const useVideoStore = create<VideoState>()(
  devtools(
    persist(
      (set) => ({
        // Initial state
        currentVideo: null,
        audioTracks: [],
        timedShots: [],
        previewUrl: null,
        isPreviewPlaying: false,
        currentTime: 0,
        duration: 0,
        isGenerating: false,
        generationStage: '',
        generationProgress: 0,
        generationLogs: [],
        isExporting: false,
        exportProgress: 0,
        exportFormat: 'mp4',

        // Actions
        setCurrentVideo: (video) => set({ currentVideo: video }),
        setAudioTracks: (tracks) => set({ audioTracks: tracks }),

        addAudioTrack: (track) =>
          set((state) => ({
            audioTracks: [...state.audioTracks, track]
          })),

        updateAudioTrack: (id, updates) =>
          set((state) => ({
            audioTracks: state.audioTracks.map((t) =>
              t.id === id ? { ...t, ...updates } : t
            )
          })),

        removeAudioTrack: (id) =>
          set((state) => ({
            audioTracks: state.audioTracks.filter((t) => t.id !== id)
          })),

        setTimedShots: (shots) => set({ timedShots: shots }),

        addTimedShot: (shot) =>
          set((state) => ({
            timedShots: [...state.timedShots, shot]
          })),

        updateTimedShot: (index, updates) =>
          set((state) => ({
            timedShots: state.timedShots.map((shot, i) =>
              i === index ? { ...shot, ...updates } : shot
            )
          })),

        updateVideoStatus: (status) =>
          set((state) => ({
            currentVideo: state.currentVideo
              ? { ...state.currentVideo, status }
              : null
          })),

        // Preview control
        setPreviewUrl: (url) => set({ previewUrl: url }),
        setPreviewPlaying: (isPlaying) => set({ isPreviewPlaying: isPlaying }),
        setCurrentTime: (time) => set({ currentTime: time }),
        setDuration: (duration) => set({ duration }),

        // Generation control
        setGenerating: (isGenerating, stage = '') =>
          set({
            isGenerating,
            generationStage: stage,
            generationProgress: isGenerating ? 0 : 0
          }),

        setGenerationProgress: (progress) => set({ generationProgress: progress }),

        addGenerationLog: (log) =>
          set((state) => ({
            generationLogs: [...state.generationLogs, log]
          })),

        clearGenerationLogs: () => set({ generationLogs: [] }),

        // Export control
        setExporting: (isExporting) => set({ isExporting }),
        setExportProgress: (progress) => set({ exportProgress: progress }),
        setExportFormat: (format) => set({ exportFormat: format }),

        resetExport: () =>
          set({
            isExporting: false,
            exportProgress: 0
          })
      }),
      {
        name: 'video-storage',
        partialize: (state) => ({
          currentVideo: state.currentVideo,
          audioTracks: state.audioTracks,
          timedShots: state.timedShots,
          exportFormat: state.exportFormat
        })
      }
    ),
    { name: 'VideoStore' }
  )
)
