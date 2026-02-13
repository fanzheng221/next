'use client';

/**
 * 工作流列表页面
 *
 * 显示所有工作流执行记录，支持：
 * - 查看历史工作流
 * - 从未完成的工作流继续执行
 * - 删除工作流记录
 */

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Card,
  Button,
  Tag,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui';
import {
  Play,
  RefreshCw,
  Trash2,
  Eye,
  Clock,
  CheckCircle2,
  XCircle,
  PauseCircle,
  MoreVertical,
  AlertCircle,
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useUIStore } from '@/stores';

type WorkflowStatus = 'idle' | 'running' | 'paused' | 'pending_review' | 'completed' | 'failed' | 'cancelled';

interface WorkflowExecution {
  id: string;
  status: WorkflowStatus;
  currentStep: string | null;
  completedSteps: string[];
  result: any;
  config: {
    novel?: {
      title: string;
      genre: string;
      theme: string;
      chapterCount: number;
    };
    storyboard?: {
      visualStyle: string;
      aspectRatio: string;
      shotDensity: string;
    };
  };
  currentChapterIndex?: number;
  currentSceneIndex?: number;
  currentShotIndex?: number;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

const stepNames: Record<string, string> = {
  generate_outline: '生成大纲',
  generate_characters: '生成人物',
  generate_chapters: '生成章节',
  analyze_scenes: '分析场景',
  generate_shots: '生成镜头',
  generate_images: '生成图像',
  generate_audio: '生成音频',
  compose_video: '合成视频',
  export_video: '导出视频',
};

// 获取工作流显示状态
const getWorkflowDisplayStatus = (
  workflow: WorkflowExecution
): 'running' | 'pending_review' | 'paused' | 'completed' | 'failed' => {
  // 直接使用数据库状态
  if (workflow.status === 'running') {
    return 'running';
  }

  if (workflow.status === 'pending_review') {
    return 'pending_review';
  }

  if (workflow.status === 'paused') {
    return 'paused';
  }

  if (workflow.status === 'completed') {
    return 'completed';
  }

  // 检查是否完成：根据进度判断
  const totalSteps = workflow.config.storyboard ? 7 : 3; // 有分镜7步，无分镜3步
  const completedCount = workflow.completedSteps?.length || 0;
  const isComplete = completedCount >= totalSteps;

  if (isComplete && workflow.status !== 'failed') {
    return 'completed';
  }

  return 'failed';
};

const statusConfig = {
  running: {
    label: '运行中',
    color: 'primary' as const,
    icon: <Play className="w-4 h-4" />,
    bgClass: 'bg-accent/20',
  },
  pending_review: {
    label: '等待审核',
    color: 'warning' as const,
    icon: <PauseCircle className="w-4 h-4" />,
    bgClass: 'bg-warning/20',
  },
  paused: {
    label: '已暂停',
    color: 'default' as const,
    icon: <PauseCircle className="w-4 h-4" />,
    bgClass: 'bg-bg-tertiary',
  },
  completed: {
    label: '已完成',
    color: 'success' as const,
    icon: <CheckCircle2 className="w-4 h-4" />,
    bgClass: 'bg-success/20',
  },
  failed: {
    label: '未完成',
    color: 'warning' as const,
    icon: <AlertCircle className="w-4 h-4" />,
    bgClass: 'bg-warning/20',
  },
};

export default function WorkflowsListPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { showNotification, showModal } = useUIStore();

