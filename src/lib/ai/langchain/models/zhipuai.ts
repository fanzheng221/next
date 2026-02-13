/**
 * 智谱 AI LangChain 集成
 *
 * 使用官方 ChatZhipuAI 类，提供工厂函数封装
 *
 * @see https://docs.langchain.com/oss/javascript/integrations/chat/zhipuai
 */

import { ChatZhipuAI } from '@langchain/community/chat_models/zhipuai'

/**
 * ZhipuAI Chat 输入配置（兼容性类型）
 * 重新定义以避免循环导入
 */
export interface ChatZhipuAIInput {
  model?: string
  temperature?: number
  maxTokens?: number
  topP?: number
  zhipuAIApiKey?: string
}

/**
 * ZhipuAI Chat 配置
 */
export interface ZhipuChatConfig {
  /**
   * 模型名称
   * - glm-3-turbo: 性价比高，适合简单任务
   * - glm-4: 旗舰模型，适合复杂推理
   * - glm-4-flash: 快速响应，适合实时交互
   * - glm-4-air: 轻量级，适合简单对话
   */
  model?: 'glm-3-turbo' | 'glm-4' | 'glm-4-plus' | 'glm-4-air' | 'glm-4-flash'
  /** 温度 (0-1)，越高越随机 */
  temperature?: number
  /** 最大输出token数 */
  maxTokens?: number
  /** Top-P 采样 (0-1) */
  topP?: number
  /** API密钥 (默认从环境变量读取) */
  apiKey?: string
}

/**
 * 创建 ZhipuAI Chat 实例 (工厂函数)
 *
 * @example
 * ```ts
 * const chat = createZhipuChat({ model: 'glm-4', temperature: 0.7 })
 * const response = await chat.invoke([{
 *   role: 'user',
 *   content: '你好'
 * }])
 * ```
 */
export function createZhipuChat(config: ZhipuChatConfig = {}): ChatZhipuAI {
  const zhipuConfig: ChatZhipuAIInput = {
    model: config.model || 'glm-4',
    temperature: config.temperature ?? 0.7,
    maxTokens: config.maxTokens,
    topP: config.topP,
    zhipuAIApiKey: config.apiKey || process.env.ZHIPUAI_API_KEY,
  }

  return new ChatZhipuAI(zhipuConfig)
}

/**
 * 预配置的 Chat 实例（惰性求值）
 * 使用 getter 以避免在模块加载时创建实例
 */

/** GLM-4 旗舰模型 - 适合复杂推理和创作 */
export const zhipuChat = new Proxy({} as ChatZhipuAI, {
  get() {
    return createZhipuChat({ model: 'glm-4' });
  },
});

/** GLM-4 Flash - 快速响应，适合实时交互 */
export const zhipuFlash = new Proxy({} as ChatZhipuAI, {
  get() {
    return createZhipuChat({ model: 'glm-4-flash' });
  },
});

/** GLM-4 Air - 轻量级，适合简单对话 */
export const zhipuAir = new Proxy({} as ChatZhipuAI, {
  get() {
    return createZhipuChat({ model: 'glm-4-air' });
  },
});

/** GLM-4 Plus - 增强版旗舰模型 */
export const zhipuPlus = new Proxy({} as ChatZhipuAI, {
  get() {
    return createZhipuChat({ model: 'glm-4-plus' });
  },
});

/** GLM-3 Turbo - 高性价比，适合简单任务 */
export const zhipuTurbo = new Proxy({} as ChatZhipuAI, {
  get() {
    return createZhipuChat({ model: 'glm-3-turbo' });
  },
});

/**
 * 重新导出官方类，便于直接使用
 */
export { ChatZhipuAI }
