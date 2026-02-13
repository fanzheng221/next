'use client';

/**
 * 工作流执行页面
 *
 * 支持端到端的小说到视频自动化工作流：
 * - 配置工作流参数
 * - 实时进度追踪
 * - 暂停/恢复/取消控制
 * - 分步骤结果展示
 */

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Card,
  Button,
  Tabs,
  Progress,
  Tag,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  Field,
  FieldLabel,
  FieldDescription,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  Input,
} from '@/components/ui';
import {
  Play,
  Pause,
  Square,
  Settings,
  CheckCircle2,
  FileText,
  Video,
  Workflow,
  RefreshCw,
  Database,
  ArrowLeft,
} from 'lucide-react';
import { useWorkflowPolling } from '@/hooks/use-workflow-polling';
import { useUIStore } from '@/stores';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { StepResultEditor } from '@/components/workflow/StepResultEditor';
import LangGraphProgress from '@/components/workflow/LangGraphProgress';

// ============ 表单 Schema ============

const workflowConfigSchema = z.object({
  novel: z.object({
    title: z.string().min(1, '标题不能为空'),
    genre: z.enum([
      '玄幻',
      '仙侠',
      '都市',
      '科幻',
      '武侠',
      '历史',
      '军事',
      '悬疑',
      '恐怖',
      '言情',
      '青春',
      '其他',
    ]),
    theme: z.string().min(1, '主题不能为空'),
    chapterCount: z.number().int().min(1, '至少1章').max(100, '最多100章'),
  }),
  storyboard: z
    .object({
      visualStyle: z.string().min(1, '视觉风格不能为空'),
      aspectRatio: z.enum(['16:9', '9:16', '4:3', '1:1']),
      shotDensity: z.enum(['sparse', 'medium', 'dense']),
    })
    .optional(),
  video: z
    .object({
      resolution: z.enum(['720p', '1080p', '4k']),
      fps: z.number().int().min(24, '最少24fps').max(60, '最多60fps'),
      format: z.enum(['mp4', 'webm', 'mov']),
    })
    .optional(),
  tts: z
    .object({
      voice: z.string().min(1, '请选择语音'),
      rate: z.number().min(0.5, '最小0.5').max(2, '最大2'),
    })
    .optional(),
});

type WorkflowConfigForm = z.infer<typeof workflowConfigSchema>;

// 类型定义
export type WorkflowStatus = 'idle' | 'running' | 'paused' | 'completed' | 'failed' | 'cancelled';

export interface WorkflowProgress {
  currentStep: string;
  currentStepIndex: number;
  totalSteps: number;
  stepProgress: number;
  overallProgress: number;
  message: string;
}

export interface WorkflowConfig {
  mode?: 'full' | 'incremental';
  existingData?: {
    novelId?: string;
    storyboardId?: string;
    skipSteps?: string[];
  };
  userId?: string;
  novel?: {
    title: string;
    genre: string;
    theme: string;
    chapterCount: number;
  };
  storyboard?: {
    visualStyle: string;
    aspectRatio: '16:9' | '9:16' | '4:3' | '1:1';
    shotDensity: 'sparse' | 'medium' | 'dense';
  };
  video?: {
    resolution: '720p' | '1080p' | '4k';
    fps: number;
    format: 'mp4' | 'webm' | 'mov';
    useVeo?: boolean;
    aspectRatio?: '16:9' | '9:16';
    enableMerge?: boolean;
  };
  tts?: {
    voice?: string;
    rate?: number;
  };
}

export interface WorkflowResult {
  novel?: {
    outline: any;
    chapters: any[];
    characters: any[];
  };
  storyboard?: {
    scenes: any[];
    shots: any[];
  };
  video?: {
    outputPath?: string;
    duration?: number;
    url?: string;
    audioTracks?: Array<{
      chapterNumber: number;
      url: string;
      duration: number;
    }>;
  };
  novelId?: string;
  storyboardId?: string;
}

interface ImportData {
  novels: Array<{
    id: string;
    title: string;
    genre: string;
    status: string;
    chapterCount: number;
    createdAt: string;
    updatedAt: string;
  }>;
  storyboards: Array<{
    id: string;
    novelId: string;
    novelTitle: string;
    visualStyle: string;
    aspectRatio: string;
    status: string;
    progress: number;
    shotCount: number;
    createdAt: string;
    updatedAt: string;
  }>;
}

const genreOptions = [
  { label: '🗡️ 玄幻', value: '玄幻' },
  { label: '⚔️ 仙侠', value: '仙侠' },
  { label: '🏙️ 都市', value: '都市' },
  { label: '🚀 科幻', value: '科幻' },
  { label: '🥋 武侠', value: '武侠' },
  { label: '📜 历史', value: '历史' },
  { label: '🎖️ 军事', value: '军事' },
  { label: '🔍 悬疑', value: '悬疑' },
  { label: '👻 恐怖', value: '恐怖' },
  { label: '💕 言情', value: '言情' },
  { label: '🌸 青春', value: '青春' },
  { label: '✨ 其他', value: '其他' },
];

const visualStyleOptions = [
  { label: '赛博朋克', value: '赛博朋克' },
  { label: '古风', value: '古风' },
  { label: '现代', value: '现代' },
  { label: '写实', value: '写实' },
  { label: '卡通', value: '卡通' },
];

