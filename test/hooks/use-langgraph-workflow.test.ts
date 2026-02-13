/**
 * useLangGraphWorkflow Hook 测试
 *
 * 测试 LangGraph 工作流 Hook 的功能
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  executeLangGraphWorkflow,
  streamLangGraphWorkflow,
  cancelLangGraphExecution,
  type LangGraphWorkflowConfig,
  type LangGraphProgressInfo,
  type VideoState,
} from '@/lib/api/langgraph-client';
import type { LangGraphUIState } from '@/types/langgraph';
import { calculateProgress } from '@/hooks/use-langgraph-workflow';
import { LANGGRAPH_WORKFLOW_STEPS } from '@/types/langgraph';

// Mock langgraph-client
vi.mock('@/lib/api/langgraph-client', () => ({
  executeLangGraphWorkflow: vi.fn(),
  streamLangGraphWorkflow: vi.fn(),
  cancelLangGraphExecution: vi.fn(),
  getLangGraphStatus: vi.fn(),
}));

const mockExecuteLangGraphWorkflow = executeLangGraphWorkflow as ReturnType<typeof vi.fn>;
const mockStreamLangGraphWorkflow = streamLangGraphWorkflow as ReturnType<typeof vi.fn>;
const mockCancelLangGraphExecution = cancelLangGraphExecution as ReturnType<typeof vi.fn>;

const mockConfig: LangGraphWorkflowConfig = {
  userId: 'test-user',
  title: '测试小说',
  genre: '玄幻',
  theme: '冒险',
  chapterCount: 10,
  visualStyle: '水墨画风格',
  aspectRatio: '16:9',
  useVeo: true,
  voice: 'zh-CN-XiaoxiaoNeural',
  rate: 1.0,
};

const mockVideoState: VideoState = {
  config: {
    userId: 'test-user',
    mode: 'full',
    novel: {
      title: '测试小说',
      genre: '玄幻',
      theme: '冒险',
      chapterCount: 10,
    },
  },
  novel: {
    outline: {
      title: '测试小说',
      genre: '玄幻',
      summary: '测试摘要',
      themes: ['冒险'],
      chapters: [],
    },
    characters: [],
    chapters: [],
  },
  storyboard: null,
  video: null,
  messages: [],
  progress: {
    currentStep: 'complete',
    stepProgress: 100,
    overallProgress: 100,
    message: '完成',
  },
  error: null,
};

describe('useLangGraphWorkflow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('进度计算', () => {
    it('应该正确计算进度百分比 - 所有步骤 pending', () => {
      const steps = LANGGRAPH_WORKFLOW_STEPS.map(s => ({
        ...s,
        status: 'pending' as const,
      }));
      expect(calculateProgress(steps)).toBe(0);
    });

    it('应该正确计算进度百分比 - 一半步骤完成', () => {
      const steps = LANGGRAPH_WORKFLOW_STEPS.map((s, index) => ({
        ...s,
        status: index < 4 ? ('completed' as const) : ('pending' as const),
      }));
      expect(calculateProgress(steps)).toBe(50);
    });

    it('应该正确计算进度百分比 - 所有步骤完成', () => {
      const steps = LANGGRAPH_WORKFLOW_STEPS.map(s => ({
        ...s,
        status: 'completed' as const,
      }));
      expect(calculateProgress(steps)).toBe(100);
    });

    it('应该正确计算进度百分比 - 有步骤正在运行', () => {
      const steps = LANGGRAPH_WORKFLOW_STEPS.map((s, index) => {
        if (index === 0) return { ...s, status: 'completed' as const };
        if (index === 1) return { ...s, status: 'running' as const };
        return { ...s, status: 'pending' as const };
      });
      // 1 completed (1/8 = 12.5%) + 0.5 running (0.5/8 = 6.25%) = 18.75% ≈ 19%
      expect(calculateProgress(steps)).toBeGreaterThan(0);
      expect(calculateProgress(steps)).toBeLessThan(20);
    });

    it('应该正确计算进度百分比 - 失败步骤不计入进度', () => {
      const steps = LANGGRAPH_WORKFLOW_STEPS.map((s, index) => {
        if (index === 2) return { ...s, status: 'failed' as const };
        if (index < 2) return { ...s, status: 'completed' as const };
        return { ...s, status: 'pending' as const };
      });
      // 只有前两个步骤完成 (2/8 = 25%)
      expect(calculateProgress(steps)).toBe(25);
    });

    it('空步骤列表应该返回 0', () => {
      expect(calculateProgress([])).toBe(0);
    });
  });

  describe('LANGGRAPH_WORKFLOW_STEPS', () => {
    it('应该包含所有 8 个工作流步骤', () => {
      expect(LANGGRAPH_WORKFLOW_STEPS).toHaveLength(8);
    });

    it('所有步骤应该有必需的属性', () => {
      LANGGRAPH_WORKFLOW_STEPS.forEach(step => {
        expect(step.key).toBeDefined();
        expect(step.label).toBeDefined();
        expect(step.description).toBeDefined();
        expect(step.icon).toBeDefined();
        expect(step.estimatedTime).toBeDefined();
        expect(step.status).toMatch(/^(pending|running|completed|failed)$/);
      });
    });

    it('所有步骤默认状态应该是 pending', () => {
      LANGGRAPH_WORKFLOW_STEPS.forEach(step => {
        expect(step.status).toBe('pending');
      });
    });

    it('应该包含配置验证步骤', () => {
      const step = LANGGRAPH_WORKFLOW_STEPS.find(s => s.key === 'validate_config');
      expect(step).toBeDefined();
      expect(step?.label).toBe('配置验证');
    });

    it('应该包含小说生成步骤', () => {
      const step = LANGGRAPH_WORKFLOW_STEPS.find(s => s.key === 'novel');
      expect(step).toBeDefined();
      expect(step?.label).toBe('小说生成');
    });

    it('应该包含章节生成步骤', () => {
      const step = LANGGRAPH_WORKFLOW_STEPS.find(s => s.key === 'chapters');
      expect(step).toBeDefined();
      expect(step?.label).toBe('章节生成');
    });

    it('应该包含场景分析步骤', () => {
      const step = LANGGRAPH_WORKFLOW_STEPS.find(s => s.key === 'analyze_scenes');
      expect(step).toBeDefined();
      expect(step?.label).toBe('场景分析');
    });

    it('应该包含 TTS 配音步骤', () => {
      const step = LANGGRAPH_WORKFLOW_STEPS.find(s => s.key === 'audio');
      expect(step).toBeDefined();
      expect(step?.label).toBe('TTS配音');
    });

    it('应该包含分镜脚本步骤', () => {
      const step = LANGGRAPH_WORKFLOW_STEPS.find(s => s.key === 'storyboard');
      expect(step).toBeDefined();
      expect(step?.label).toBe('分镜脚本');
    });

    it('应该包含 Veo 视频生成步骤', () => {
      const step = LANGGRAPH_WORKFLOW_STEPS.find(s => s.key === 'veo_video');
      expect(step).toBeDefined();
      expect(step?.label).toBe('Veo视频生成');
    });

    it('应该包含 FFmpeg 合成步骤', () => {
      const step = LANGGRAPH_WORKFLOW_STEPS.find(s => s.key === 'ffmpeg_video');
      expect(step).toBeDefined();
      expect(step?.label).toBe('FFmpeg合成');
    });
  });
});

describe('LangGraph API 集成', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('executeLangGraphWorkflow', () => {
    it('应该调用 executeLangGraphWorkflow API', async () => {
      mockExecuteLangGraphWorkflow.mockResolvedValue(mockVideoState);

      const result = await executeLangGraphWorkflow(mockConfig, {});

      expect(mockExecuteLangGraphWorkflow).toHaveBeenCalledWith(mockConfig, {});
      expect(result).toEqual(mockVideoState);
    });

    it('成功时应该调用 onComplete 回调', async () => {
      mockExecuteLangGraphWorkflow.mockResolvedValue(mockVideoState);

      const onComplete = vi.fn();
      await executeLangGraphWorkflow(mockConfig, { onComplete });

      expect(onComplete).toHaveBeenCalledWith(mockVideoState);
    });

    it('失败时应该调用 onError 回调', async () => {
      const mockError = new Error('执行失败');
      mockExecuteLangGraphWorkflow.mockRejectedValue(mockError);

      const onError = vi.fn();
      await expect(executeLangGraphWorkflow(mockConfig, { onError })).rejects.toThrow();

      expect(onError).toHaveBeenCalled();
    });

    it('应该处理进度更新回调', async () => {
      mockExecuteLangGraphWorkflow.mockImplementation(
        async (_config: any, callbacks: any) => {
          callbacks.onProgress?.({
            currentStep: 'novel',
            stepProgress: 50,
            overallProgress: 25,
            message: '正在生成小说...',
          });
          return mockVideoState;
        }
      );

      const onProgress = vi.fn();
      await executeLangGraphWorkflow(mockConfig, { onProgress });

      expect(onProgress).toHaveBeenCalledWith({
        currentStep: 'novel',
        stepProgress: 50,
        overallProgress: 25,
        message: '正在生成小说...',
      });
    });

    it('应该处理部分结果回调', async () => {
      mockExecuteLangGraphWorkflow.mockImplementation(
        async (_config: any, callbacks: any) => {
          callbacks.onResult?.({
            config: mockVideoState.config,
            novel: mockVideoState.novel,
          });
          return mockVideoState;
        }
      );

      const onResult = vi.fn();
      await executeLangGraphWorkflow(mockConfig, { onResult });

      expect(onResult).toHaveBeenCalledWith({
        config: mockVideoState.config,
        novel: mockVideoState.novel,
      });
    });
  });

  describe('streamLangGraphWorkflow', () => {
    it('应该调用 streamLangGraphWorkflow API', async () => {
      mockStreamLangGraphWorkflow.mockResolvedValue(mockVideoState);

      const result = await streamLangGraphWorkflow(mockConfig, {});

      expect(mockStreamLangGraphWorkflow).toHaveBeenCalledWith(mockConfig, {});
      expect(result).toEqual(mockVideoState);
    });

    it('成功时应该调用 onComplete 回调', async () => {
      mockStreamLangGraphWorkflow.mockResolvedValue(mockVideoState);

      const onComplete = vi.fn();
      await streamLangGraphWorkflow(mockConfig, { onComplete });

      expect(onComplete).toHaveBeenCalledWith(mockVideoState);
    });

    it('失败时应该调用 onError 回调', async () => {
      const mockError = new Error('流处理失败');
      mockStreamLangGraphWorkflow.mockRejectedValue(mockError);

      const onError = vi.fn();
      await expect(streamLangGraphWorkflow(mockConfig, { onError })).rejects.toThrow();

      expect(onError).toHaveBeenCalled();
    });

    it('应该处理流式进度更新', async () => {
      mockStreamLangGraphWorkflow.mockImplementation(
        async (_config: any, callbacks: any) => {
          callbacks.onProgress?.({
            currentStep: 'novel',
            stepProgress: 50,
            overallProgress: 25,
            message: '正在生成小说...',
          });
          return mockVideoState;
        }
      );

      const onProgress = vi.fn();
      await streamLangGraphWorkflow(mockConfig, { onProgress });

      expect(onProgress).toHaveBeenCalledWith({
        currentStep: 'novel',
        stepProgress: 50,
        overallProgress: 25,
        message: '正在生成小说...',
      });
    });

    it('应该处理流式部分结果', async () => {
      mockStreamLangGraphWorkflow.mockImplementation(
        async (_config: any, callbacks: any) => {
          callbacks.onResult?.({
            config: mockVideoState.config,
            novel: mockVideoState.novel,
          });
          return mockVideoState;
        }
      );

      const onResult = vi.fn();
      await streamLangGraphWorkflow(mockConfig, { onResult });

      expect(onResult).toHaveBeenCalledWith({
        config: mockVideoState.config,
        novel: mockVideoState.novel,
      });
    });
  });

  describe('cancelLangGraphExecution', () => {
    it('应该调用 cancelLangGraphExecution API', async () => {
      mockCancelLangGraphExecution.mockResolvedValue(undefined);

      await cancelLangGraphExecution('test-execution-id');

      expect(mockCancelLangGraphExecution).toHaveBeenCalledWith('test-execution-id');
    });

    it('空 executionId 应该抛出错误', async () => {
      await expect(cancelLangGraphExecution('')).rejects.toThrow();
    });
  });
});
