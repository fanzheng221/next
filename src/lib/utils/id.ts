/**
 * ID 生成工具
 *
 * 提供统一的 ID 生成接口
 */

/**
 * 生成唯一的 ID
 * @returns 唯一 ID 字符串
 */
export function createId(): string {
  // 使用时间戳 + 随机数生成唯一 ID
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}
