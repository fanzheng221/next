/**
 * LangGraph 类型测试
 *
 * 测试类型定义的完整性和正确性
 */

import { describe, it, expect } from 'vitest';
import {
  VideoState,
  WorkflowConfigFull,
  WorkflowInput,
  LangGraphUIState,
  LangGraphAgentStep,
  LANGGRAPH_WORKFLOW_STEPS,
} from '@/types/langgraph';

describe('LangGraph 类型', () => {
  describe('类型导出', () => {
    it('应该导出 VideoState 类型', () => {
      // 类型检查测试
      const state: VideoState = {
        config: {
          userId: 'test-user',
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
      expect(state.config.userId).toBe('test-user');
    });

    it('应该导出 WorkflowConfigFull 类型', () => {
      // 类型检查测试
      const config: WorkflowConfigFull = {
        mode: 'full',
        userId: 'test-user',
        novel: {
          title: '测试小说',
          genre: '玄幻',
          theme: '冒险',
          chapterCount: 10,
        },
      };
      expect(config.userId).toBe('test-user');
    });

    it('应该导出 WorkflowInput 类型', () => {
      // 类型检查测试
      const input: WorkflowInput = {
        userId: 'test-user',
        title: '测试小说',
        genre: '玄幻',
        theme: '冒险',
        chapterCount: 10,
      };
      expect(input.userId).toBe('test-user');
    });
  });

  describe('LANGGRAPH_WORKFLOW_STEPS', () => {
    it('应该包含所有 8 个工作流步骤', () => {
      expect(LANGGRAPH_WORKFLOW_STEPS).toHaveLength(8);
    });

    it('应该包含配置验证步骤', () => {
      const step = LANGGRAPH_WORKFLOW_STEPS.find(s => s.key === 'validate_config');
      expect(step).toBeDefined();
      expect(step?.label).toBe('配置验证');
      expect(step?.icon).toBe('⚙️');
    });

    it('应该包含小说生成步骤', () => {
      const step = LANGGRAPH_WORKFLOW_STEPS.find(s => s.key === 'novel');
      expect(step).toBeDefined();
      expect(step?.label).toBe('小说生成');
      expect(step?.icon).toBe('📖');
    });

    it('应该包含章节生成步骤', () => {
      const step = LANGGRAPH_WORKFLOW_STEPS.find(s => s.key === 'chapters');
      expect(step).toBeDefined();
      expect(step?.label).toBe('章节生成');
      expect(step?.icon).toBe('📝');
    });

    it('应该包含场景分析步骤', () => {
      const step = LANGGRAPH_WORKFLOW_STEPS.find(s => s.key === 'analyze_scenes');
      expect(step).toBeDefined();
      expect(step?.label).toBe('场景分析');
      expect(step?.icon).toBe('🎬');
    });

    it('应该包含 TTS 配音步骤', () => {
      const step = LANGGRAPH_WORKFLOW_STEPS.find(s => s.key === 'audio');
      expect(step).toBeDefined();
      expect(step?.label).toBe('TTS配音');
      expect(step?.icon).toBe('🎙️');
    });

    it('应该包含分镜脚本步骤', () => {
      const step = LANGGRAPH_WORKFLOW_STEPS.find(s => s.key === 'storyboard');
      expect(step).toBeDefined();
      expect(step?.label).toBe('分镜脚本');
      expect(step?.icon).toBe('🎞️');
    });

    it('应该包含 Veo 视频生成步骤', () => {
      const step = LANGGRAPH_WORKFLOW_STEPS.find(s => s.key === 'veo_video');
      expect(step).toBeDefined();
      expect(step?.label).toBe('Veo视频生成');
      expect(step?.icon).toBe('🎥');
    });

    it('应该包含 FFmpeg 合成步骤', () => {
      const step = LANGGRAPH_WORKFLOW_STEPS.find(s => s.key === 'ffmpeg_video');
      expect(step).toBeDefined();
      expect(step?.label).toBe('FFmpeg合成');
      expect(step?.icon).toBe('🎬');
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
  });

  describe('LangGraphUIState', () => {
    it('应该创建有效的 UI 状态', () => {
      const uiState: LangGraphUIState = {
        isExecuting: true,
        isPaused: false,
        executionId: 'test-execution',
        startedAt: new Date(),
        cachedResults: {
          config: {
            userId: 'test-user',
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
        },
        lastError: {
          type: 'test_error',
          message: '测试错误',
          step: 'test_step',
          retryable: true,
        },
      };
      expect(uiState.isExecuting).toBe(true);
      expect(uiState.executionId).toBe('test-execution');
    });

    it('应该允许部分 UI 状态属性', () => {
      const uiState: LangGraphUIState = {
        isExecuting: false,
        isPaused: false,
      };
      expect(uiState.isExecuting).toBe(false);
    });
  });

  describe('LangGraphAgentStep', () => {
    it('应该创建有效的代理步骤', () => {
      const step: LangGraphAgentStep = {
        key: 'test_step',
        label: '测试步骤',
        description: '测试描述',
        icon: '🧪',
        estimatedTime: '1-2分钟',
        status: 'pending',
      };
      expect(step.key).toBe('test_step');
    });

    it('应该支持所有步骤状态', () => {
      const statuses: Array<'pending' | 'running' | 'completed' | 'failed'> = [
        'pending',
        'running',
        'completed',
        'failed',
      ];
      statuses.forEach(status => {
        const step: LangGraphAgentStep = {
          key: 'test',
          label: 'Test',
          description: 'Test',
          icon: '🧪',
          estimatedTime: '1分钟',
          status,
        };
        expect(step.status).toBe(status);
      });
    });
  });
});
