/**
 * UI全局状态管理
 *
 * 管理应用的UI相关状态：
 * - 主题模式
 * - 通知消息
 * - 全局加载状态
 * - 模态框状态
 * - 侧边栏状态
 */

import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'

export type NotificationType = 'success' | 'error' | 'warning' | 'info'

export interface Notification {
  id: string
  type: NotificationType
  title: string
  message?: string
  duration?: number
  action?: {
    label: string
    onClick: () => void
  }
}

export interface ModalState {
  isOpen: boolean
  title?: string
  content?: React.ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
  closable?: boolean
  onConfirm?: () => void
  onCancel?: () => void
}

export interface DrawerState {
  isOpen: boolean
  placement?: 'left' | 'right' | 'top' | 'bottom'
  content?: React.ReactNode
  width?: number | string
  onClose?: () => void
}

export interface UIState {
  // 主题
  theme: 'light' | 'dark' | 'auto'
  primaryColor: string

  // 侧边栏
  sidebarCollapsed: boolean
  sidebarWidth: number

  // 通知
  notifications: Notification[]
  notificationMaxCount: number

  // 模态框
  modal: ModalState
  drawer: DrawerState

  // 全局加载状态
  isLoading: boolean
  loadingText?: string
  loadingProgress?: number

  // 面包屑导航
  breadcrumbs: Array<{ title: string; path?: string }>

  // Actions - 主题
  setTheme: (theme: 'light' | 'dark' | 'auto') => void
  setPrimaryColor: (color: string) => void

  // Actions - 侧边栏
  toggleSidebar: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
  setSidebarWidth: (width: number) => void

  // Actions - 通知
  showNotification: (notification: Omit<Notification, 'id'>) => void
  removeNotification: (id: string) => void
  clearNotifications: () => void

  // Actions - 模态框
  showModal: (modal: Omit<ModalState, 'isOpen'>) => void
  hideModal: () => void
  showDrawer: (drawer: Omit<DrawerState, 'isOpen'>) => void
  hideDrawer: () => void

  // Actions - 加载状态
  setLoading: (isLoading: boolean, text?: string, progress?: number) => void
  updateLoadingProgress: (progress: number) => void

  // Actions - 面包屑
  setBreadcrumbs: (breadcrumbs: Array<{ title: string; path?: string }>) => void
  addBreadcrumb: (breadcrumb: { title: string; path?: string }) => void
}

export const useUIStore = create<UIState>()(
  devtools(
    persist(
      (set, get) => ({
        // 初始状态
        theme: 'dark',
        primaryColor: '#10b981',
        sidebarCollapsed: false,
        sidebarWidth: 240,
        notifications: [],
        notificationMaxCount: 5,
        modal: {
          isOpen: false,
          closable: true,
        },
        drawer: {
          isOpen: false,
          placement: 'right',
        },
        isLoading: false,
        loadingText: undefined,
        loadingProgress: undefined,
        breadcrumbs: [],

        // 主题操作
        setTheme: (theme) => set({ theme }),

        setPrimaryColor: (color) => set({ primaryColor: color }),

        // 侧边栏操作
        toggleSidebar: () =>
          set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

        setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

        setSidebarWidth: (width) => set({ sidebarWidth: width }),

        // 通知操作
        showNotification: (notification) =>
          set((state) => {
            const newNotification: Notification = {
              ...notification,
              id: `notification-${Date.now()}-${Math.random()}`,
            }

            const notifications = [newNotification, ...state.notifications]

            // 限制通知数量
            if (notifications.length > state.notificationMaxCount) {
              notifications.splice(state.notificationMaxCount)
            }

            // 自动移除通知（如果有duration）
            if (notification.duration && notification.duration > 0) {
              setTimeout(() => {
                get().removeNotification(newNotification.id)
              }, notification.duration)
            }

            return { notifications }
          }),

        removeNotification: (id) =>
          set((state) => ({
            notifications: state.notifications.filter((n) => n.id !== id),
          })),

        clearNotifications: () => set({ notifications: [] }),

        // 模态框操作
        showModal: (modal) =>
          set({
            modal: {
              ...modal,
              isOpen: true,
            },
          }),

        hideModal: () =>
          set((state) => ({
            modal: {
              ...state.modal,
              isOpen: false,
            },
          })),

        showDrawer: (drawer) =>
          set({
            drawer: {
              ...drawer,
              isOpen: true,
            },
          }),

        hideDrawer: () =>
          set((state) => ({
            drawer: {
              ...state.drawer,
              isOpen: false,
            },
          })),

        // 加载状态操作
        setLoading: (isLoading, text, progress) =>
          set({
            isLoading,
            loadingText: text,
            loadingProgress: progress,
          }),

        updateLoadingProgress: (progress) =>
          set({ loadingProgress: progress }),

        // 面包屑操作
        setBreadcrumbs: (breadcrumbs) => set({ breadcrumbs }),

        addBreadcrumb: (breadcrumb) =>
          set((state) => ({
            breadcrumbs: [...state.breadcrumbs, breadcrumb],
          })),
      }),
      {
        name: 'ui-storage',
        partialize: (state) => ({
          theme: state.theme,
          primaryColor: state.primaryColor,
          sidebarCollapsed: state.sidebarCollapsed,
          sidebarWidth: state.sidebarWidth,
        }),
      }
    ),
    { name: 'UIStore' }
  )
)
