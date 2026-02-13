/**
 * 完整工作流 API
 *
 * 使用 LangGraph 多代理架构执行端到端的视频生成工作流
 */

import { NextRequest, NextResponse } from 'next/server';
import { runVideoWorkflow, streamVideoWorkflow, type WorkflowInput } from '@/lib/ai/langgraph';
import { initLangSmith } from '@/lib/ai/langchain/config';

// 初始化 LangSmith（用于追踪）
initLangSmith();

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // 验证必填字段
    if (!body.title || !body.genre || !body.theme) {
      return NextResponse.json(
        {
          error: 'Missing required fields',
          required: {
            title: body.title,
            genre: body.genre,
            theme: body.theme,
          },
        },
        { status: 400 }
      );
    }

    // 验证用户 ID
    const userId = body.userId || req.headers.get('x-user-id');
    if (!userId) {
      return NextResponse.json(
        { error: 'Missing userId' },
        { status: 401 }
      );
    }

    // 准备工作流输入
    const workflowInput: WorkflowInput = {
      userId,
      title: body.title,
      genre: body.genre,
      theme: body.theme,
      chapterCount: body.chapterCount,
      visualStyle: body.visualStyle,
      aspectRatio: body.aspectRatio,
      useVeo: body.useVeo,
      voice: body.voice,
      rate: body.rate,
    };

    // 检查是否使用流式输出
    const useStream = body.stream === true;

    if (useStream) {
      // 流式执行 - 返回 Server-Sent Events
      const encoder = new TextEncoder();

      const stream = new ReadableStream({
        async start(controller) {
          try {
            for await (const update of streamVideoWorkflow(workflowInput)) {
              const data = `data: ${JSON.stringify(update)}\n\n`;
              controller.enqueue(encoder.encode(data));
            }

            // 发送完成信号
            controller.enqueue(encoder.encode('data: {"done":true}\n\n'));
            controller.close();
          } catch (error) {
            controller.error(error);
          }
        },
      });

      return new NextResponse(stream, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
        },
      });
    } else {
      // 非流式执行 - 等待完整结果
      const startTime = Date.now();
      const result = await runVideoWorkflow(workflowInput);
      const duration = Date.now() - startTime;

      // 检查是否有错误
      if (result.error) {
        return NextResponse.json(
          {
            error: result.error.type,
            message: result.error.message,
            step: result.error.step,
            retryable: result.error.retryable,
          },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        data: {
          novel: result.novel ? {
            outline: result.novel.outline,
            characters: result.novel.characters,
            chapters: result.novel.chapters,
          } : null,
          storyboard: result.storyboard,
          video: result.video,
          progress: result.progress,
        },
        metadata: {
          generatedAt: new Date().toISOString(),
          duration,
          durationFormatted: formatDuration(duration),
          workflowEngine: 'langgraph',
        },
      });
    }
  } catch (error) {
    console.error('LangGraph workflow execution error:', error);

    return NextResponse.json(
      {
        error: 'Failed to execute workflow',
        details: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'LangGraph Workflow API',
    version: '2.0.0',
    architecture: 'multi-agent-langgraph',
    documentation: {
      overview: 'Execute end-to-end novel to video workflow using LangGraph multi-agent architecture',
      agents: [
        { name: 'validate_config', description: '配置验证和默认值设置' },
        { name: 'novel', description: '生成小说大纲和人物' },
        { name: 'chapters', description: '生成章节内容' },
        { name: 'analyze_scenes', description: '场景分析' },
        { name: 'audio', description: 'TTS 配音生成' },
        { name: 'storyboard', description: '生成分镜脚本' },
        { name: 'veo_video', description: 'Veo 视频生成' },
        { name: 'ffmpeg_video', description: 'FFmpeg 视频合成' },
      ],
      phases: [
        {
          name: '配置验证',
          percentage: 5,
          steps: ['验证配置', '设置默认值'],
        },
        {
          name: '小说生成',
          percentage: 15,
          steps: ['生成大纲', '生成人物'],
        },
        {
          name: '章节生成',
          percentage: 40,
          steps: ['并行生成章节内容'],
        },
        {
          name: '场景分析',
          percentage: 10,
          steps: ['分析场景', '提取场景元素'],
        },
        {
          name: '音频生成',
          percentage: 5,
          steps: ['TTS 配音'],
        },
        {
          name: '分镜脚本',
          percentage: 15,
          steps: ['生成分镜', '生成镜头列表'],
        },
        {
          name: '视频生成',
          percentage: 10,
          steps: ['生成视频', '合并音频'],
        },
      ],
    },
    usage: {
      method: 'POST',
      headers: {
        'x-user-id': 'string (required) - 用户 ID',
      },
      body: {
        title: 'string (required) - 小说标题',
        genre: 'string (required) - 类型',
        theme: 'string (required) - 主题',
        chapterCount: 'number (optional, default: 5) - 章节数量',
        visualStyle: 'string (optional, default: "电影感") - 视觉风格',
        aspectRatio: 'string (optional, default: "16:9") - 宽高比',
        useVeo: 'boolean (optional, default: true) - 是否使用 Veo',
        voice: 'string (optional, default: "zh-CN-XiaoxiaoNeural") - TTS 音色',
        rate: 'number (optional, default: 1.0) - TTS 语速',
        stream: 'boolean (optional, default: false) - 是否使用流式输出',
      },
      example: {
        title: '修仙传说',
        genre: '玄幻',
        theme: '凡人修仙，逆天改命',
        chapterCount: 3,
        visualStyle: '电影感',
        aspectRatio: '16:9',
        useVeo: true,
        voice: 'zh-CN-XiaoxiaoNeural',
        rate: 1.0,
        stream: false,
      },
    },
    streaming: {
      enabled: true,
      contentType: 'text/event-stream',
      description: 'Set stream=true to enable Server-Sent Events for real-time progress updates',
    },
    langsmith: {
      enabled: !!process.env.LANGCHAIN_API_KEY,
      project: process.env.LANGCHAIN_PROJECT,
      url: `https://smith.langchain.com/${process.env.LANGCHAIN_PROJECT}`,
    },
  });
}

/**
 * 格式化时长
 */
function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  }
  return `${seconds}s`;
}
