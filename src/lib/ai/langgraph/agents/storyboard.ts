/**
 * storyboardAgent - 分镜脚本生成 Agent
 *
 * 功能：
 * - 为场景生成镜头列表
 * - 生成分镜脚本文本
 * - 返回更新后的状态
 */

import { VideoStateAnnotation, type VideoState } from '../state';
import type { Shot, Scene } from '@/types/storyboard';

// ============ 类型定义 ============

/**
 * 镜头密度配置
 */
export interface ShotDensityConfig {
  /** sparse: 每场景 2 个镜头 */
  sparse: number;
  /** medium: 每场景 4 个镜头 */
  medium: number;
  /** dense: 每场景 6 个镜头 */
  dense: number;
}

/**
 * 镜头类型枚举
 */
export enum ShotType {
  EXTREME_WIDE = 'EXTREME_WIDE',
  WIDE = 'WIDE',
  FULL = 'FULL',
  MEDIUM = 'MEDIUM',
  CLOSE_UP = 'CLOSE_UP',
  EXTREME_CLOSE = 'EXTREME_CLOSE',
}

/**
 * 镜头描述
 */
export interface ShotDescription {
  shotType: string;
  description: string;
  duration: number;
}

// ============ 常量定义 ============

/**
 * 镜头密度映射
 */
const SHOT_DENSITY: ShotDensityConfig = {
  sparse: 2,
  medium: 4,
  dense: 6,
} as const;

/**
 * 默认镜头时长（秒）
 */
const DEFAULT_SHOT_DURATION = 3;

/**
 * Storyboard Agent 进度权重
 */
const STORYBOARD_PROGRESS_WEIGHT = 5;

/**
 * Storyboard Agent 完成后的总体进度
 */
const STORYBOARD_OVERALL_PROGRESS = 95; // 90 + 5

// ============ 辅助函数 ============

/**
 * 获取每场景镜头数量
 */
function getShotsPerScene(density: 'sparse' | 'medium' | 'dense'): number {
  return SHOT_DENSITY[density] || SHOT_DENSITY.medium;
}

/**
 * 获取镜头类型序列
 */
function getShotTypeSequence(shotCount: number): ShotType[] {
  const sequence: ShotType[] = [];

  // 第一个镜头用广角建立场景
  sequence.push(ShotType.WIDE);

  // 中间镜头用中景和特写交替
  for (let i = 1; i < shotCount - 1; i++) {
    if (i % 2 === 0) {
      sequence.push(ShotType.MEDIUM);
    } else {
      sequence.push(ShotType.CLOSE_UP);
    }
  }

  // 最后一个镜头用特写或中景
  if (shotCount > 1) {
    sequence.push(shotCount > 2 ? ShotType.CLOSE_UP : ShotType.MEDIUM);
  }

  return sequence.slice(0, shotCount);
}

/**
 * 生成镜头描述
 */
function generateShotDescription(
  scene: Scene,
  shotIndex: number,
  shotType: ShotType,
  visualStyle: string
): string {
  const shotTypeNames: Record<ShotType, string> = {
    [ShotType.EXTREME_WIDE]: '超大广角',
    [ShotType.WIDE]: '广角',
    [ShotType.FULL]: '全景',
    [ShotType.MEDIUM]: '中景',
    [ShotType.CLOSE_UP]: '特写',
    [ShotType.EXTREME_CLOSE]: '大特写',
  };

  const shotTypeName = shotTypeNames[shotType];
  const locationName = scene.location || '场景';

  // 根据镜头类型生成描述
  let description = '';

  switch (shotType) {
    case ShotType.EXTREME_WIDE:
    case ShotType.WIDE:
      description = `${shotTypeName}镜头展示${locationName}的全貌，${visualStyle}风格`;
      break;
    case ShotType.FULL:
      description = `全景镜头展示${locationName}的环境和人物关系`;
      break;
    case ShotType.MEDIUM:
      description = `中景镜头聚焦于人物动作和表情`;
      break;
    case ShotType.CLOSE_UP:
    case ShotType.EXTREME_CLOSE:
      description = `特写镜头突出细节和情绪`;
      break;
  }

  return description;
}

/**
 * 计算镜头时长
 */
function calculateShotDuration(shotType: ShotType): number {
  const durations: Record<ShotType, number> = {
    [ShotType.EXTREME_WIDE]: 5,
    [ShotType.WIDE]: 4,
    [ShotType.FULL]: 4,
    [ShotType.MEDIUM]: 3,
    [ShotType.CLOSE_UP]: 2,
    [ShotType.EXTREME_CLOSE]: 2,
  };

  return durations[shotType] || DEFAULT_SHOT_DURATION;
}

/**
 * 为场景生成镜头列表
 */