const shotDensityOptions = [
  { label: '稀疏', value: 'sparse' },
  { label: '中等', value: 'medium' },
  { label: '密集', value: 'dense' },
];

const resolutionOptions = [
  { label: '720p (HD)', value: '720p' },
  { label: '1080p (Full HD)', value: '1080p' },
  { label: '4K (Ultra HD)', value: '4k' },
];

const formatOptions = [
  { label: 'MP4', value: 'mp4' },
  { label: 'WebM', value: 'webm' },
  { label: 'MOV', value: 'mov' },
];

const voiceOptions = [
  { label: '晓晓（温柔女声）', value: 'zh-CN-XiaoxiaoNeural' },
  { label: '云希（温和男声）', value: 'zh-CN-YunxiNeural' },
  { label: '云扬（沉稳男声）', value: 'zh-CN-YunyangNeural' },
  { label: '晓伊（亲切女声）', value: 'zh-CN-XiaoyiNeural' },
];

// 使用 WorkflowStatus 作为状态类型，不再定义单独的 WorkflowStep

interface StepConfig {
  key: string;
  label: string;
  icon: React.ReactNode;
  estimatedTime: string;
}

const WORKFLOW_STEPS: StepConfig[] = [
  { key: 'validate_config', label: '配置验证', icon: <Settings />, estimatedTime: '5-15秒' },
  { key: 'novel', label: '小说生成', icon: <FileText />, estimatedTime: '1-3分钟' },
  { key: 'chapters', label: '生成章节', icon: <FileText />, estimatedTime: '10-20分钟' },
  { key: 'analyze_scenes', label: '分析场景', icon: <Workflow />, estimatedTime: '2-3分钟' },
  { key: 'audio', label: '合成语音', icon: <Video />, estimatedTime: '3-5分钟' },
  { key: 'storyboard', label: '生成分镜', icon: <Video />, estimatedTime: '2-5分钟' },
  { key: 'video', label: '合成视频', icon: <Video />, estimatedTime: '2-5分钟' },
];

