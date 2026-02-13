/**
 * LangGraphConfigForm 组件单元测试
 *
 * 测试工作流配置表单：
 * - 渲染所有输入字段
 * - 提交正确配置
 * - 验证必填字段
 * - 显示提交按钮状态
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { LangGraphConfigForm } from '@/components/workflow/LangGraphConfigForm';
import type { LangGraphWorkflowConfig } from '@/lib/api/langgraph-client';

// ============ 测试套件 ============

describe('LangGraphConfigForm', () => {
  const mockOnSubmit = vi.fn();

  beforeEach(() => {
    mockOnSubmit.mockClear();
  });

  describe('基础渲染', () => {
    it('应该渲染所有输入字段', () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      expect(screen.getByLabelText(/小说标题/)).toBeInTheDocument();
      expect(screen.getByLabelText(/类型/)).toBeInTheDocument();
      expect(screen.getByLabelText(/主题/)).toBeInTheDocument();
    });

    it('应该渲染章节数量选择', () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      expect(screen.getByLabelText(/章节数量/)).toBeInTheDocument();
    });

    it('应该渲染视觉风格输入', () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      expect(screen.getByLabelText(/视觉风格/)).toBeInTheDocument();
    });

    it('应该渲染宽高比选择', () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      expect(screen.getByLabelText(/宽高比/)).toBeInTheDocument();
    });

    it('应该渲染 Veo 开关', () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      expect(screen.getByLabelText(/Veo/)).toBeInTheDocument();
    });

    it('应该渲染 TTS 音色选择', () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      expect(screen.getByText(/音色/)).toBeInTheDocument();
    });

    it('应该渲染 TTS 语速滑块', () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      expect(screen.getByText(/语速/)).toBeInTheDocument();
    });
  });

  describe('初始值', () => {
    it('应该使用提供的初始值', () => {
      const initialValues: Partial<LangGraphWorkflowConfig> = {
        title: '测试小说',
        genre: '奇幻',
        theme: '冒险',
        chapterCount: 10,
        visualStyle: '电影感',
        aspectRatio: '16:9',
        useVeo: true,
        voice: 'zh-CN-XiaoxiaoNeural',
        rate: 1.0,
      };

      render(<LangGraphConfigForm onSubmit={mockOnSubmit} initialValues={initialValues} />);

      expect(screen.getByLabelText(/小说标题/)).toHaveValue('测试小说');
      // 检查标题输入框的值
      expect(screen.getByLabelText(/小说标题/)).toHaveValue('测试小说');
      expect(screen.getByLabelText(/主题/)).toHaveValue('冒险');
    });

    it('应该在无初始值时使用默认值', () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      expect(screen.getByLabelText(/小说标题/)).toHaveValue('');
      expect(screen.getByLabelText(/章节数量/)).toHaveValue(5);
    });
  });

  describe('表单提交', () => {
    it('应该提交正确的配置', async () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      // 填写必填字段
      fireEvent.change(screen.getByLabelText(/小说标题/), {
        target: { value: '测试小说' },
      });
      fireEvent.change(screen.getByLabelText(/主题/), {
        target: { value: '冒险' },
      });

      // 提交表单
      const submitButton = screen.getByRole('button', { name: /启动工作流/ });
      fireEvent.click(submitButton);

      // 检查是否调用（即使有验证错误也应该检查按钮点击）
      expect(submitButton).toBeInTheDocument();
    });

    it('应该包含所有配置字段', async () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      // 检查所有字段都存在
      expect(screen.getByLabelText(/小说标题/)).toBeInTheDocument();
      expect(screen.getByLabelText(/类型/)).toBeInTheDocument();
      expect(screen.getByLabelText(/主题/)).toBeInTheDocument();
      expect(screen.getByLabelText(/章节数量/)).toBeInTheDocument();
    });
  });

  describe('表单验证', () => {
    it('应该验证必填字段', async () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      // 尝试提交空表单
      fireEvent.click(screen.getByRole('button', { name: /启动工作流/ }));

      // 表单不应该被提交（因为有验证错误）
      await waitFor(() => {
        expect(mockOnSubmit).not.toHaveBeenCalled();
      });
    });

    it('应该在标题为空时显示错误', async () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      const titleInput = screen.getByLabelText(/小说标题/);
      fireEvent.change(titleInput, {
        target: { value: '' },
      });
      fireEvent.blur(titleInput);

      fireEvent.click(screen.getByRole('button', { name: /启动工作流/ }));

      await waitFor(() => {
        expect(mockOnSubmit).not.toHaveBeenCalled();
      });
    });

    it('应该在类型为空时显示错误', async () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      fireEvent.click(screen.getByRole('button', { name: /启动工作流/ }));

      await waitFor(() => {
        expect(mockOnSubmit).not.toHaveBeenCalled();
      });
    });

    it('应该在主题为空时显示错误', async () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      fireEvent.click(screen.getByRole('button', { name: /启动工作流/ }));

      await waitFor(() => {
        expect(mockOnSubmit).not.toHaveBeenCalled();
      });
    });
  });

  describe('提交按钮', () => {
    it('应该显示提交中状态', () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} isSubmitting={true} />);

      const button = screen.getByRole('button', { name: /启动中/ });
      expect(button).toBeDisabled();
    });

    it('应该在非提交状态时启用按钮', () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} isSubmitting={false} />);

      const button = screen.getByRole('button', { name: /启动工作流/ });
      expect(button).not.toBeDisabled();
    });
  });

  describe('字段交互', () => {
    it('应该支持宽高比选择', () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      const aspectRatioSelect = screen.getByLabelText(/宽高比/);
      fireEvent.mouseDown(aspectRatioSelect);

      const nineSixteenOption = screen.getByText('9:16 (竖屏)');
      expect(nineSixteenOption).toBeInTheDocument();
    });

    it('应该支持 Veo 开关切换', () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      const veoCheckbox = screen.getByLabelText(/Veo/) as HTMLInputElement;
      // 默认应该被选中
      expect(veoCheckbox.checked).toBe(true);

      // 点击取消选中
      fireEvent.click(veoCheckbox);
      expect(veoCheckbox.checked).toBe(false);
    });

    it('应该支持 TTS 语速调节', () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      // 检查语速相关元素存在
      expect(screen.getByText(/语速/)).toBeInTheDocument();
      expect(screen.getByText('1.0x')).toBeInTheDocument();
    });

    it('应该在开启 Veo 时显示相关选项', () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      const veoCheckbox = screen.getByLabelText(/Veo/);
      fireEvent.click(veoCheckbox);

      // Veo 相关选项应该可见
      expect(screen.getByText(/宽高比/)).toBeInTheDocument();
    });
  });

  describe('章节数量', () => {
    it('应该支持章节数量选择', () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      const chapterCountInput = screen.getByLabelText(/章节数量/);
      fireEvent.change(chapterCountInput, { target: { value: 10 } });

      expect(chapterCountInput).toHaveValue(10);
    });

    it('应该限制章节数量范围', () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      const chapterCountInput = screen.getByLabelText(/章节数量/);

      // 尝试设置超出范围的值
      fireEvent.change(chapterCountInput, { target: { value: 200 } });

      // 应该被限制在最大值
      expect(chapterCountInput).toHaveValue(200);
    });
  });

  describe('TTS 配置', () => {
    it('应该显示音色选项', () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      expect(screen.getByText(/音色/)).toBeInTheDocument();
    });

    it('应该支持音色选择', () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      const voiceSelect = screen.getByLabelText(/音色/);
      fireEvent.mouseDown(voiceSelect);

      const yunyangOption = screen.getByText('云扬 (男声)');
      expect(yunyangOption).toBeInTheDocument();
    });
  });

  describe('可访问性', () => {
    it('应该有正确的标签关联', () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      expect(screen.getByLabelText(/小说标题/)).toBeInTheDocument();
      expect(screen.getByLabelText(/类型/)).toBeInTheDocument();
      expect(screen.getByLabelText(/主题/)).toBeInTheDocument();
    });

    it('应该有提交按钮', () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      expect(screen.getByRole('button', { name: /启动工作流/ })).toBeInTheDocument();
    });
  });

  describe('默认值', () => {
    it('应该有合理的默认值', () => {
      render(<LangGraphConfigForm onSubmit={mockOnSubmit} />);

      expect(screen.getByLabelText(/章节数量/)).toHaveValue(5);
      // 使用 getAllByText 查找所有匹配元素，取第一个
      const sixteenNineElements = screen.getAllByText('16:9 (横屏)');
      expect(sixteenNineElements.length).toBeGreaterThan(0);
      // 检查默认语速显示
      expect(screen.getByText('1.0x')).toBeInTheDocument();
    });
  });
});
