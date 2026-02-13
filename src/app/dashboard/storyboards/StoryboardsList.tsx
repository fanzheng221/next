'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Button, Card, Empty, Tag, Progress } from '@/components/ui';
import { Eye, Edit, Camera, Clapperboard } from 'lucide-react';
import StoryboardsSkeleton from './loading';

const statusColors: Record<
  string,
  'default' | 'primary' | 'success' | 'warning' | 'error' | 'info' | 'purple' | 'secondary'
> = {
  PENDING: 'default',
  ANALYZING: 'primary',
  GENERATING: 'info',
  REVIEW: 'warning',
  COMPLETED: 'success',
} as const;

const statusLabels: Record<string, string> = {
  PENDING: '待处理',
  ANALYZING: '分析中',
  GENERATING: '生成中',
  REVIEW: '待审核',
  COMPLETED: '已完成',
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

interface Storyboard {
  id: string;
  status: string;
  visualStyle: string;
  aspectRatio: string;
  colorPalette?: string;
  progress: number;
  novel: {
    id: string;
    title: string;
  };
}

export default function StoryboardsList() {
  const [storyboards, setStoryboards] = useState<Storyboard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStoryboards() {
      try {
        const res = await fetch('/api/storyboards');
        if (!res.ok) throw new Error('加载失败');
        const data = await res.json();
        setStoryboards(data.data?.storyboards || []);
      } catch (error) {
        console.error('Failed to fetch storyboards:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchStoryboards();
  }, []);

  if (loading) {
    return <StoryboardsSkeleton />;
  }

  if (storyboards.length === 0) {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <Card>
          <Empty description="还没有任何分镜项目" image="simple">
            <Link href="/dashboard/novels">
              <Button size="lg" className="bg-cta hover:bg-cta/90">
                <Camera className="w-5 h-5 mr-2 flex-shrink-0" />
                <span>先创建小说</span>
              </Button>
            </Link>
          </Empty>
        </Card>
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="initial"
      animate="animate"
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
    >
      {storyboards.map((storyboard, index) => (
        <motion.div
          key={storyboard.id}
          variants={cardVariants}
          transition={{ duration: 0.3, delay: index * 0.05 }}
        >
          <motion.div whileHover={{ y: -6, transition: { duration: 0.15 } }} className="h-full">
            <Card hoverable className="h-full flex flex-col">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <Clapperboard className="w-5 h-5 text-cta flex-shrink-0" />
                  <h3 className="text-xl font-bold line-clamp-1">{storyboard.novel.title}</h3>
                </div>
                <Tag color={statusColors[storyboard.status]} size="sm">
                  {statusLabels[storyboard.status]}
                </Tag>
              </div>

              <div className="space-y-2 text-sm text-text-secondary flex-1">
                <div>
                  <span className="font-medium text-text-primary">视觉风格:</span>{' '}
                  {storyboard.visualStyle}
                </div>
                <div>
                  <span className="font-medium text-text-primary">画幅比例:</span>{' '}
                  {storyboard.aspectRatio}
                </div>
                {storyboard.colorPalette && (
                  <div>
                    <span className="font-medium text-text-primary">色调:</span>{' '}
                    {storyboard.colorPalette}
                  </div>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-glass-border">
                <div className="flex items-center justify-between text-sm mb-2">
                  <span>生成进度</span>
                  <span className="font-semibold">{Math.round(storyboard.progress)}%</span>
                </div>
                <Progress
                  percent={storyboard.progress}
                  status={
                    storyboard.status === 'COMPLETED'
                      ? 'success'
                      : storyboard.status === 'GENERATING'
                        ? 'active'
                        : 'normal'
                  }
                  size="sm"
                />
              </div>

              <div className="flex gap-2 mt-4 pt-4 border-t border-glass-border">
                <Link href={`/dashboard/storyboards/${storyboard.id}`} className="flex-1">
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                    <Button variant="secondary" size="sm" block>
                      <Eye className="w-4 h-4 mr-1 flex-shrink-0" />
                      查看
                    </Button>
                  </motion.div>
                </Link>
                <Link href={`/dashboard/storyboards/${storyboard.id}/edit`} className="flex-1">
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                    <Button size="sm" block>
                      <Edit className="w-4 h-4 mr-1 flex-shrink-0" />
                      编辑
                    </Button>
                  </motion.div>
                </Link>
              </div>
            </Card>
          </motion.div>
        </motion.div>
      ))}
    </motion.div>
  );
}