function generateShotsForScene(
  scene: Scene,
  sceneIndex: number,
  shotsPerScene: number,
  visualStyle: string
): Shot[] {
  const shotTypes = getShotTypeSequence(shotsPerScene);
  const shots: Shot[] = [];

  for (let shotIndex = 0; shotIndex < shotsPerScene; shotIndex++) {
    const shotType = shotTypes[shotIndex] || ShotType.MEDIUM;
    const description = generateShotDescription(scene, shotIndex, shotType, visualStyle);
    const duration = calculateShotDuration(shotType);

    shots.push({
      id: `shot-${scene.id}-${shotIndex + 1}`,
      sceneId: scene.id,
      shotNumber: shotIndex + 1,
      shotType,
      description,
      duration,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as Shot);
  }

  return shots;
}

/**
 * 生成分镜脚本
 */
function generateStoryboardScript(scenes: Scene[], shots: Shot[]): string {
  const lines: string[] = [];

  lines.push('# 分镜脚本');
  lines.push('');

  // 按场景分组镜头
  const shotsByScene = new Map<string, Shot[]>();
  for (const shot of shots) {
    if (!shotsByScene.has(shot.sceneId)) {
      shotsByScene.set(shot.sceneId, []);
    }
    shotsByScene.get(shot.sceneId)!.push(shot);
  }

  // 为每个场景生成脚本
  for (const scene of scenes) {
    lines.push(`## 场景 ${scene.sceneNumber}: ${scene.title}`);
    lines.push(`**描述**: ${scene.description}`);
    lines.push(`**位置**: ${scene.location || '未知'}`);
    lines.push(`**时间**: ${scene.timeOfDay || '未知'}`);
    lines.push(`**情绪**: ${scene.mood || '未知'}`);
    lines.push('');

    const sceneShots = shotsByScene.get(scene.id) || [];
    for (const shot of sceneShots) {
      lines.push(`- 镜头 ${shot.shotNumber}: [${shot.shotType}] ${shot.description} (${shot.duration}秒)`);
    }

    lines.push('');
  }

  lines.push(`---`);
  lines.push(`总计: ${scenes.length} 个场景, ${shots.length} 个镜头`);

  return lines.join('\n');
}

// ============ 主函数 ============

/**
 * storyboardAgent 节点函数
 *
 * 为场景生成镜头列表和分镜脚本
 *
 * @param state - 当前状态
 * @returns 更新后的状态
 */
export async function storyboardAgent(
  state: VideoState
): Promise<Partial<VideoState>> {
  // 1. 验证输入
  if (!state.storyboard?.scenes || state.storyboard.scenes.length === 0) {
    return {
      error: {
        type: 'ValidationError',
        message: 'scenes 数据缺失',
        step: 'storyboard',
        retryable: false,
      },
    };
  }

  if (!state.config.storyboard) {
    return {
      error: {
        type: 'ValidationError',
        message: 'storyboard 配置缺失',
        step: 'storyboard',
        retryable: false,
      },
    };
  }

  try {
    // 2. 获取配置
    const shotDensity = state.config.storyboard.shotDensity || 'medium';
    const visualStyle = state.config.storyboard.visualStyle || '电影感';
    const shotsPerScene = getShotsPerScene(shotDensity);

    // 3. 为每个场景生成镜头
    const allShots: Shot[] = [];

    for (const scene of state.storyboard.scenes) {
      const sceneShots = generateShotsForScene(
        scene,
        state.storyboard.scenes.indexOf(scene),
        shotsPerScene,
        visualStyle
      );
      allShots.push(...sceneShots);
    }

    // 4. 生成分镜脚本
    const script = generateStoryboardScript(state.storyboard.scenes, allShots);

    // 5. 返回更新后的状态
    return {
      storyboard: {
        scenes: state.storyboard.scenes,
        shots: allShots,
        script,
      },
      progress: {
        currentStep: 'storyboard',
        stepProgress: 100,
        overallProgress: STORYBOARD_OVERALL_PROGRESS,
        message: `生成了 ${allShots.length} 个镜头的分镜脚本`,
      },
    };
  } catch (error) {
    console.error('Storyboard Agent Error:', error);
    return {
      error: {
        type: 'ExecutionError',
        message: `storyboardAgent 执行失败: ${error instanceof Error ? error.message : String(error)}`,
        step: 'storyboard',
        retryable: true,
      },
    };
  }
}

// ============ 导出工具函数 ============

/**
 * 计算镜头总数
 */
export function calculateTotalShots(
  sceneCount: number,
  shotDensity: 'sparse' | 'medium' | 'dense'
): number {
  const shotsPerScene = getShotsPerScene(shotDensity);
  return sceneCount * shotsPerScene;
}

/**
 * 计算总视频时长（秒）
 */
export function calculateTotalDuration(shots: Shot[]): number {
  return shots.reduce((sum, shot) => sum + shot.duration, 0);
}

/**
 * 验证镜头数据
 */
export function validateShot(shot: Shot): { valid: boolean; error?: string } {
  if (!shot.description || shot.description.trim().length === 0) {
    return { valid: false, error: '镜头描述不能为空' };
  }

  if (shot.duration <= 0) {
    return { valid: false, error: '镜头时长必须大于 0' };
  }

  return { valid: true };
}
