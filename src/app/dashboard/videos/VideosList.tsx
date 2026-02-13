'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Button, Card, Empty, Progress, Tag } from '@/components/ui';
import { PlayCircle, Eye, Download, Film } from 'lucide-react';
import VideosSkeleton from './loading';

const statusColors: Record<
  string,
  'default' | 'primary' | 'success' | 'warning' | 'error' | 'info' | 'purple' | 'secondary'
> = {
  PENDING: 'default',
  ANALYZING: 'primary',
  STORYBOARD: 'info',
  AUDIO_GEN: 'purple',
  IMAGE_GEN: 'secondary',
  VIDEO_GEN: 'warning',
  RENDERING: 'error',
  COMPLETED: 'success',
  FAILED: 'error',
} as const;

const statusLabels: Record<string, string> = {
  PENDING: '待处理',
  ANALYZING: '分析中',
  STORYBOARD: '分镜制作',
  AUDIO_GEN: '音频生成',
  IMAGE_GEN: '图像生成',
  VIDEO_GEN: '视频合成',
  RENDERING: '渲染中',
  COMPLETED: '已完成',
  FAILED: '失败',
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

interface Video {
  id: string;
  title: string;
  description?: string;
  status: string;
  thumbnailUrl?: string;
  resolution: string;
  aspectRatio: string;
  fps: number;
  duration?: number;
  progress: number;
  videoUrl?: string;
}

export default function VideosList() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchVideos() {
      try {
        const res = await fetch('/api/videos');
        if (!res.ok) throw new Error('加载失败');
        const data = await res.json();
        setVideos(data.data?.videos || []);
      } catch (error) {
        console.error('Failed to fetch videos:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchVideos();
  }, []);

  if (loading) {
    return <VideosSkeleton />;
  }

  if (videos.length === 0) {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <Card>
          <Empty description="还没有任何视频项目" image="simple">
            <Link href="/dashboard/storyboards">
              <Button size="lg" className="bg-cta hover:bg-cta/90">
                <PlayCircle className="w-5 h-5 mr-2 flex-shrink-0" />
                <span>先创建分镜</span>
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
      {videos.map((video, index) => (
        <motion.div
          key={video.id}
          variants={cardVariants}
          transition={{ duration: 0.3, delay: index * 0.05 }}
        >
          <motion.div whileHover={{ y: -6, transition: { duration: 0.15 } }} className="h-full">
            <Card hoverable className="overflow-hidden">
              {video.thumbnailUrl ? (
                <div className="relative aspect-video bg-bg-tertiary">
                  <img
                    alt={video.title}
                    src={video.thumbnailUrl}
                    className="w-full h-full object-cover"
                  />
                  <motion.div
                    initial={{ opacity: 0 }}
                    whileHover={{ opacity: 1 }}
                    className="absolute inset-0 bg-black/50 flex items-center justify-center"
                  >
                    <PlayCircle className="w-16 h-16 text-white" />
                  </motion.div>
                </div>
              ) : (
                <div className="aspect-video bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
                  <Film className="w-16 h-16 text-white/80" />
                </div>
              )}

              <div className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="text-lg font-bold flex-1 line-clamp-1 pr-2">{video.title}</h3>
                  <Tag color={statusColors[video.status]} size="sm">
                    {statusLabels[video.status]}
                  </Tag>
                </div>

                {video.description && (
                  <p className="text-text-secondary text-sm mb-3 line-clamp-2">
                    {video.description}
                  </p>
                )}

                <div className="space-y-1 text-xs text-text-secondary mb-3">
                  <div className="flex justify-between">
                    <span>分辨率:</span>
                    <span className="font-medium">{video.resolution}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>画幅:</span>
                    <span className="font-medium">{video.aspectRatio}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>帧率:</span>
                    <span className="font-medium">{video.fps} fps</span>
                  </div>
                  {video.duration && (
                    <div className="flex justify-between">
                      <span>时长:</span>
                      <span className="font-medium">
                        {Math.floor(video.duration / 60)}:
                        {String(Math.floor(video.duration % 60)).padStart(2, '0')}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span>制作进度</span>
                    <span className="font-semibold">{Math.round(video.progress)}%</span>
                  </div>
                  <Progress
                    percent={video.progress}
                    status={
                      video.status === 'COMPLETED'
                        ? 'success'
                        : video.status === 'FAILED'
                          ? 'exception'
                          : video.status === 'RENDERING'
                            ? 'active'
                            : 'normal'
                    }
                    size="sm"
                  />
                </div>

                <div className="flex gap-2 mt-4">
                  <Link href={`/dashboard/videos/${video.id}`} className="flex-1">
                    <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                      <Button variant="secondary" size="sm" block>
                        <Eye className="w-4 h-4 mr-1 flex-shrink-0" />
                        查看
                      </Button>
                    </motion.div>
                  </Link>
                  {video.status === 'COMPLETED' && video.videoUrl && (
                    <a href={video.videoUrl} download className="flex-1">
                      <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                        <Button size="sm" block>
                          <Download className="w-4 h-4 mr-1 flex-shrink-0" />
                          下载
                        </Button>
                      </motion.div>
                    </a>
                  )}
                </div>
              </div>
            </Card>
          </motion.div>
        </motion.div>
      ))}
    </motion.div>
  );
}
