/**
 * NextAuth.js API 路由
 *
 * App Router 格式的 NextAuth.js v5 处理程序
 * 所有认证相关的 API 请求都将通过此路由处理
 */

import { handlers } from "@/lib/auth"

// 导出 NextAuth 处理程序
export const { GET, POST } = handlers
