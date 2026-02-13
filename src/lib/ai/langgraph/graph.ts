/**
 * LangGraph 工作流图
 *
 * 构建完整的视频生成工作流状态图
 * 包含所有 Agent 节点、条件路由和检查点恢复
 */

import { StateGraph, START, MemorySaver } from '@langchain/langgraph';
import { VideoStateAnnotation, type VideoState } from './state';
import {
  validateConfigAgent,
  novelAgent,
  chaptersAgent,
  analyzeScenesAgent,
  generateAudioAgent,
  storyboardAgent,
  veoVideoAgent,
  ffmpegAgent,
} from './agents';
import { DEFAULT_CONFIG } from './index';
import type { ChaptersGenerateConfig } from './agents/chapters';
import type { TTSGenerateConfig } from './agents/audio';

// ============ 持久化存储 ============
// 在开发环境使用内存存储，生产环境建议替换为 PostgresSaver
export const checkpointer = new MemorySaver();
const RESUMING_CONFIG_KEY = '__pregel_resuming';

// ============ 类型定义 ============

/**
 * 工作流输入
 */
export interface WorkflowInput {
  /** 用户 ID */
  userId: string;
  /** 任务 ID (用于持久化和恢复) */
  threadId?: string;
  /** 小说标题 */
  title: string;
  /** 类型 */
  genre: string;
  /** 主题 */
  theme: string;
  /** 章节数量 */
  chapterCount?: number;
  /** 视觉风格 */
  visualStyle?: string;
  /** 宽高比 */
  aspectRatio?: string;
  /** 是否使用 Veo */
  useVeo?: boolean;
  /** TTS 音色 */
  voice?: string;
  /** TTS 语速 */
  rate?: number;
  /** 是否继续执行 (用于中断恢复) */
  resume?: boolean;
}

// ============ 路由函数 ============

/**
 * 路由到视频生成阶段
 * 根据配置决定使用 Veo 还是 FFmpeg
 */
function routeToVideoGeneration(state: VideoState): string {
  return state.config.video?.useVeo ? 'veo_video' : 'ffmpeg_video';
}

// ============ 工作流构建 ============

/**
 * 创建视频生成工作流
 *
 * @returns StateGraph 实例
 */
export function createVideoWorkflow() {
  // 创建状态图 - 直接传入 AnnotationRoot 对象
  const workflow = new StateGraph(VideoStateAnnotation)
    // ========== 节点定义 ==========
    // 使用 lambda 包装器处理带额外 config 参数的 agent
    // 注意：节点名称不能与状态属性（channels）同名
    .addNode('validate_config', validateConfigAgent)
    .addNode('generate_novel', novelAgent)
    .addNode('chapters', (state: VideoState) => chaptersAgent(state, {} as ChaptersGenerateConfig))
    .addNode('analyze_scenes', analyzeScenesAgent)
    .addNode('audio', (state: VideoState) => generateAudioAgent(state, {} as TTSGenerateConfig))
    .addNode('generate_storyboard', storyboardAgent)
    .addNode('veo_video', veoVideoAgent)
    .addNode('ffmpeg_video', ffmpegAgent)
    // ========== 入口点 ==========
    // 使用 START 常量设置工作流的起始节点
    .addEdge(START, 'validate_config')
    // ========== 边定义（线性流程） ==========
    .addEdge('validate_config', 'generate_novel')
    .addEdge('generate_novel', 'chapters')
    .addEdge('chapters', 'analyze_scenes')
    .addEdge('analyze_scenes', 'audio')
    .addEdge('audio', 'generate_storyboard')
    // ========== 条件路由 ==========
    .addConditionalEdges(
      'generate_storyboard',
      routeToVideoGeneration,
      {
        veo_video: 'veo_video',
        ffmpeg_video: 'ffmpeg_video',
      }
    );

  return workflow;
}

// ============ 工作流执行函数 ============

/**
 * 执行视频生成工作流
 */
