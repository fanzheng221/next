/**
 * 认证辅助函数
 *
 * 用于在服务端组件和 API 路由中获取当前用户信息
 */

import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db/prisma"

/**
 * 获取当前用户 Session
 */
export async function getCurrentUser() {
  const session = await auth()

  if (!session?.user?.id) {
    return null
  }

  // 从数据库获取完整用户信息
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      avatar: true,
      image: true,
      subscription: true,
      credits: true,
      createdAt: true,
    },
  })

  return user
}

/**
 * 获取当前用户 ID（快速获取，不查询数据库）
 */
export async function getCurrentUserId() {
  const session = await auth()
  return session?.user?.id || null
}

/**
 * 要求用户必须登录，否则抛出错误
 */
export async function requireAuth() {
  const userId = await getCurrentUserId()

  if (!userId) {
    throw new Error("UNAUTHORIZED")
  }

  return userId
}

/**
 * 检查用户是否有足够的积分
 */
export async function checkUserCredits(userId: string, required: number) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { credits: true },
  })

  if (!user) {
    throw new Error("USER_NOT_FOUND")
  }

  if (user.credits < required) {
    return false
  }

  return true
}

/**
 * 扣除用户积分
 */
export async function deductCredits(userId: string, amount: number) {
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      credits: {
        decrement: amount,
      },
    },
    select: {
      credits: true,
    },
  })

  return user.credits
}
