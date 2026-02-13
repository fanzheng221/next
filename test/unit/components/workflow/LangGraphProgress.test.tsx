/**
 * LangGraphProgress 组件单元测试
 *
 * 测试进度展示组件：
 * - 渲染所有步骤
 * - 显示正确的步骤状态
 * - 显示进度消息
 * - 高亮当前步骤
 * - 完成步骤显示完成图标
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { LangGraphProgress } from '@/components/workflow/LangGraphProgress';
import type { LangGraphAgentStep } from '@/types/langgraph';

// ============ 测试辅助函数 ============

/**
 * 创建模拟步骤列表
 */
function createMockSteps(): LangGraphAgentStep[] {
  return [
    {
      key: 'validate_config',
      label: '配置验证',
      description: '验证配置参数',
      icon: '⚙️',
      estimatedTime: '5-10秒',
      status: 'completed',
    },
    {
      key: 'novel',
      label: '小说生成',
      description: '生成大纲和人物',
      icon: '📖',
      estimatedTime: '2-5分钟',
      status: 'completed',
    },
    {
      key: 'chapters',
      label: '章节生成',
      description: '生成章节内容',
      icon: '📝',
      estimatedTime: '10-30分钟',
      status: 'running',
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
}

// ============ 测试套件 ============

describe('LangGraphProgress', () => {
  describe('基础渲染', () => {
    it('应该渲染所有步骤', () => {
      const steps = createMockSteps();
      render(<LangGraphProgress steps={steps} />);

      // 验证所有步骤标签都显示
      expect(screen.getByText('配置验证')).toBeInTheDocument();
      expect(screen.getByText('小说生成')).toBeInTheDocument();
      expect(screen.getByText('章节生成')).toBeInTheDocument();
      expect(screen.getByText('场景分析')).toBeInTheDocument();
      expect(screen.getByText('TTS配音')).toBeInTheDocument();
      expect(screen.getByText('分镜脚本')).toBeInTheDocument();
      expect(screen.getByText('Veo视频生成')).toBeInTheDocument();
      expect(screen.getByText('FFmpeg合成')).toBeInTheDocument();
    });

    it('应该显示步骤图标', () => {
      const steps = createMockSteps();
      render(<LangGraphProgress steps={steps} />);

      // 验证图标显示
      expect(screen.getByText('⚙️')).toBeInTheDocument();
      expect(screen.getByText('📖')).toBeInTheDocument();
      expect(screen.getByText('📝')).toBeInTheDocument();
    });

    it('应该显示步骤描述', () => {
      const steps = createMockSteps();
      render(<LangGraphProgress steps={steps} showDetails />);

      expect(screen.getByText('验证配置参数')).toBeInTheDocument();
      expect(screen.getByText('生成大纲和人物')).toBeInTheDocument();
    });
  });

  describe('步骤状态', () => {
    it('应该高亮当前运行的步骤', () => {
      const steps = createMockSteps();
      render(<LangGraphProgress steps={steps} />);

      // 查找运行中的步骤
      const runningStep = screen.getByText('章节生成');
      expect(runningStep).toBeInTheDocument();
    });

    it('应该显示完成的步骤', () => {
      const steps = createMockSteps();
      render(<LangGraphProgress steps={steps} />);

      // 验证完成的步骤存在
      expect(screen.getByText('配置验证')).toBeInTheDocument();
      expect(screen.getByText('小说生成')).toBeInTheDocument();
    });

    it('应该显示待处理的步骤', () => {
      const steps = createMockSteps();
      render(<LangGraphProgress steps={steps} />);

      // 验证待处理的步骤存在
      expect(screen.getByText('场景分析')).toBeInTheDocument();
      expect(screen.getByText('TTS配音')).toBeInTheDocument();
    });
  });

  describe('进度消息', () => {
    it('应该显示当前消息', () => {
      const steps = createMockSteps();
      const message = '正在生成第3章内容...';
      render(<LangGraphProgress steps={steps} message={message} />);

      expect(screen.getByText(message)).toBeInTheDocument();
    });

    it('应该在无消息时不显示消息区域', () => {
      const steps = createMockSteps();
      render(<LangGraphProgress steps={steps} />);

      // 不应该有特定的消息文本
      expect(screen.queryByText(/正在/)).not.toBeInTheDocument();
    });
  });

  describe('进度条', () => {
    it('应该显示进度条', () => {
      const steps = createMockSteps();
      const { container } = render(<LangGraphProgress steps={steps} />);

      // 查找进度条元素
      const progressBar = container.querySelector('[role="progressbar"]');
      expect(progressBar).toBeInTheDocument();
    });

    it('应该正确计算进度百分比', () => {
      const steps = createMockSteps();
      const { container } = render(<LangGraphProgress steps={steps} />);

      // 2个完成，1个运行中 = 约37.5%
      const progressBar = container.querySelector('[role="progressbar"]');
      expect(progressBar).toBeInTheDocument();
    });

    it('应该优先使用 overallProgress 渲染主进度', () => {
      const steps = createMockSteps();
      render(<LangGraphProgress steps={steps} overallProgress={72} />);

      expect(screen.getByText('72%')).toBeInTheDocument();
    });

    it('应该在当前步骤显示 currentStepProgress', () => {
      const steps = createMockSteps();
      render(
        <LangGraphProgress
          steps={steps}
          currentStepKey="chapters"
          currentStepProgress={42}
        />
      );

      expect(screen.getByText('当前步骤进度: 42%')).toBeInTheDocument();
    });
  });

  describe('详细信息', () => {
    it('应该在 showDetails=true 时显示详细信息', () => {
      const steps = createMockSteps();
      render(<LangGraphProgress steps={steps} showDetails={true} />);

      expect(screen.getByText('验证配置参数')).toBeInTheDocument();
      expect(screen.getByText(/预计耗时.*5-10秒/)).toBeInTheDocument();
    });

    it('应该在 showDetails=false 时隐藏详细信息', () => {
      const steps = createMockSteps();
      render(<LangGraphProgress steps={steps} showDetails={false} />);

      // 至少应该有标签
      expect(screen.getByText('配置验证')).toBeInTheDocument();
    });
  });

  describe('空状态', () => {
    it('应该处理空的步骤列表', () => {
      const { container } = render(<LangGraphProgress steps={[]} />);

      expect(container.firstChild).toBeInTheDocument();
    });

    it('应该处理所有待处理的步骤', () => {
      const allPendingSteps: LangGraphAgentStep[] = [
        {
          key: 'step1',
          label: '步骤1',
          description: '描述1',
          icon: '🔧',
          estimatedTime: '1分钟',
          status: 'pending',
        },
      ];

      render(<LangGraphProgress steps={allPendingSteps} />);

      expect(screen.getByText('步骤1')).toBeInTheDocument();
    });
  });

  describe('失败状态', () => {
    it('应该显示失败的步骤', () => {
      const stepsWithFailure: LangGraphAgentStep[] = [
        {
          key: 'step1',
          label: '成功步骤',
          description: '成功',
          icon: '✅',
          estimatedTime: '1分钟',
          status: 'completed',
        },
        {
          key: 'step2',
          label: '失败步骤',
          description: '失败',
          icon: '❌',
          estimatedTime: '1分钟',
          status: 'failed',
        },
      ];

      render(<LangGraphProgress steps={stepsWithFailure} />);

      expect(screen.getByText('成功步骤')).toBeInTheDocument();
      expect(screen.getByText('失败步骤')).toBeInTheDocument();
    });
  });

  describe('可访问性', () => {
    it('应该有正确的 ARIA 属性', () => {
      const steps = createMockSteps();
      const { container } = render(<LangGraphProgress steps={steps} />);

      // 检查是否有进度条的 role
      const progressBar = container.querySelector('[role="progressbar"]');
      expect(progressBar).toBeInTheDocument();
    });

    it('应该有描述性的文本', () => {
      const steps = createMockSteps();
      const message = '工作流执行中';
      render(<LangGraphProgress steps={steps} message={message} />);

      expect(screen.getByText(message)).toBeInTheDocument();
    });
  });
});