export async function runVideoWorkflow(
  input: WorkflowInput
): Promise<VideoState> {
  const workflow = createVideoWorkflow();
  // 编译应用，启用检查点以支持状态持久化
  const app = workflow.compile({
    checkpointer,
    // 在视频生成前中断，允许用户修改分镜
    interruptBefore: ['veo_video', 'ffmpeg_video'],
  });

  const threadId = input.threadId || input.userId;
  const config = { configurable: { thread_id: threadId } };

  // 如果是恢复执行
  if (input.resume) {
    // 这里的 null 表示从当前状态继续，不再传入新的输入
    return await app.invoke(null, config);
  }

  // 1. 准备初始状态
  const initialState: VideoState = {
    config: {
      userId: input.userId,
      mode: 'full',
      existingData: undefined,
      novel: {
        title: input.title,
        genre: input.genre,
        theme: input.theme,
        chapterCount: input.chapterCount || DEFAULT_CONFIG.novel.chapterCount,
      },
      storyboard: {
        visualStyle: input.visualStyle || DEFAULT_CONFIG.storyboard.visualStyle,
        aspectRatio: (input.aspectRatio as any) || DEFAULT_CONFIG.storyboard.aspectRatio,
        shotDensity: DEFAULT_CONFIG.storyboard.shotDensity,
      },
      video: {
        resolution: DEFAULT_CONFIG.video.resolution,
        fps: DEFAULT_CONFIG.video.fps,
        format: DEFAULT_CONFIG.video.format,
        useVeo: input.useVeo ?? DEFAULT_CONFIG.video.useVeo,
        enableMerge: DEFAULT_CONFIG.video.enableMerge,
      },
      tts: {
        voice: input.voice || DEFAULT_CONFIG.tts.voice,
        rate: input.rate ?? DEFAULT_CONFIG.tts.rate,
      },
    },
    novel: null,
    storyboard: null,
    video: null,
    messages: [],
    progress: {
      currentStep: 'idle',
      stepProgress: 0,
      overallProgress: 0,
      message: '准备开始',
    },
    error: null,
  };

  // 4. 执行工作流
  const finalState = await app.invoke(initialState, config);

  return finalState;
}

/**
 * 流式执行工作流（用于实时进度更新）
 *
 * @param input - 工作流输入
 * @returns 异步迭代器，返回进度更新
 */
export async function* streamVideoWorkflow(
  input: WorkflowInput
): AsyncGenerator<Partial<VideoState>, VideoState, unknown> {
  const workflow = createVideoWorkflow();
  const app = workflow.compile({
    checkpointer,
    interruptBefore: ['veo_video', 'ffmpeg_video'],
  });

  const threadId = input.threadId || input.userId;
  const config = { configurable: { thread_id: threadId } };
  const resumeConfig = {
    configurable: {
      ...config.configurable,
      [RESUMING_CONFIG_KEY]: true,
    },
  };

  let stream;

  // 如果是恢复执行模式（用户修改完分镜后继续）
  if (input.resume) {
    console.log(`Resuming workflow for thread ${threadId}`);
    // resume 时传入 null 作为输入，LangGraph 会从断点处继续
    stream = await app.stream(null, { ...resumeConfig, streamMode: 'values' });
  } else {
    // 首次执行，初始化状态
    const initialState: VideoState = {
      config: {
        userId: input.userId,
        mode: 'full',
        existingData: undefined,
        novel: {
          title: input.title,
          genre: input.genre,
          theme: input.theme,
          chapterCount: input.chapterCount || DEFAULT_CONFIG.novel.chapterCount,
        },
        storyboard: {
          visualStyle: input.visualStyle || DEFAULT_CONFIG.storyboard.visualStyle,
          aspectRatio: (input.aspectRatio as any) || DEFAULT_CONFIG.storyboard.aspectRatio,
          shotDensity: DEFAULT_CONFIG.storyboard.shotDensity,
        },
        video: {
          resolution: DEFAULT_CONFIG.video.resolution,
          fps: DEFAULT_CONFIG.video.fps,
          format: DEFAULT_CONFIG.video.format,
          useVeo: input.useVeo ?? DEFAULT_CONFIG.video.useVeo,
          enableMerge: DEFAULT_CONFIG.video.enableMerge,
        },
        tts: {
          voice: input.voice || DEFAULT_CONFIG.tts.voice,
          rate: input.rate ?? DEFAULT_CONFIG.tts.rate,
        },
      },
      novel: null,
      storyboard: null,
      video: null,
      messages: [],
      progress: {
        currentStep: 'idle',
        stepProgress: 0,
        overallProgress: 0,
        message: '准备开始',
      },
      error: null,
    };

    stream = await app.stream(initialState, { ...config, streamMode: 'values' });
  }

  let lastState: VideoState | null = null;
  const defaultProgress: VideoState['progress'] = {
    currentStep: 'idle',
    stepProgress: 0,
    overallProgress: 0,
    message: '准备开始',
  };

  // 迭代流式事件，实时返回状态更新
  for await (const event of stream) {
    // LangGraph 在部分场景下可能返回不含 progress 的状态，需做兜底合并
    if (!event || typeof event !== 'object') continue;

    const rawState = event as Partial<VideoState>;
    const normalizedState = {
      ...(lastState ?? {}),
      ...rawState,
      progress: {
        ...defaultProgress,
        ...(lastState?.progress ?? {}),
        ...(rawState.progress ?? {}),
      },
    } as VideoState;
    lastState = normalizedState;

    // 保留步骤映射计算，避免后续扩展时再重复补齐
    const currentStepIndex = getWorkflowSteps().indexOf(normalizedState.progress.currentStep);
    void currentStepIndex;

    yield normalizedState;
  }

  // 检查是否处于中断状态
  const snapshot = await app.getState(config);
  if (snapshot.next && snapshot.next.length > 0) {
    // 工作流暂停了（通常是在 generate_storyboard 之后）
    if (lastState) {
      yield {
        ...lastState,
        progress: {
          ...defaultProgress,
          ...(lastState.progress ?? {}),
          message: '工作流已暂停，等待用户确认分镜...',
          currentStep: 'paused',
        }
      };
    }
  }

  return lastState!;
}

