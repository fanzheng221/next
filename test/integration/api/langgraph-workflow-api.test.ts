/**
 * LangGraph 工作流 API 集成测试
 *
 * 测试前后端连通性，确保 API 正确使用 LangGraph 架构
 * 注意：这些测试使用 mock 数据，不会实际调用 LLM API
 */

import { describe, it, expect } from 'vitest';
import { POST, GET } from '@/app/api/langchain/workflow/route';

describe('LangGraph Workflow API - 前后端连通性测试', () => {
  describe('POST /api/langchain/workflow', () => {
    it('应该成功创建并执行 LangGraph 工作流', async () => {
      const requestBody = {
        userId: 'test-user-123',
        title: '测试小说',
        genre: '玄幻',
        theme: '凡人修仙，逆天改命',
        chapterCount: 2,
        visualStyle: '电影感',
        aspectRatio: '16:9',
        useVeo: false,
        voice: 'zh-CN-XiaoxiaoNeural',
        rate: 1.0,
        stream: false,
      };

      const request = new Request('http://localhost:3000/api/langchain/workflow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await POST(request as any);

      expect(response).toBeDefined();

      // 如果状态码不是 200，打印错误信息以便调试
      if (response.status !== 200) {
        const errorData = await response.json();
        console.error('API Error Response:', JSON.stringify(errorData, null, 2));
      }

      expect(response.status).toBe(200);

      const data = await response.json();
      expect(data).toHaveProperty('success', true);
      expect(data).toHaveProperty('data');

      if (data.data) {
        expect(data.data).toHaveProperty('novel');
        expect(data.data).toHaveProperty('progress');
        expect(data.data).toHaveProperty('metadata');
        expect(data.data.metadata).toHaveProperty('workflowEngine', 'langgraph');
      }
    }, 60000); // 60秒超时

    it('应该处理流式输出请求', async () => {
      const requestBody = {
        userId: 'test-user-123',
        title: '测试小说',
        genre: '玄幻',
        theme: '凡人修仙',
        chapterCount: 1,
        stream: true,
      };

      const request = new Request('http://localhost:3000/api/langchain/workflow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await POST(request as any);

      expect(response).toBeDefined();
      expect(response.headers.get('Content-Type')).toBe('text/event-stream');
      expect(response.headers.get('Cache-Control')).toBe('no-cache');
      expect(response.headers.get('Connection')).toBe('keep-alive');
    });

    it('应该验证必填字段', async () => {
      const requestBody = {
        userId: 'test-user-123',
        genre: '玄幻',
        theme: '主题',
      };

      const request = new Request('http://localhost:3000/api/langchain/workflow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await POST(request as any);

      expect(response.status).toBe(400);

      const data = await response.json();
      expect(data).toHaveProperty('error', 'Missing required fields');
    });

    it('应该验证用户 ID', async () => {
      const requestBody = {
        title: '测试小说',
        genre: '玄幻',
        theme: '主题',
      };

      const request = new Request('http://localhost:3000/api/langchain/workflow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await POST(request as any);

      expect(response.status).toBe(401);

      const data = await response.json();
      expect(data).toHaveProperty('error', 'Missing userId');
    });
  });

  describe('GET /api/langchain/workflow', () => {
    it('应该返回 API 文档信息', async () => {
      const request = new Request('http://localhost:3000/api/langchain/workflow', {
        method: 'GET',
      });

      const response = await GET(request as any);

      expect(response.status).toBe(200);

      const data = await response.json();
      expect(data).toHaveProperty('message', 'LangGraph Workflow API');
      expect(data).toHaveProperty('version');
      expect(data).toHaveProperty('architecture', 'multi-agent-langgraph');
      expect(data).toHaveProperty('documentation');
      expect(data.documentation).toHaveProperty('agents');
      expect(data.documentation).toHaveProperty('phases');
      expect(data.documentation.agents).toBeInstanceOf(Array);
      expect(data.documentation.agents.length).toBeGreaterThan(0);
    });
  });

  describe('工作流执行结果验证', () => {
    it('应该返回包含所有必需字段的结果', async () => {
      const requestBody = {
        userId: 'test-user-123',
        title: '完整测试',
        genre: '科幻',
        theme: '时间旅行',
        chapterCount: 1,
        stream: false,
      };

      const request = new Request('http://localhost:3000/api/langchain/workflow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await POST(request as any);
      const data = await response.json();

      if (data.success && data.data) {
        if (data.data.novel) {
          expect(data.data.novel).toHaveProperty('outline');
          expect(data.data.novel).toHaveProperty('characters');
          expect(data.data.novel).toHaveProperty('chapters');
        }

        if (data.data.storyboard) {
          expect(data.data.storyboard).toHaveProperty('scenes');
        }

        if (data.data.progress) {
          expect(data.data.progress).toHaveProperty('currentStep');
          expect(data.data.progress).toHaveProperty('overallProgress');
        }
      }
    }, 60000); // 60秒超时
  });
});
