import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'

interface Project {
  id: string
  name: string
  description?: string
  createdAt: Date
  updatedAt: Date
  novelId?: string
  storyboardId?: string
  videoId?: string
}

export interface ProjectState {
  // Projects list
  projects: Project[]
  currentProject: Project | null

  // UI state
  sidebarCollapsed: boolean
  activeTab: 'novels' | 'storyboards' | 'videos'

  // Actions
  setProjects: (projects: Project[]) => void
  setCurrentProject: (project: Project | null) => void
  addProject: (project: Project) => void
  updateProject: (id: string, updates: Partial<Project>) => void
  removeProject: (id: string) => void

  // UI actions
  setSidebarCollapsed: (collapsed: boolean) => void
  setActiveTab: (tab: 'novels' | 'storyboards' | 'videos') => void
}

export const useProjectStore = create<ProjectState>()(
  devtools(
    persist(
      (set) => ({
        // Initial state
        projects: [],
        currentProject: null,
        sidebarCollapsed: false,
        activeTab: 'novels',

        // Actions
        setProjects: (projects) => set({ projects }),
        setCurrentProject: (project) => set({ currentProject: project }),

        addProject: (project) =>
          set((state) => ({
            projects: [...state.projects, project]
          })),

        updateProject: (id, updates) =>
          set((state) => ({
            projects: state.projects.map((p) =>
              p.id === id ? { ...p, ...updates, updatedAt: new Date() } : p
            ),
            currentProject:
              state.currentProject?.id === id
                ? { ...state.currentProject, ...updates, updatedAt: new Date() }
                : state.currentProject
          })),

        removeProject: (id) =>
          set((state) => ({
            projects: state.projects.filter((p) => p.id !== id),
            currentProject:
              state.currentProject?.id === id ? null : state.currentProject
          })),

        setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
        setActiveTab: (tab) => set({ activeTab: tab })
      }),
      {
        name: 'project-storage',
        partialize: (state) => ({
          projects: state.projects,
          currentProject: state.currentProject,
          sidebarCollapsed: state.sidebarCollapsed
        })
      }
    ),
    { name: 'ProjectStore' }
  )
)