/**
 * 流式恢复视频生成工作流
 * 支持在恢复前更新分镜状态 (HITL)
 */
export async function* streamResumeVideoWorkflow(
  threadId: string,
  updatedStoryboard?: VideoState['storyboard'],
  fallbackState?: VideoState | null
): AsyncGenerator<Partial<VideoState>, VideoState, unknown> {
  const workflow = createVideoWorkflow();
  const app = workflow.compile({
    checkpointer,
    interruptBefore: ['veo_video', 'ffmpeg_video'],
  });

  const config = { configurable: { thread_id: threadId } };
  const resumeConfig = {
    configurable: {
      ...config.configurable,
      [RESUMING_CONFIG_KEY]: true,
    },
  };

  if (updatedStoryboard) {
    console.log(`Updating state with edited storyboard for thread ${threadId}`);
    await app.updateState(config, {
      storyboard: updatedStoryboard,
    });
  }

  const stream = await app.stream(null, { ...resumeConfig, streamMode: 'values' });
  let lastState: VideoState | null = null;
  let emittedUpdates = 0;
  const defaultProgress: VideoState['progress'] = {
    currentStep: 'idle',
    stepProgress: 0,
    overallProgress: 0,
    message: '准备开始',
  };

  for await (const event of stream) {
    if (!event || typeof event !== 'object') continue;

    const rawState = event as Partial<VideoState>;
    const normalizedState = {
      ...(lastState ?? {}),
      ...rawState,
      progress: {
        ...defaultProgress,
        ...(lastState?.progress ?? {}),
        ...(rawState.progress ?? {}),
      },
    } as VideoState;

    lastState = normalizedState;
    emittedUpdates += 1;
    yield normalizedState;
  }

  const snapshot = await app.getState(config);
  if (!lastState && snapshot.values && typeof snapshot.values === 'object') {
    lastState = snapshot.values as VideoState;
  }
  if (emittedUpdates === 0 && (!snapshot.next || snapshot.next.length === 0)) {
    if (fallbackState) {
      const baseState = {
        ...fallbackState,
        progress: {
          ...defaultProgress,
          ...(fallbackState.progress ?? {}),
          currentStep: 'video',
          message: '恢复断点不存在，使用持久化状态继续视频生成...',
        },
        error: null,
      } as VideoState;

      const videoUpdate =
        routeToVideoGeneration(baseState) === 'veo_video'
          ? await veoVideoAgent(baseState)
          : await ffmpegAgent(baseState);

      const resumedState = {
        ...baseState,
        ...videoUpdate,
        progress: {
          ...defaultProgress,
          ...(baseState.progress ?? {}),
          ...(videoUpdate.progress ?? {}),
        },
        error: videoUpdate.error ?? null,
      } as VideoState;

      lastState = resumedState;
      yield resumedState;
      return resumedState;
    }

    const resumeErrorState = {
      ...(lastState ?? {}),
      progress: {
        ...defaultProgress,
        ...(lastState?.progress ?? {}),
        currentStep: 'video',
        message: '未找到可恢复断点，请重新启动工作流',
      },
      error: {
        type: 'ExecutionError',
        message: '未找到可恢复断点，请重新启动工作流',
        step: 'video',
        retryable: false,
      },
    } as VideoState;
    lastState = resumeErrorState;
    yield resumeErrorState;
    return resumeErrorState;
  }
  if (snapshot.next && snapshot.next.length > 0 && lastState) {
    yield {
      ...lastState,
      progress: {
        ...defaultProgress,
        ...(lastState.progress ?? {}),
        message: '工作流已暂停，等待用户确认分镜...',
        currentStep: 'paused',
      },
    };
  }

  return lastState!;
}