  const [selectedWorkflow, setSelectedWorkflow] = useState<WorkflowExecution | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);

  // 获取工作流列表
  const { data: workflows, isLoading } = useQuery({
    queryKey: ['workflows'],
    queryFn: async (): Promise<WorkflowExecution[]> => {
      const response = await fetch('/api/workflows');
      if (!response.ok) throw new Error('Failed to fetch workflows');
      const result = await response.json();
      return result.data || [];
    },
  });

  // 恢复/继续工作流
  const resumeMutation = useMutation({
    mutationFn: async (workflowId: string) => {
      const response = await fetch(`/api/workflows/${workflowId}/resume`, {
        method: 'POST',
      });
      if (!response.ok) throw new Error('Failed to resume workflow');
      return { workflowId, data: await response.json() };
    },
    onSuccess: ({ workflowId }) => {
      showNotification({
        type: 'success',
        title: '工作流已启动',
        message: '正在继续执行...',
      });
      queryClient.invalidateQueries({ queryKey: ['workflows'] });
      setDetailDialogOpen(false);
      // 跳转到工作流执行页面并携带工作流ID
      router.push(`/dashboard/workflow?executionId=${workflowId}`);
    },
    onError: (error) => {
      showNotification({
        type: 'error',
        title: '启动失败',
        message: error.message,
      });
    },
  });

  // 删除工作流记录
  const deleteMutation = useMutation({
    mutationFn: async (workflowId: string) => {
      const response = await fetch(`/api/workflows/${workflowId}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete workflow');
      return await response.json();
    },
    onSuccess: () => {
      showNotification({
        type: 'success',
        title: '已删除',
        message: '工作流记录已删除',
      });
      queryClient.invalidateQueries({ queryKey: ['workflows'] });
    },
    onError: (error) => {
      showNotification({
        type: 'error',
        title: '删除失败',
        message: error.message,
      });
    },
  });

  const handleContinue = (workflow: WorkflowExecution) => {
    resumeMutation.mutate(workflow.id);
  };

  const handleDelete = (workflow: WorkflowExecution) => {
    showModal({
      title: '确认删除',
      content: `确定要删除工作流 "${workflow.config.novel?.title || '未命名'}" 吗？此操作无法撤销。`,
      onConfirm: () => {
        deleteMutation.mutate(workflow.id);
        setDetailDialogOpen(false);
      },
    });
  };

  const handleViewDetail = (workflow: WorkflowExecution) => {
    setSelectedWorkflow(workflow);
    setDetailDialogOpen(true);
  };

  const getProgressPercentage = (workflow: WorkflowExecution): number => {
    const totalSteps = workflow.config.storyboard ? 7 : 3;
    const completedCount = workflow.completedSteps?.length || 0;
    return Math.min(Math.floor((completedCount / totalSteps) * 100), 100);
  };

  const canContinue = (workflow: WorkflowExecution): boolean => {
    const displayStatus = getWorkflowDisplayStatus(workflow);
    return displayStatus !== 'completed' && displayStatus !== 'running';
  };

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-cta border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-text-secondary">加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">工作流历史</h1>
          <p className="text-text-secondary mt-1">查看和管理所有工作流执行记录</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            icon={<RefreshCw />}
            onClick={() => queryClient.invalidateQueries({ queryKey: ['workflows'] })}
          >
            刷新
          </Button>
          <Button
            variant="primary"
            icon={<Play />}
            onClick={() => router.push('/dashboard/workflow')}
          >
            新建工作流
          </Button>
        </div>
      </div>

      {/* 工作流列表 */}
      {!workflows || workflows.length === 0 ? (
        <Card className="text-center py-12">
          <Clock className="w-16 h-16 mx-auto mb-4 text-text-tertiary" />
          <p className="text-text-secondary mb-4">暂无工作流记录</p>
          <Button icon={<Play />} onClick={() => router.push('/dashboard/workflow')}>
            创建第一个工作流
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {workflows.map((workflow) => {
            const displayStatus = getWorkflowDisplayStatus(workflow);
            const statusInfo = statusConfig[displayStatus];
            const progress = getProgressPercentage(workflow);
            const canContinueWorkflow = canContinue(workflow);

            return (
              <Card key={workflow.id} className="p-4">
                <div className="flex items-start gap-4">
                  {/* 状态图标 */}
                  <div className={`p-3 rounded-lg ${statusInfo.bgClass}`}>{statusInfo.icon}</div>

                  {/* 内容区域 */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold text-text-primary text-lg">
                            {workflow.config.novel?.title || '未命名工作流'}
                          </h3>
                          <Tag color={statusInfo.color} size="sm">
                            {statusInfo.label}
                          </Tag>
                        </div>
                        <p className="text-text-secondary text-sm mt-1">
                          {workflow.config.novel?.genre} · {workflow.config.novel?.chapterCount}章
                          {workflow.config.storyboard &&
                            ` · ${workflow.config.storyboard.visualStyle}`}
                        </p>
                      </div>
                    </div>

                    {/* 进度条 */}
                    <div className="mb-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-text-secondary text-sm">整体进度</span>
                        <span className="text-text-primary font-semibold">{progress}%</span>
                      </div>
                      <div className="w-full bg-bg-tertiary rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all ${
                            progress === 100 ? 'bg-success' : 'bg-cta'
                          }`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    {/* 已完成步骤 */}
                    {workflow.completedSteps && workflow.completedSteps.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {workflow.completedSteps.slice(0, 8).map((step) => (
                          <Tag key={step} color="success" size="sm">
                            {stepNames[step] || step}
                          </Tag>
                        ))}
                        {workflow.completedSteps.length > 8 && (
                          <Tag color="default" size="sm">
                            +{workflow.completedSteps.length - 8} 更多
                          </Tag>
                        )}
                      </div>
                    )}

                    {/* 错误信息 */}
                    {workflow.error && (
                      <div className="mt-3 p-3 bg-error/10 border border-error/30 rounded-lg">
                        <div className="flex items-start gap-2">
                          <XCircle className="w-4 h-4 text-error mt-0.5 shrink-0" />
                          <span className="text-sm text-error">{workflow.error}</span>
                        </div>
                      </div>
                    )}

                    {/* 时间信息 */}
                    <div className="mt-3 text-xs text-text-secondary">
                      创建于 {new Date(workflow.createdAt).toLocaleString('zh-CN')}
                    </div>
                  </div>

                  {/* 操作按钮 */}
                  <div className="flex flex-col gap-2">
                    {/* 查看工作流（跳转到运行页面） */}
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<Eye />}
                      onClick={() => router.push(`/dashboard/workflow?executionId=${workflow.id}`)}
                    >
                      查看
                    </Button>
                    {canContinueWorkflow && (
                      <Button
                        size="sm"
                        variant="primary"
                        icon={<Play />}
                        loading={resumeMutation.isPending}
                        onClick={() => handleContinue(workflow)}
                      >
                        继续
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="default"
                      icon={<Trash2 />}
                      onClick={() => handleDelete(workflow)}
                    >
                      删除
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* 详情对话框 */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>工作流详情</DialogTitle>
          </DialogHeader>

          {selectedWorkflow && (
            <div className="space-y-6">
              {/* 状态和基本信息 */}
              <div className="flex items-center justify-between p-4 bg-bg-secondary rounded-lg">
                <div className="flex items-center gap-4">
                  {(() => {
                    const displayStatus = getWorkflowDisplayStatus(selectedWorkflow);
                    const statusInfo = statusConfig[displayStatus];
                    return (
                      <>
                        <div className={`p-2 rounded-lg ${statusInfo.bgClass}`}>
                          {statusInfo.icon}
                        </div>
                        <div>
                          <div className="font-semibold text-text-primary">{statusInfo.label}</div>
                          <div className="text-sm text-text-secondary">
                            {selectedWorkflow.currentStep
                              ? stepNames[selectedWorkflow.currentStep] ||
                                selectedWorkflow.currentStep
                              : '无'}
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>
                <div className="text-right text-sm text-text-secondary">
                  <div>创建时间</div>
                  <div className="text-text-primary">
                    {new Date(selectedWorkflow.createdAt).toLocaleString('zh-CN')}
                  </div>
                </div>
              </div>

              {/* 进度 */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-text-secondary">整体进度</span>
                  <span className="text-text-primary font-semibold">
                    {getProgressPercentage(selectedWorkflow)}%
                  </span>
                </div>
                <div className="w-full bg-bg-tertiary rounded-full h-3">
                  <div
                    className={`h-3 rounded-full transition-all ${
                      getProgressPercentage(selectedWorkflow) === 100 ? 'bg-success' : 'bg-cta'
                    }`}
                    style={{ width: `${getProgressPercentage(selectedWorkflow)}%` }}
                  />
                </div>
              </div>

              {/* 配置信息 */}
              <div>
                <h4 className="font-semibold text-text-primary mb-3">配置</h4>
                <div className="bg-bg-secondary p-4 rounded-lg space-y-3">
                  {selectedWorkflow.config.novel && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="text-text-secondary text-xs">标题</div>
                        <div className="text-text-primary font-medium">
                          {selectedWorkflow.config.novel.title}
                        </div>
                      </div>
                      <div>
                        <div className="text-text-secondary text-xs">类型</div>
                        <div className="text-text-primary">
                          {selectedWorkflow.config.novel.genre}
                        </div>
                      </div>
                      <div>
                        <div className="text-text-secondary text-xs">主题</div>
                        <div className="text-text-primary">
                          {selectedWorkflow.config.novel.theme}
                        </div>
                      </div>
                      <div>
                        <div className="text-text-secondary text-xs">章节数</div>
                        <div className="text-text-primary">
                          {selectedWorkflow.config.novel.chapterCount}章
                        </div>
                      </div>
                    </div>
                  )}
                  {selectedWorkflow.config.storyboard && (
                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-glass-border">
                      <div>
                        <div className="text-text-secondary text-xs">视觉风格</div>
                        <div className="text-text-primary">
                          {selectedWorkflow.config.storyboard.visualStyle}
                        </div>
                      </div>
                      <div>
                        <div className="text-text-secondary text-xs">画面比例</div>
                        <div className="text-text-primary">
                          {selectedWorkflow.config.storyboard.aspectRatio}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 已完成的步骤 */}
              {selectedWorkflow.completedSteps && selectedWorkflow.completedSteps.length > 0 && (
                <div>
                  <h4 className="font-semibold text-text-primary mb-3">
                    已完成的步骤 ({selectedWorkflow.completedSteps.length})
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedWorkflow.completedSteps.map((step) => (
                      <Tag key={step} color="success">
                        {stepNames[step] || step}
                      </Tag>
                    ))}
                  </div>
                </div>
              )}

              {/* 结果数据预览 */}
              {selectedWorkflow.result && Object.keys(selectedWorkflow.result).length > 0 && (
                <div>
                  <h4 className="font-semibold text-text-primary mb-3">结果数据</h4>
                  <div className="bg-bg-secondary p-4 rounded-lg">
                    <pre className="text-xs text-text-secondary overflow-auto max-h-40">
                      {JSON.stringify(selectedWorkflow.result, null, 2)}
                    </pre>
                  </div>
                </div>
              )}

              {/* 错误信息 */}
              {selectedWorkflow.error && (
                <div>
                  <h4 className="font-semibold text-text-primary mb-3">错误信息</h4>
                  <div className="p-4 bg-error/10 border border-error/30 rounded-lg">
                    <div className="flex items-start gap-2">
                      <XCircle className="w-5 h-5 text-error shrink-0 mt-0.5" />
                      <span className="text-error">{selectedWorkflow.error}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* 操作按钮 */}
              <div className="flex gap-3 pt-4 border-t border-glass-border">
                {canContinue(selectedWorkflow) && (
                  <Button
                    variant="primary"
                    icon={<Play />}
                    loading={resumeMutation.isPending}
                    onClick={() => handleContinue(selectedWorkflow)}
                  >
                    继续执行
                  </Button>
                )}
                <Button
                  variant="outline"
                  icon={<Trash2 />}
                  onClick={() => handleDelete(selectedWorkflow)}
                >
                  删除记录
                </Button>
                <Button variant="outline" onClick={() => router.push('/dashboard/workflow')}>
                  新建工作流
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
