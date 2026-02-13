/**
 * Google Gemini LangChain 集成
 *
 * 使用官方 ChatGoogleGenerativeAI 类，提供工厂函数封装
 *
 * @see https://docs.langchain.com/oss/javascript/integrations/chat/google_generative_ai
 */

import { ChatGoogleGenerativeAI } from '@langchain/google-genai'
import type { GoogleGenerativeAIChatInput } from '@langchain/google-genai'

/**
 * Gemini Chat 配置
 */
export interface GeminiChatConfig {
  /**
   * 模型名称
   * - gemini-2.5-flash: 快速响应，适合实时交互
   * - gemini-2.0-flash: 上一代快速模型
   * - gemini-2.5-pro: 旗舰模型，适合复杂推理
   * - gemini-1.5-pro: 上一代旗舰模型
   * - gemini-1.5-flash: 上一代快速模型
   */
  model?:
    | 'gemini-2.5-flash'
    | 'gemini-2.0-flash'
    | 'gemini-2.5-pro'
    | 'gemini-1.5-pro'
    | 'gemini-1.5-flash'
  /** 温度 (0-1)，越高越随机 */
  temperature?: number
  /** 最大输出token数 */
  maxOutputTokens?: number
  /** Top-P 采样 (0-1) */
  topP?: number
  /** Top-K 采样 */
  topK?: number
  /** API密钥 (默认从环境变量读取) */
  apiKey?: string
}

/**
 * 创建 Gemini Chat 实例 (工厂函数)
 *
 * @example
 * ```ts
 * const chat = createGeminiChat({ model: 'gemini-2.5-flash' })
 * const response = await chat.invoke([{
 *   role: 'user',
 *   content: '分析这张图片'
 * }])
 * ```
 */
export function createGeminiChat(
  config: GeminiChatConfig = {}
): ChatGoogleGenerativeAI {
  const geminiConfig: GoogleGenerativeAIChatInput = {
    model: config.model || 'gemini-2.5-flash',
    temperature: config.temperature ?? 0.7,
    maxOutputTokens: config.maxOutputTokens,
    topP: config.topP,
    topK: config.topK,
    apiKey: config.apiKey || process.env.GOOGLE_API_KEY,
  }

  return new ChatGoogleGenerativeAI(geminiConfig)
}

/**
 * 预配置的 Chat 实例（惰性求值）
 * 使用 getter 以避免在模块加载时创建实例
 */

/** Gemini 2.5 Flash - 最新快速模型 */
export const geminiFlash = new Proxy({} as ChatGoogleGenerativeAI, {
  get() {
    return createGeminiChat({ model: 'gemini-2.5-flash' });
  },
});

/** Gemini 2.5 Pro - 最新旗舰模型 */
export const geminiPro = new Proxy({} as ChatGoogleGenerativeAI, {
  get() {
    return createGeminiChat({ model: 'gemini-2.5-pro' });
  },
});

/** Gemini 2.0 Flash - 快速响应 */
export const gemini2Flash = new Proxy({} as ChatGoogleGenerativeAI, {
  get() {
    return createGeminiChat({ model: 'gemini-2.0-flash' });
  },
});

/** Gemini 1.5 Pro - 上一代旗舰模型 */
export const gemini15Pro = new Proxy({} as ChatGoogleGenerativeAI, {
  get() {
    return createGeminiChat({ model: 'gemini-1.5-pro' });
  },
});

/** Gemini 1.5 Flash - 上一代快速模型 */
export const gemini15Flash = new Proxy({} as ChatGoogleGenerativeAI, {
  get() {
    return createGeminiChat({ model: 'gemini-1.5-flash' });
  },
});

/**
 * 重新导出官方类和类型，便于直接使用
 */
export { ChatGoogleGenerativeAI }
export type { GoogleGenerativeAIChatInput }
