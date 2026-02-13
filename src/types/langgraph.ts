/**
 * LangGraph 类型定义
 *
 * 与后端 src/lib/ai/langgraph/state.ts 保持同步
 */

// 导入后端类型以在当前文件中使用
import type { VideoState, WorkflowConfigFull } from '@/lib/ai/langgraph/state';

// 重新导出后端类型，确保前后端一致
export type { VideoState } from '@/lib/ai/langgraph/state';
export type { WorkflowConfigFull } from '@/lib/ai/langgraph/state';

// ============ 前端专用扩展类型 ============

/**
 * LangGraph UI 状态
 *
 * 前端 UI 特定的执行状态
 */
export interface LangGraphUIState {
  /** 是否正在执行 */
  isExecuting: boolean;
  /** 是否已暂停 */
  isPaused: boolean;
  /** 执行 ID */
  executionId?: string;
  /** 开始时间 */
  startedAt?: Date;
  /** 结果缓存（部分结果） */
  cachedResults?: Partial<VideoState>;
  /** 最后的错误信息 */
  lastError?: LangGraphErrorInfo;
}

/**
 * Agent 步骤定义
 *
 * 工作流中的单个步骤
 */
export interface LangGraphAgentStep {
  /** 步骤键名（唯一标识） */
  key: string;
  /** 步骤显示名称 */
  label: string;
  /** 步骤描述 */
  description?: string;
  /** 步骤图标 */
  icon: string | React.ReactNode;
  /** 预计耗时 */
  estimatedTime?: string;
  /** 步骤状态 */
  status: 'pending' | 'running' | 'completed' | 'failed';
}

/**
 * LangGraph 工作流步骤配置
 *
 * 定义所有工作流步骤及其默认状态
 */
export const LANGGRAPH_WORKFLOW_STEPS: LangGraphAgentStep[] = [
  {
    key: 'validate_config',
    label: '配置验证',
    description: '验证配置参数',
    icon: '⚙️',
    estimatedTime: '5-10秒',
    status: 'pending',
  },
  {
    key: 'novel',
    label: '小说生成',
    description: '生成大纲和人物',
    icon: '📖',
    estimatedTime: '2-5分钟',
    status: 'pending',
  },
  {
    key: 'chapters',
    label: '章节生成',
    description: '生成章节内容',
    icon: '📝',
    estimatedTime: '10-30分钟',
    status: 'pending',
  },
  {
    key: 'analyze_scenes',
    label: '场景分析',
    description: '分析场景元素',
    icon: '🎬',
    estimatedTime: '2-5分钟',
    status: 'pending',
  },
  {
    key: 'audio',
    label: 'TTS配音',
    description: '生成语音配音',
    icon: '🎙️',
    estimatedTime: '3-10分钟',
    status: 'pending',
  },
  {
    key: 'storyboard',
    label: '分镜脚本',
    description: '生成分镜脚本',
    icon: '🎞️',
    estimatedTime: '2-5分钟',
    status: 'pending',
  },
  {
    key: 'veo_video',
    label: 'Veo视频生成',
    description: '使用Veo生成视频',
    icon: '🎥',
    estimatedTime: '10-30分钟',
    status: 'pending',
  },
  {
    key: 'ffmpeg_video',
    label: 'FFmpeg合成',
    description: '合成最终视频',
    icon: '🎬',
    estimatedTime: '2-5分钟',
    status: 'pending',
  },
];

/**
 * LangGraph 错误信息
 *
 * 工作流执行过程中的错误
 */
export interface LangGraphErrorInfo {
  /** 错误类型 */
  type: string;
  /** 错误消息 */
  message: string;
  /** 出错的步骤 */
  step: string;
  /** 是否可重试 */
  retryable: boolean;
  /** 重试延迟（秒） */
  retryAfter?: number;
}

// ============ 类型导入别名 ============

/**
 * 工作流输入类型
 *
 * 从后端类型导出
 */
export type WorkflowInput = WorkflowConfigFull;

// ============ 步骤映射工具 ============

/**
 * 获取步骤的显示名称
 */
export function getStepLabel(stepKey: string): string {
  const step = LANGGRAPH_WORKFLOW_STEPS.find(s => s.key === stepKey);
  return step?.label || stepKey;
}

/**
 * 获取步骤的图标
 */
export function getStepIcon(stepKey: string): string {
  const step = LANGGRAPH_WORKFLOW_STEPS.find(s => s.key === stepKey);
  return step?.icon || '📌';
}

/**
 * 获取步骤的预计耗时
 */
export function getStepEstimatedTime(stepKey: string): string {
  const step = LANGGRAPH_WORKFLOW_STEPS.find(s => s.key === stepKey);
  return step?.estimatedTime || '未知';
}
