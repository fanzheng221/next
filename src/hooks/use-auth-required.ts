/**
 * useAuthRequired Hook
 *
 * 用于在需要登录的操作前检查用户登录状态
 * 如果未登录，自动显示登录弹窗
 */

"use client"

import { useSession } from "next-auth/react"
import { useState, useCallback } from "react"
import { toast } from "sonner"
import { usePathname } from "next/navigation"

interface UseAuthRequiredOptions {
  onAuthenticated?: () => void
  errorMessage?: string
}

export function useAuthRequired(options?: UseAuthRequiredOptions) {
  const { data: session, status } = useSession()
  const pathname = usePathname()
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false)

  const requireAuth = useCallback(async () => {
    // 如果正在加载 session，等待
    if (status === "loading") {
      return false
    }

    // 如果已登录，执行回调
    if (session?.user) {
      options?.onAuthenticated?.()
      return true
    }

    // 未登录，显示登录弹窗
    setIsAuthModalOpen(true)
    if (options?.errorMessage) {
      toast.info(options?.errorMessage)
    }

    return false
  }, [session, status, options])

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false)
  }, [])

  const openAuthModal = useCallback(() => {
    setIsAuthModalOpen(true)
  }, [])

  return {
    session,
    status,
    isAuthenticated: !!session?.user,
    isAuthModalOpen,
    requireAuth,
    closeAuthModal,
    openAuthModal,
    pathname,
  }
}

/**
 * 简化版本：只检查登录状态，不处理弹窗
 */
export function useAuth() {
  const { data: session, status } = useSession()

  return {
    user: session?.user,
    status,
    isAuthenticated: !!session?.user,
    isLoading: status === "loading",
  }
}