export default function WorkflowPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const executionIdFromUrl = searchParams.get('executionId');

  const { showNotification } = useUIStore();

  // 工作流状态
  const [workflowStatus, setWorkflowStatus] = useState<WorkflowStatus>('idle');
  const [progress, setProgress] = useState<WorkflowProgress>({
    currentStep: '',
    currentStepIndex: 0,
    totalSteps: WORKFLOW_STEPS.length,
    stepProgress: 0,
    overallProgress: 0,
    message: '',
  });

  // 配置状态
  const [configOpen, setConfigOpen] = useState(false);
  const [importMode, setImportMode] = useState(false);
  const [selectedNovelId, setSelectedNovelId] = useState<string>();
  const [selectedStoryboardId, setSelectedStoryboardId] = useState<string>();

  // 获取可导入数据
  const { data: importData } = useQuery({
    queryKey: ['workflow-import-data'],
    queryFn: async (): Promise<{
      novels: Array<{
        id: string;
        title: string;
        genre: string;
        hasOutline: boolean;
        hasCharacters: boolean;
        chapterCount: number;
        hasStoryboard: boolean;
        outline: any;
        chapters: any[];
        characters: any[];
      }>;
      storyboards: Array<{
        id: string;
        novelId: string;
        novelTitle: string;
        visualStyle: string;
        aspectRatio: string;
        shots: any[];
      }>;
    }> => {
      const response = await fetch('/api/workflows/import-data');
      const result = await response.json();
      return result.data || { novels: [], storyboards: [] };
    },
    enabled: importMode,
  });

  const form = useForm<WorkflowConfigForm>({
    defaultValues: {
      novel: {
        title: '',
        genre: '玄幻',
        theme: '冒险',
        chapterCount: 10,
      },
      storyboard: {
        visualStyle: '赛博朋克',
        aspectRatio: '16:9',
        shotDensity: 'medium',
      },
      video: {
        resolution: '1080p',
        fps: 24,
        format: 'mp4',
      },
      tts: {
        voice: 'zh-CN-XiaoxiaoNeural',
        rate: 1.0,
      },
    },
    resolver: zodResolver(workflowConfigSchema),
  });

  // 结果状态
  const [result, setResult] = useState<WorkflowResult | null>(null);
  const [activeTab, setActiveTab] = useState('progress');
  // 工作流执行 ID
  const [executionId, setExecutionId] = useState<string>(executionIdFromUrl || '');
  // 页面可见性状态（用于优化轮询）
  const [isPageVisible, setIsPageVisible] = useState(true);

  // 监听页面可见性变化
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsPageVisible(!document.hidden);
      if (!document.hidden) {
        console.log('👁️ 页面变为可见，恢复轮询');
      } else {
        console.log('👁️ 页面变为不可见，暂停轮询');
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // 使用 polling hook 替代 SSE
  useWorkflowPolling({
    executionId,
    interval: 1000, // 改为 1 秒轮询
    // ✅ 修复：只有当 executionId 存在、状态为 running/paused、页面可见时才启用轮询
    // 这避免了在 handleStart 中提前设置 status='running' 时就开始轮询
    enabled: !!executionId && ['running', 'paused'].includes(workflowStatus) && isPageVisible,
    onStatusChange: (status) => {
      setWorkflowStatus(status);
    },
    onProgress: (newProgress) => {
      setProgress(newProgress);
    },
    onResult: (newResult) => {
      if (newResult) {
        setResult((prev) => ({ ...(prev || {}), ...newResult }) as any);
      }
    },
    onError: (error) => {
      showNotification({
        type: 'error',
        title: '工作流执行失败',
        message: error,
      });
      setWorkflowStatus('failed');
    },
    onComplete: (res) => {
      showNotification({
        type: 'success',
        title: '工作流已完成',
        message: '所有步骤执行成功',
      });
      setWorkflowStatus('completed');
      setResult(res);
    },
  });

  // ✅ 初始获取工作流状态（当从列表页点击进入时）
  useEffect(() => {
    let isMounted = true;

    // 如果 URL 中有 executionId，立即获取该工作流的最新状态
    if (executionIdFromUrl) {
      setExecutionId(executionIdFromUrl);
      console.log('📥 从 URL 获取工作流 ID:', executionIdFromUrl, '- 开始获取工作流状态');

      const fetchWorkflowStatus = async () => {
        try {
          const response = await fetch(`/api/workflows/${executionIdFromUrl}`);
          const data = await response.json();

          if (data.success && data.data && isMounted) {
            const workflow = data.data;

            console.log('✅ 获取工作流状态成功:', {
              id: workflow.id,
              status: workflow.status,
              progress: workflow.progress,
              hasResult: !!workflow.result,
            });

            // 设置工作流状态
            setWorkflowStatus(workflow.status);

            // 设置进度
            if (workflow.progress) {
              setProgress({
                currentStep: workflow.progress.currentStep || '',
                currentStepIndex: workflow.progress.currentStepIndex ?? 0,
                totalSteps: workflow.progress.totalSteps || WORKFLOW_STEPS.length,
                stepProgress: workflow.progress.stepProgress || 0,
                overallProgress: workflow.progress.overallProgress || 0,
                message: workflow.progress.message || '',
              });
            }

            // 设置结果
            if (workflow.result) {
              setResult(workflow.result);
            }

            // 恢复表单配置
            const config = workflow.config;
            if (config?.novel) {
              form.setValue('novel.title', config.novel.title);
              form.setValue('novel.genre', config.novel.genre as any);
              form.setValue('novel.theme', config.novel.theme);
              form.setValue('novel.chapterCount', config.novel.chapterCount);
            }
            if (config?.storyboard) {
              form.setValue('storyboard.visualStyle', config.storyboard.visualStyle);
              form.setValue('storyboard.aspectRatio', config.storyboard.aspectRatio as any);
              form.setValue('storyboard.shotDensity', config.storyboard.shotDensity as any);
            }

            console.log('🔄 工作流状态已恢复');
          } else if (!data.success && isMounted) {
            console.error('❌ 获取工作流状态失败:', data.error);
            // 如果工作流不存在，清空 executionId
            if (data.error?.includes('not found') || data.error?.includes('不存在')) {
              setExecutionId('');
              showNotification({
                type: 'error',
                title: '工作流不存在',
                message: '该工作流可能已被删除',
              });
            }
          }
        } catch (error) {
          if (isMounted) {
            console.error('❌ 获取工作流状态时出错:', error);
          }
        }
      };

      fetchWorkflowStatus();
    }

    return () => {
      isMounted = false;
    };
  }, [executionIdFromUrl]);

  // 页面加载时，尝试从数据库恢复工作流状态（仅在没有 executionIdFromUrl 时）
  useEffect(() => {
    let isMounted = true;

    // 如果 URL 中有 executionId，上面的 useEffect 已经处理了，这里跳过
    if (executionIdFromUrl) {
      return;
    }

    // 页面加载时，尝试从数据库恢复工作流状态
    const restoreWorkflowState = async () => {
      try {
        // 获取最近的工作流列表
        const response = await fetch('/api/workflows?limit=1');
        const data = await response.json();

        if (data.success && data.data && data.data.length > 0 && isMounted) {
          const latestWorkflow = data.data[0];

          // 只恢复暂停的工作流
          if (latestWorkflow.status === 'paused') {
            setExecutionId(latestWorkflow.id);
            if (latestWorkflow.progress) {
              setProgress({
                currentStep: latestWorkflow.progress.currentStep || '',
                currentStepIndex: latestWorkflow.progress.currentStepIndex ?? 0,
                totalSteps: latestWorkflow.progress.totalSteps || WORKFLOW_STEPS.length,
                stepProgress: latestWorkflow.progress.stepProgress || 0,
                overallProgress: latestWorkflow.progress.overallProgress || 0,
                message: latestWorkflow.progress.message || '工作流已暂停，可以继续执行',
              });
            } else {
              const currentStepIndex = latestWorkflow.completedSteps?.length || 0;
              setProgress({
                currentStep: latestWorkflow.currentStep || '',
                currentStepIndex,
                totalSteps: WORKFLOW_STEPS.length,
                stepProgress: 0,
                overallProgress: Math.floor((currentStepIndex / Math.max(1, WORKFLOW_STEPS.length - 1)) * 100),
                message: '工作流已暂停或等待审核，可以继续执行',
              });
            }

            // 恢复工作流状态
            if (latestWorkflow.result) {
              setResult(latestWorkflow.result);
            }

            // 根据数据库状态设置UI状态
            setWorkflowStatus(latestWorkflow.status);

            // 恢复表单配置
            const config = latestWorkflow.config;
            if (config?.novel) {
              form.setValue('novel.title', config.novel.title);
              form.setValue('novel.genre', config.novel.genre as any);
              form.setValue('novel.theme', config.novel.theme);
              form.setValue('novel.chapterCount', config.novel.chapterCount);
            }
            if (config?.storyboard) {
              form.setValue('storyboard.visualStyle', config.storyboard.visualStyle);
              form.setValue('storyboard.aspectRatio', config.storyboard.aspectRatio as any);
              form.setValue('storyboard.shotDensity', config.storyboard.shotDensity as any);
            }

            console.log('工作流状态已恢复:', {
              id: latestWorkflow.id,
              status: latestWorkflow.status,
              currentStep: latestWorkflow.currentStep,
            });
          }
        }
      } catch (error) {
        console.error('Failed to restore workflow state:', error);
      }
    };

    // 页面加载时尝试恢复状态
    restoreWorkflowState();

    // 清理函数
    return () => {
      isMounted = false;
    };
  }, []);

  // 更新配置中的小说信息
  useEffect(() => {
    // 如果是从工作流列表继续执行，不需要加载小说信息
    if (executionIdFromUrl) {
      return;
    }

    // 这里保留原有的小说数据加载逻辑，但实际上这个页面不应该依赖 novelId
    // 因为它是独立的工作流执行页面
  }, [executionIdFromUrl]);

  // 启动工作流
  const handleStart = useCallback(
    async (isRetry = false) => {
      const values = form.getValues();

      // 构建配置
      const config: WorkflowConfig = {
        ...values,
        mode: importMode ? 'incremental' : 'full',
        existingData: importMode
          ? {
              novelId: selectedNovelId,
              storyboardId: selectedStoryboardId,
              skipSteps: selectedNovelId ? ['generate_outline', 'generate_chapters'] : [],
            }
          : undefined,
      };

      try {
        // ✅ 修复：不在提前设置 status 为 running，等待 start API 成功后再设置
        if (!isRetry) {
          setResult(null);
        }

        // 步骤 1: 创建工作流
        const createResponse = await fetch('/api/workflows', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(config),
        });

        const createData = await createResponse.json();
        if (!createData.success) {
          throw new Error(createData.error || '创建工作流失败');
        }

        const newExecutionId = createData.data.executionId;
        setExecutionId(newExecutionId);

        // 步骤 2: 启动工作流
        const startResponse = await fetch(`/api/workflows/${newExecutionId}/start`, {
          method: 'POST',
        });

        const startData = await startResponse.json();
        if (!startData.success) {
          throw new Error(startData.error || '启动工作流失败');
        }

        // ✅ 修复：只在 start 成功后才设置 status 为 running
        setWorkflowStatus('running');

        showNotification({
          type: 'success',
          title: '工作流已启动',
          message: '正在后台执行，请等待...',
        });
      } catch (error) {
        setWorkflowStatus('failed');
        showNotification({
          type: 'error',
          title: '工作流启动失败',
          message: error instanceof Error ? error.message : '未知错误',
        });
      }
    },
    [form, showNotification, importMode, selectedNovelId, selectedStoryboardId]
  );

  // 暂停工作流
  const handlePause = useCallback(async () => {
    if (!executionId) {
      showNotification({
        type: 'error',
        title: '暂停失败',
        message: '未找到工作流执行 ID',
      });
      return;
    }

    try {
      const response = await fetch(`/api/workflows/${executionId}/pause`, {
        method: 'POST',
      });

      const data = await response.json();
      if (!data.success) {
        throw new Error(data.error || '暂停失败');
      }

      setWorkflowStatus('paused');
      showNotification({
        type: 'info',
        title: '工作流已暂停',
        message: '可以随时恢复工作流',
      });
    } catch (error) {
      showNotification({
        type: 'error',
        title: '暂停失败',
        message: error instanceof Error ? error.message : '未知错误',
      });
    }
  }, [executionId, showNotification]);

  // 恢复工作流
  const handleResume = useCallback(async () => {
    if (!executionId) {
      showNotification({
        type: 'error',
        title: '恢复失败',
        message: '未找到工作流执行 ID',
      });
      return;
    }

    try {
      setWorkflowStatus('running');
      const response = await fetch(`/api/workflows/${executionId}/resume`, {
        method: 'POST',
      });

      const data = await response.json();
      if (!data.success) {
        throw new Error(data.error || '恢复失败');
      }

      showNotification({
        type: 'success',
        title: '工作流已恢复',
        message: '正在继续执行...',
      });
    } catch (error) {
      setWorkflowStatus('failed');
      showNotification({
        type: 'error',
        title: '恢复失败',
        message: error instanceof Error ? error.message : '未知错误',
      });
    }
  }, [executionId, showNotification]);

  // 重试工作流（从失败点继续）
  const handleRetry = useCallback(async () => {
    if (!executionId) {
      showNotification({
        type: 'error',
        title: '重试失败',
        message: '未找到工作流执行 ID，无法重试',
      });
      return;
    }

    // ✅ 修复：直接调用 resume API，而不是重新创建 workflow
    // 这样可以在原有基础上从失败点继续执行
    try {
      setWorkflowStatus('running');
      const response = await fetch(`/api/workflows/${executionId}/resume`, {
        method: 'POST',
      });

      const data = await response.json();
      if (!data.success) {
        throw new Error(data.error || '重试失败');
      }

      showNotification({
        type: 'success',
        title: '工作流已重试',
        message: '正在从失败点继续执行...',
      });
    } catch (error) {
      setWorkflowStatus('failed');
      showNotification({
        type: 'error',
        title: '重试失败',
        message: error instanceof Error ? error.message : '未知错误',
      });
    }
  }, [executionId, showNotification]);

  // 取消工作流
  const handleCancel = useCallback(async () => {
    if (!executionId) {
      showNotification({
        type: 'error',
        title: '取消失败',
        message: '未找到工作流执行 ID',
      });
      return;
    }

    try {
      const response = await fetch(`/api/workflows/${executionId}/cancel`, {
        method: 'POST',
      });

      const data = await response.json();
      if (!data.success) {
        throw new Error(data.error || '取消失败');
      }

      setWorkflowStatus('idle');
      setExecutionId('');
      setProgress({
        currentStep: '',
        currentStepIndex: 0,
        totalSteps: WORKFLOW_STEPS.length,
        stepProgress: 0,
        overallProgress: 0,
        message: '工作流已取消',
      });
      showNotification({
        type: 'info',
        title: '工作流已取消',
        message: '可以重新开始工作流',
      });
    } catch (error) {
      showNotification({
        type: 'error',
        title: '取消失败',
        message: error instanceof Error ? error.message : '未知错误',
      });
    }
  }, [showNotification]);

  // 获取步骤内容预览
  const getStepContent = (stepKey: string) => {
    if (!result) return null;

    switch (stepKey) {
      case 'novel':
        return result.novel;
      case 'chapters':
        return result.novel?.chapters;
      case 'analyze_scenes':
        return result.storyboard?.scenes;
      case 'storyboard':
        return result.storyboard?.shots;
      case 'audio':
        return result.video?.audioTracks;
      case 'video':
        return result.video;
      default:
        return null;
    }
  };

  const editorStepTypeMap: Record<string, string | null> = {
    validate_config: null,
    novel: 'generate_outline',
    chapters: 'generate_chapters',
    analyze_scenes: 'analyze_scenes',
    audio: 'generate_audio',
    storyboard: 'generate_shots',
    video: 'compose_video',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              icon={<ArrowLeft />}
              variant="outline"
              onClick={() => router.push('/dashboard/workflows')}
            >
              返回列表
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-text-primary">AI自动化工作流</h1>
              <p className="text-text-secondary mt-1">
                {result?.novel?.outline?.title
                  ? `从小说《${result.novel.outline.title}》生成视频`
                  : '配置并执行自动化工作流'}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              icon={<Settings />}
              onClick={() => setConfigOpen(true)}
              disabled={workflowStatus === 'running'}
            >
              配置
            </Button>
            {workflowStatus === 'idle' || workflowStatus === 'completed' ? (
              <Button variant="primary" icon={<Play />} onClick={() => handleStart(false)}>
                开始执行
              </Button>
            ) : workflowStatus === 'failed' ? (
              <>
                <Button icon={<RefreshCw />} onClick={() => handleRetry()}>
                  重试
                </Button>
                <Button variant="outline" icon={<Square />} onClick={handleCancel}>
                  放弃
                </Button>
              </>
            ) : workflowStatus === 'running' ? (
              <>
                <Button icon={<Pause />} onClick={handlePause}>
                  暂停
                </Button>
                <Button icon={<Square />} variant="default" onClick={handleCancel}>
                  取消
                </Button>
              </>
            ) : (
              <Button variant="primary" icon={<Play />} onClick={handleResume}>
                恢复
              </Button>
            )}
          </div>
        </div>

        {/* 工作流模式选择 */}
        <div className="flex items-center gap-4 p-4 bg-bg-secondary rounded-lg">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-text-secondary" />
            <span className="text-sm font-medium text-text-primary">工作流模式</span>
          </div>
          <div className="flex gap-2">
            <Button
              variant={!importMode ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setImportMode(false)}
            >
              全新生成
            </Button>
            <Button
              variant={importMode ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setImportMode(true)}
            >
              导入已有数据
            </Button>
          </div>
          {importMode && (
            <span className="text-xs text-text-secondary ml-auto">从已有小说或分镜继续生成</span>
          )}
        </div>

        {/* 数据导入表单 */}
        {importMode && (
          <div className="p-4 bg-bg-secondary rounded-lg space-y-4">
            <h3 className="font-semibold text-text-primary">选择已有数据</h3>

            {/* 选择已有小说 */}
            <Field>
              <FieldLabel>已有小说（可选）</FieldLabel>
              <Select value={selectedNovelId} onValueChange={setSelectedNovelId}>
                <SelectTrigger>
                  <SelectValue placeholder="选择小说以继续生成分镜" />
                </SelectTrigger>
                <SelectContent>
                  {importData?.novels.map((novel) => (
                    <SelectItem key={novel.id} value={novel.id}>
                      <div className="flex flex-col gap-1">
                        <span className="font-medium">{novel.title}</span>
                        <span className="text-xs text-text-secondary">
                          {novel.genre} ·{novel.hasOutline && ' ✓ 大纲'}
                          {novel.chapterCount > 0 && ` · ✓ ${novel.chapterCount}章`}
                          {novel.hasCharacters && ` · ✓ ${novel.characters?.length || 0}个人物`}
                          {novel.hasStoryboard && ' · ✓ 已有分镜'}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldDescription>
                {selectedNovelId ? (
                  <>
                    {importData?.novels.find((n) => n.id === selectedNovelId)?.hasOutline &&
                      '✓ 跳过生成大纲'}
                    {importData?.novels.find((n) => n.id === selectedNovelId)?.hasCharacters &&
                      ' · ✓ 跳过生成人物'}
                    {(importData?.novels.find((n) => n.id === selectedNovelId)?.chapterCount ?? 0) >
                      0 && ' · ✓ 跳过生成章节'}
                  </>
                ) : (
                  '选择已有小说后，将跳过已有的步骤'
                )}
              </FieldDescription>
            </Field>

            {/* 或选择已有分镜 */}
            <Field>
              <FieldLabel>已有分镜（可选）</FieldLabel>
              <Select
                value={selectedStoryboardId}
                onValueChange={(value) => {
                  setSelectedStoryboardId(value);
                  // 如果选择了分镜，也设置对应的 novelId
                  const storyboard = importData?.storyboards.find((sb) => sb.id === value);
                  if (storyboard && !selectedNovelId) {
                    setSelectedNovelId(storyboard.novelId);
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择分镜以继续生成图像/视频" />
                </SelectTrigger>
                <SelectContent>
                  {importData?.storyboards.map((sb) => {
                    const shotCount = Array.isArray(sb.shots) ? sb.shots.length : 0;
                    const hasImages =
                      Array.isArray(sb.shots) && sb.shots.every((shot: any) => shot.imageUrl);

                    return (
                      <SelectItem key={sb.id} value={sb.id}>
                        <div className="flex flex-col gap-1">
                          <span className="font-medium">{sb.novelTitle}</span>
                          <span className="text-xs text-text-secondary">
                            {sb.visualStyle} · {sb.aspectRatio} ·
                            {shotCount > 0 && ` ✓ ${shotCount}个镜头`}
                            {hasImages && ' · ✓ 所有图片已生成'}
                            {shotCount > 0 && !hasImages && ' · ⚠️ 部分图片缺失'}
                          </span>
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              <FieldDescription>
                {selectedStoryboardId ? (
                  <>
                    {(() => {
                      const sb = importData?.storyboards.find((s) => s.id === selectedStoryboardId);
                      if (!sb) return '选择已有分镜后，可以继续生成图像或视频';

                      const shotCount = Array.isArray(sb.shots) ? sb.shots.length : 0;
                      const hasImages =
                        Array.isArray(sb.shots) && sb.shots.every((shot: any) => shot.imageUrl);

                      return (
                        <>
                          ✓ 跳过分析场景 · ✓ 跳过生成镜头
                          {hasImages && ' · ✓ 跳过生成图像（直接进入合成音频）'}
                          {!hasImages && shotCount > 0 && ' · ⚠️ 需要生成缺失的图片'}
                        </>
                      );
                    })()}
                  </>
                ) : (
                  '选择已有分镜后，可以继续生成图像或视频'
                )}
              </FieldDescription>
            </Field>
          </div>
        )}
      </div>

      {/* 进度概览 */}
      <div className="space-y-6">
        <LangGraphProgress
          steps={WORKFLOW_STEPS.map((step, index) => {
            // 计算每个步骤的状态
            let status: 'pending' | 'running' | 'completed' | 'failed' = 'pending';

            if (workflowStatus === 'failed' && index === progress.currentStepIndex) {
              status = 'failed';
            } else if (index < progress.currentStepIndex) {
              status = 'completed';
            } else if (index === progress.currentStepIndex && workflowStatus === 'running') {
              status = 'running';
            } else if (index === progress.currentStepIndex && workflowStatus === 'paused') {
              status = 'running';
            }

            return {
              ...step,
              status,
              description: getStepContent(step.key) ? '已生成内容' : undefined
            };
          })}
          overallProgress={progress.overallProgress}
          currentStepProgress={progress.stepProgress}
          currentStepKey={progress.currentStep}
          message={progress.message}
          showDetails={true}
          isPaused={workflowStatus === 'paused'}
          onResume={handleResume}
          renderStepDetails={(step) => {
            const stepContent = getStepContent(step.key);
            if (!stepContent) return null;
            const editorStepType = editorStepTypeMap[step.key];

            return (
              <div className="mt-4 p-4 bg-bg-tertiary border-t border-glass-border rounded-md">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-text-secondary">内容预览</span>
                  <div className="flex items-center gap-2">
                    {editorStepType && (workflowStatus === 'paused' || workflowStatus === 'completed') && (
                      <StepResultEditor
                        executionId={executionId}
                        stepType={editorStepType}
                        stepLabel={step.label}
                        canEdit={workflowStatus === 'paused'}
                        onSaved={() => {
                          if (executionId) {
                            fetch(`/api/workflows/${executionId}`)
                              .then((res) => res.json())
                              .then((data) => {
                                if (data.success) {
                                  setProgress(data.data.progress);
                                  setResult(data.data.result);
                                }
                              });
                          }
                        }}
                      />
                    )}
                  </div>
                </div>

                {/* 根据步骤类型显示不同内容 */}
                {step.key === 'novel' && (
                  <div className="space-y-2">
                    <div className="text-sm">
                      <span className="text-text-secondary">简介：</span>
                      <span className="text-text-primary">
                        {(stepContent as any).outline?.summary?.substring(0, 200)}...
                      </span>
                    </div>
                    <div className="text-xs text-text-secondary">
                      人物数量：{(stepContent as any).characters?.length || 0}
                    </div>
                  </div>
                )}

                {step.key === 'chapters' && Array.isArray(stepContent) && (
                  <div className="space-y-1">
                    {stepContent.slice(0, 3).map((chapter: any, i: number) => (
                      <div key={i} className="text-xs text-text-primary">
                        第{chapter.chapterNumber}章: {chapter.title} ({chapter.wordCount}字)
                      </div>
                    ))}
                    {stepContent.length > 3 && (
                      <div className="text-xs text-text-secondary">
                        ...共 {stepContent.length} 章
                      </div>
                    )}
                  </div>
                )}

                {step.key === 'storyboard' && Array.isArray(stepContent) && (
                  <div className="grid grid-cols-4 gap-2">
                    {stepContent.slice(0, 8).map((shot: any, i: number) => (
                      <div
                        key={i}
                        className="aspect-video bg-bg-secondary rounded overflow-hidden"
                      >
                        {shot.imageUrl ? (
                          <img
                            src={shot.imageUrl}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <span className="text-xs text-text-secondary">镜头{i + 1}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {step.key === 'audio' && Array.isArray(stepContent) && (
                  <div className="text-xs text-text-primary">
                    已生成音轨：{stepContent.length} 条
                  </div>
                )}

                {step.key === 'video' && (
                  <div className="text-xs text-text-primary">
                    输出：{(stepContent as any).fullVideoUrl || (stepContent as any).url || '处理中'}
                  </div>
                )}
              </div>
            );
          }}
        />
      </div>

      {/* 结果展示 */}
      {result && (
        <Card title="执行结果">
          {/* 数据已保存提示 */}
          <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg mb-4">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="text-green-600" />
              <span className="font-medium text-text-primary">数据已保存到数据库</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {result.novelId && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => router.push(`/dashboard/novels/${result.novelId}`)}
                >
                  查看小说
                </Button>
              )}
              {result.storyboardId && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => router.push(`/dashboard/storyboards/${result.storyboardId}`)}
                >
                  查看分镜
                </Button>
              )}
            </div>
          </div>

          <Tabs
            activeKey={activeTab}
            onActiveKeyChange={(key) => setActiveTab(key)}
            items={[
              {
                key: 'novel',
                label: '小说内容',
                children: result.novel ? (
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-semibold text-text-primary mb-2">大纲</h3>
                      <div className="bg-bg-secondary p-4 rounded-lg">
                        <div className="text-text-secondary mb-2">简介</div>
                        <div className="text-text-primary text-sm">
                          {result.novel.outline.summary}
                        </div>
                        {result.novel.outline.theme && (
                          <>
                            <div className="text-text-secondary mb-2 mt-4">主题</div>
                            <div className="text-text-primary text-sm">
                              {result.novel.outline.theme}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                    <div>
                      <h3 className="font-semibold text-text-primary mb-2">
                        章节 ({result.novel.chapters.length})
                      </h3>
                      <div className="space-y-2">
                        {result.novel.chapters.map((chapter: any, index: number) => (
                          <div key={index} className="p-3 bg-bg-secondary rounded-lg">
                            <div className="font-medium text-text-primary">
                              第{chapter.chapterNumber}章: {chapter.title}
                            </div>
                            <div className="text-text-secondary text-sm mt-1">
                              {chapter.wordCount} 字
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h3 className="font-semibold text-text-primary mb-2">
                        人物 ({result.novel.characters.length})
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {result.novel.characters.map((character: any, index: number) => (
                          <div key={index} className="p-4 bg-bg-secondary rounded-lg">
                            <div className="font-semibold text-text-primary text-lg">
                              {character.name}
                            </div>
                            <div className="text-text-secondary text-sm mb-2">{character.role}</div>
                            {character.appearance && (
                              <div className="text-text-primary text-sm mb-1">
                                <span className="text-text-secondary">外貌: </span>
                                {character.appearance.substring(0, 100)}
                                {character.appearance.length > 100 ? '...' : ''}
                              </div>
                            )}
                            {character.personality && (
                              <div className="text-text-primary text-sm">
                                <span className="text-text-secondary">性格: </span>
                                {character.personality.substring(0, 100)}
                                {character.personality.length > 100 ? '...' : ''}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-text-secondary">暂无小说内容</div>
                ),
              },
              {
                key: 'storyboard',
                label: '分镜内容',
                children: result.storyboard ? (
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-semibold text-text-primary mb-2">
                        场景 ({result.storyboard?.scenes?.length || 0})
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {result.storyboard?.scenes?.map((scene: any, index: number) => (
                          <div key={index} className="p-4 bg-bg-secondary rounded-lg">
                            <div className="font-medium text-text-primary mb-1">
                              {scene.chapterNumber ? `第${scene.chapterNumber}章 - ` : ''}
                              {scene.location}
                            </div>
                            <div className="text-text-secondary text-sm mb-2">
                              {scene.timeOfDay} · {scene.mood}
                            </div>
                            {scene.description && (
                              <div className="text-text-primary text-xs line-clamp-2">
                                {scene.description.substring(0, 150)}
                                {scene.description.length > 150 ? '...' : ''}
                              </div>
                            )}
                            {scene.characters && scene.characters.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-2">
                                {scene.characters.map((char: string, i: number) => (
                                  <span
                                    key={i}
                                    className="text-xs bg-bg-tertiary text-text-secondary px-2 py-1 rounded"
                                  >
                                    {char}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h3 className="font-semibold text-text-primary mb-2">
                        镜头 ({result.storyboard?.shots?.length || 0})
                      </h3>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                        {result.storyboard?.shots?.map((shot: any, index: number) => (
                          <div key={index} className="p-3 bg-bg-secondary rounded-lg">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-text-primary text-sm font-medium">
                                {shot.shotType}
                              </span>
                              <span className="text-text-secondary text-xs">{shot.duration}秒</span>
                            </div>
                            <div className="text-text-secondary text-xs mb-1">
                              {shot.movement} · {shot.angle || '平视'}
                            </div>
                            {shot.description && (
                              <div className="text-text-primary text-xs line-clamp-2 mb-2">
                                {shot.description}
                              </div>
                            )}
                            {shot.imageUrl && shot.imageUrl !== 'generated' && (
                              <div className="mt-2">
                                <div className="aspect-video bg-bg-tertiary rounded overflow-hidden">
                                  <img
                                    src={shot.imageUrl}
                                    alt={`镜头 ${index + 1}`}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-text-secondary">暂无分镜内容</div>
                ),
              },
              {
                key: 'video',
                label: '视频',
                children: result.video ? (
                  <div className="space-y-4">
                    <div className="p-4 bg-bg-secondary rounded-lg">
                      <div className="text-text-secondary">输出路径</div>
                      <div className="text-text-primary mt-1 font-mono text-sm">
                        {result.video.outputPath}
                      </div>
                    </div>
                    <div className="p-4 bg-bg-secondary rounded-lg">
                      <div className="text-text-secondary">时长</div>
                      <div className="text-text-primary mt-1">{result.video.duration}秒</div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-text-secondary">暂无视频内容</div>
                ),
              },
            ]}
          />
        </Card>
      )}

      {/* 配置对话框 */}
      <Dialog open={configOpen} onOpenChange={setConfigOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>工作流配置</DialogTitle>
          </DialogHeader>

          <form
            id="workflow-config-form"
            onSubmit={(e) => {
              e.preventDefault();
              setConfigOpen(false);
            }}
            className="space-y-6"
          >
            {/* 小说配置 */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-text-primary">小说配置</h3>

              <Controller
                control={form.control}
                name="novel.genre"
                render={({ field }) => (
                  <Field>
                    <FieldLabel>小说类型</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {genreOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />

              <Controller
                control={form.control}
                name="novel.chapterCount"
                render={({ field }) => (
                  <Field>
                    <FieldLabel>章节数量</FieldLabel>
                    <Input
                      type="number"
                      value={field.value}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                      min={1}
                      max={100}
                    />
                    <FieldDescription>建议 10-50 章为宜</FieldDescription>
                  </Field>
                )}
              />
            </div>

            {/* 分镜配置 */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-text-primary">分镜配置</h3>

              <Controller
                control={form.control}
                name="storyboard.visualStyle"
                render={({ field }) => (
                  <Field>
                    <FieldLabel>视觉风格</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {visualStyleOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />

              <Controller
                control={form.control}
                name="storyboard.shotDensity"
                render={({ field }) => (
                  <Field>
                    <FieldLabel>镜头密度</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {shotDensityOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
            </div>

            {/* 视频配置 */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-text-primary">视频配置</h3>

              <Controller
                control={form.control}
                name="video.resolution"
                render={({ field }) => (
                  <Field>
                    <FieldLabel>分辨率</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {resolutionOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
            </div>

            {/* 语音配置 */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-text-primary">语音配置</h3>

              <Controller
                control={form.control}
                name="tts.voice"
                render={({ field }) => (
                  <Field>
                    <FieldLabel>语音类型</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {voiceOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
            </div>
          </form>

          <DialogFooter>
            <Button variant="outline" onClick={() => setConfigOpen(false)}>
              取消
            </Button>
            <Button onClick={() => setConfigOpen(false)}>确定</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