/**
 * 恢复视频生成工作流
 * 支持在恢复前更新分镜状态 (HITL)
 */
export async function resumeVideoWorkflow(
  threadId: string,
  updatedStoryboard?: VideoState['storyboard']
): Promise<VideoState> {
  const workflow = createVideoWorkflow();
  const app = workflow.compile({
    checkpointer,
    interruptBefore: ['veo_video', 'ffmpeg_video'],
  });

  const config = { configurable: { thread_id: threadId } };
  const resumeConfig = {
    configurable: {
      ...config.configurable,
      [RESUMING_CONFIG_KEY]: true,
    },
  };

  // 如果提供了更新的分镜数据（用户在暂停期间修改了分镜），则更新状态
  if (updatedStoryboard) {
    console.log(`Updating state with edited storyboard for thread ${threadId}`);
    await app.updateState(config, {
      storyboard: updatedStoryboard
    });
  }

  console.log(`Resuming workflow for thread ${threadId}`);
  // 恢复执行 - 传入 null 继续从断点运行
  return await app.invoke(null, resumeConfig);
}

// ============ 导出工作流信息 ============

/**
 * 获取工作流的所有节点名称
 */
export function getWorkflowNodeNames(): string[] {
  return [
    'validate_config',
    'generate_novel',
    'chapters',
    'analyze_scenes',
    'audio',
    'generate_storyboard',
    'veo_video',
    'ffmpeg_video',
  ];
}

/**
 * 获取工作流的步骤顺序
 */
export function getWorkflowSteps(): string[] {
  return [
    'validate_config',
    'generate_novel',
    'chapters',
    'analyze_scenes',
    'audio',
    'generate_storyboard',
    'video',
  ];
}

/**
 * 获取工作流的 Mermaid 图（用于可视化）
 */
export function getWorkflowMermaidGraph(): string {
  return `
graph TD
    Start([开始]) --> validate_config[配置验证]
    validate_config --> generate_novel[小说生成]
    generate_novel --> chapters[章节生成]
    chapters --> analyze_scenes[场景分析]
    analyze_scenes --> audio[TTS配音]
    audio --> generate_storyboard[分镜脚本]
    generate_storyboard --> Check{人工确认?}
    Check -->|暂停| UserAction[等待修改/确认]
    UserAction -->|继续| useVeo{使用Veo?}
    useVeo -->|是| veo_video[Veo视频生成]
    useVeo -->|否| ffmpeg_video[FFmpeg视频合成]
    veo_video --> End([完成])
    ffmpeg_video --> End

    style validate_config fill:#e1f5ff
    style generate_novel fill:#f3e5f5
    style chapters fill:#e8f5e9
    style analyze_scenes fill:#fff3e0
    style audio fill:#fce4ec
    style generate_storyboard fill:#f3e5f5
    style UserAction fill:#ffccbc,stroke:#ff5722,stroke-width:2px
    style veo_video fill:#e8f5e9
    style ffmpeg_video fill:#fff3e0
    style End fill:#c8e6c9
  `.trim();
}
