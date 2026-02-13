/**
 * LangSmith 配置 (函数式)
 *
 * 提供初始化和配置函数
 */

/**
 * LangChain 配置
 */
export const langchainConfig = {
  tracing: {
    projectName: 'storyforge-ai',
    enabled: process.env.LANGCHAIN_TRACING_V2 === 'true',
  },
  callbacks: {
    maxConcurrency: 5,
  },
}

/**
 * 初始化 LangSmith (纯函数)
 *
 * @example
 * ```ts
 * // 在应用启动时调用
 * import { initLangSmith } from '@/lib/ai/langchain/config'
 *
 * initLangSmith()
 * ```
 */
export function initLangSmith(): boolean {
  if (process.env.LANGCHAIN_API_KEY) {
    process.env.LANGCHAIN_TRACING_V2 = 'true'
    process.env.LANGCHAIN_PROJECT = 'storyforge-ai'

    console.log('✅ LangSmith tracing enabled')
    console.log(`   Project: ${process.env.LANGCHAIN_PROJECT}`)
    console.log(`   Endpoint: https://smith.langchain.com`)

    return true
  }

  console.log('ℹ️  LangSmith tracing disabled (set LANGCHAIN_API_KEY to enable)')
  return false
}

/**
 * 检查 LangSmith 是否启用
 */
export function isLangSmithEnabled(): boolean {
  return !!process.env.LANGCHAIN_API_KEY && process.env.LANGCHAIN_TRACING_V2 === 'true'
}

/**
 * 获取 LangSmith 项目 URL
 */
export function getLangSmithProjectUrl(): string | null {
  if (!isLangSmithEnabled()) {
    return null
  }

  return `https://smith.langchain.com/${process.env.LANGCHAIN_PROJECT}`
}
