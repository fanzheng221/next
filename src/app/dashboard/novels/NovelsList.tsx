'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button, Card, Empty, Tag, Modal } from '@/components/ui';
import {
  Plus,
  Eye,
  Edit,
  Trash2,
  FileText,
  BookOpen,
  PenTool,
  Globe,
  Download,
} from 'lucide-react';
import { message } from '@/lib/message';
import NovelsSkeleton from './loading';

const statusColors: Record<
  string,
  'default' | 'primary' | 'success' | 'warning' | 'error' | 'info' | 'purple' | 'secondary'
> = {
  DRAFT: 'default',
  OUTLINE: 'info',
  WRITING: 'primary',
  COMPLETED: 'success',
  PUBLISHED: 'purple',
} as const;

const statusLabels: Record<string, string> = {
  DRAFT: '草稿',
  OUTLINE: '已规划',
  WRITING: '写作中',
  COMPLETED: '已完成',
  PUBLISHED: '已发布',
};

const containerVariants = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: { staggerChildren: 0.05, delayChildren: 0.1 },
  },
};

const cardVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
};

export default function NovelsList() {
  const router = useRouter();
  const [novels, setNovels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadNovels = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/novels');
      if (!res.ok) throw new Error('加载失败');
      const data = await res.json();
      setNovels(data.data?.novels || []);
    } catch (error: any) {
      message.error(error.message || '加载小说失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNovels();
  }, [loadNovels]);

  const handleDelete = (novelId: string) => {
    setDeleteTargetId(novelId);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteTargetId) return;
    try {
      setDeletingId(deleteTargetId);
      const res = await fetch(`/api/novels/${deleteTargetId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('删除失败');
      message.success('小说已删除');
      setNovels((prev) => prev.filter((n) => n.id !== deleteTargetId));
      setShowDeleteModal(false);
      setDeleteTargetId(null);
    } catch (error: any) {
      message.error(error.message || '删除失败');
    } finally {
      setDeletingId(null);
    }
  };

  const handleGenerateOutline = async (novelId: string) => {
    try {
      setActionLoading(novelId);
      const res = await fetch(`/api/novels/${novelId}/outline`, { method: 'POST' });
      if (!res.ok) throw new Error('生成大纲失败');
      message.success('大纲生成成功');
      loadNovels();
    } catch (error: any) {
      message.error(error.message || '生成大纲失败');
    } finally {
      setActionLoading(null);
    }
  };

  const handleGenerateChapters = async (novelId: string) => {
    try {
      setActionLoading(novelId);
      const res = await fetch(`/api/novels/${novelId}/chapters/generate`, { method: 'POST' });
      if (!res.ok) throw new Error('生成章节失败');
      const data = await res.json();
      message.success(`成功生成 ${data.generated} 个章节`);
      loadNovels();
    } catch (error: any) {
      message.error(error.message || '生成章节失败');
    } finally {
      setActionLoading(null);
    }
  };

  const handleContinueWriting = (novelId: string) => {
    router.push(`/dashboard/novels/${novelId}`);
  };

  const handlePublish = async (novelId: string) => {
    try {
      setActionLoading(novelId);
      const res = await fetch(`/api/novels/${novelId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'PUBLISHED' }),
      });
      if (!res.ok) throw new Error('发布失败');
      message.success('小说已发布');
      loadNovels();
    } catch (error: any) {
      message.error(error.message || '发布失败');
    } finally {
      setActionLoading(null);
    }
  };

  const handleUnpublish = async (novelId: string) => {
    try {
      setActionLoading(novelId);
      const res = await fetch(`/api/novels/${novelId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'COMPLETED' }),
      });
      if (!res.ok) throw new Error('取消发布失败');
      message.success('已取消发布');
      loadNovels();
    } catch (error: any) {
      message.error(error.message || '取消发布失败');
    } finally {
      setActionLoading(null);
    }
  };

  const handleExport = async (novelId: string) => {
    try {
      setActionLoading(novelId);
      const res = await fetch(`/api/novels/${novelId}/export`);
      if (!res.ok) throw new Error('导出失败');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `novel-${novelId}.txt`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      message.success('导出成功');
    } catch (error: any) {
      message.error(error.message || '导出失败');
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusActions = (novel: any) => {
    const actions: Array<{
      key: string;
      label: string;
      icon: React.ReactNode;
      variant:
        | 'default'
        | 'primary'
        | 'outline'
        | 'destructive'
        | 'secondary'
        | 'ghost'
        | 'link'
        | 'glass';
      onClick: () => void;
    }> = [];

    switch (novel.status) {
      case 'DRAFT':
        actions.push(
          {
            key: 'generate-outline',
            label: '生成大纲',
            icon: <FileText className="w-4 h-4" />,
            variant: 'primary',
            onClick: () => handleGenerateOutline(novel.id),
          },
          {
            key: 'delete',
            label: '删除',
            icon: <Trash2 className="w-4 h-4" />,
            variant: 'outline',
            onClick: () => handleDelete(novel.id),
          }
        );
        break;
      case 'OUTLINE':
        actions.push(
          {
            key: 'generate-chapters',
            label: '生成章节',
            icon: <BookOpen className="w-4 h-4" />,
            variant: 'primary',
            onClick: () => handleGenerateChapters(novel.id),
          },
          {
            key: 'delete',
            label: '删除',
            icon: <Trash2 className="w-4 h-4" />,
            variant: 'outline',
            onClick: () => handleDelete(novel.id),
          }
        );
        break;
      case 'WRITING':
        actions.push(
          {
            key: 'continue-writing',
            label: '继续写作',
            icon: <PenTool className="w-4 h-4" />,
            variant: 'primary',
            onClick: () => handleContinueWriting(novel.id),
          },
          {
            key: 'delete',
            label: '删除',
            icon: <Trash2 className="w-4 h-4" />,
            variant: 'outline',
            onClick: () => handleDelete(novel.id),
          }
        );
        break;
      case 'COMPLETED':
        actions.push(
          {
            key: 'publish',
            label: '发布',
            icon: <Globe className="w-4 h-4" />,
            variant: 'primary',
            onClick: () => handlePublish(novel.id),
          },
          {
            key: 'export',
            label: '导出',
            icon: <Download className="w-4 h-4" />,
            variant: 'outline',
            onClick: () => handleExport(novel.id),
          },
          {
            key: 'delete',
            label: '删除',
            icon: <Trash2 className="w-4 h-4" />,
            variant: 'outline',
            onClick: () => handleDelete(novel.id),
          }
        );
        break;
      case 'PUBLISHED':
        actions.push(
          {
            key: 'unpublish',
            label: '取消发布',
            icon: <Globe className="w-4 h-4" />,
            variant: 'outline',
            onClick: () => handleUnpublish(novel.id),
          },
          {
            key: 'delete',
            label: '删除',
            icon: <Trash2 className="w-4 h-4" />,
            variant: 'destructive',
            onClick: () => handleDelete(novel.id),
          }
        );
        break;
    }
    return actions;
  };

  if (loading) {
    return <NovelsSkeleton />;
  }

  if (novels.length === 0) {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <Card>
          <Empty image="simple" description="还没有任何小说项目">
            <Link href="/dashboard/novels/new">
              <Button size="lg" className="bg-cta hover:bg-cta/90">
                <Plus className="w-5 h-5 mr-2 flex-shrink-0" />
                <span>创建第一个小说</span>
              </Button>
            </Link>
          </Empty>
        </Card>
      </motion.div>
    );
  }

  return (
    <>
      <motion.div
        variants={containerVariants}
        initial="initial"
        animate="animate"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {novels.map((novel, index) => (
          <motion.div
            key={novel.id}
            variants={cardVariants}
            transition={{ duration: 0.3, delay: index * 0.05 }}
          >
            <motion.div whileHover={{ y: -6, transition: { duration: 0.15 } }} className="h-full">
              <Card hoverable className="flex flex-col h-full">
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="text-xl font-semibold text-text-primary line-clamp-1 pr-2">
                      {novel.title}
                    </h3>
                    <Tag color={statusColors[novel.status]} size="sm">
                      {statusLabels[novel.status]}
                    </Tag>
                  </div>

                  {novel.subtitle && (
                    <p className="text-text-secondary text-sm mb-3 line-clamp-1">
                      {novel.subtitle}
                    </p>
                  )}

                  <p className="text-text-tertiary text-sm mb-4 line-clamp-2">
                    {novel.description || '暂无描述'}
                  </p>

                  <div className="flex items-center gap-4 text-sm text-text-tertiary">
                    <span>类型: {novel.genre}</span>
                    <span>风格: {novel.style}</span>
                  </div>

                  <div className="mt-3 pt-3 border-t border-border text-sm text-text-tertiary">
                    章节: {novel._count?.chapters || 0} /{' '}
                    {novel.outline?.chapters ? (novel.outline.chapters as any[]).length : 0}
                  </div>
                </div>

                <div className="flex gap-2 mt-4 pt-4 border-t border-border">
                  <Link href={`/dashboard/novels/${novel.id}`} className="flex-1">
                    <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                      <Button variant="secondary" size="sm" block>
                        <Eye className="w-4 h-4 mr-1 flex-shrink-0" />
                        查看
                      </Button>
                    </motion.div>
                  </Link>
                  <Link href={`/dashboard/novels/${novel.id}/edit`} className="flex-1">
                    <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                      <Button size="sm" block>
                        <Edit className="w-4 h-4 mr-1 flex-shrink-0" />
                        编辑
                      </Button>
                    </motion.div>
                  </Link>
                </div>

                <div className="flex flex-wrap gap-2 mt-3">
                  {getStatusActions(novel).map((action) => (
                    <motion.div
                      key={action.key}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <Button
                        variant={action.variant}
                        size="sm"
                        loading={actionLoading === novel.id}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          action.onClick();
                        }}
                      >
                        <span className="mr-1">{action.icon}</span>
                        {action.label}
                      </Button>
                    </motion.div>
                  ))}
                </div>
              </Card>
            </motion.div>
          </motion.div>
        ))}
      </motion.div>

      <Modal
        open={showDeleteModal}
        onOpenChange={setShowDeleteModal}
        title="确认删除"
        description="删除后无法恢复，确定要删除这部小说吗？"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowDeleteModal(false)}>
              取消
            </Button>
            <Button variant="destructive" loading={!!deletingId} onClick={confirmDelete}>
              <Trash2 className="w-4 h-4 mr-1" />
              确认删除
            </Button>
          </div>
        }
      />
    </>
  );
}
