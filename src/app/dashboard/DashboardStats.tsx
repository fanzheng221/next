'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Video, BookOpen, Zap, TrendingUp, Film, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui';
import { useEffect, useState } from 'react';
import DashboardSkeleton from './DashboardSkeleton';

interface DashboardStats {
  novelCount: number;
  videoCount: number;
  projectCount: number;
}

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
};

const staggerContainer = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 },
  },
};

function StatCard({
  title,
  value,
  icon,
  gradient,
  index,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  gradient: string;
  index: number;
}) {
  return (
    <motion.div
      initial="initial"
      animate="animate"
      variants={fadeInUp}
      transition={{ duration: 0.3, delay: index * 0.08 }}
      whileHover={{ y: -6, transition: { duration: 0.15 } }}
      className="glass-card neon-border group cursor-pointer"
    >
      <div className="flex items-start justify-between mb-4">
        <motion.div
          whileHover={{ scale: 1.1 }}
          transition={{ duration: 0.15 }}
          className={`p-3 rounded-xl bg-gradient-to-br ${gradient} shadow-lg`}
        >
          {icon}
        </motion.div>
        <div className="text-right">
          <motion.p
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.2 + index * 0.08 }}
            className="text-3xl font-bold gradient-text"
          >
            {value}
          </motion.p>
        </div>
      </div>
      <p className="text-text-secondary text-sm font-medium">{title}</p>
    </motion.div>
  );
}

function QuickActionCard({
  href,
  icon,
  title,
  description,
  gradient,
  index,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  gradient: string;
  index: number;
}) {
  return (
    <motion.div
      initial="initial"
      animate="animate"
      variants={fadeInUp}
      transition={{ duration: 0.3, delay: 0.15 + index * 0.08 }}
    >
      <Link href={href}>
        <motion.div
          whileHover={{ y: -6, borderColor: 'rgba(225, 29, 72, 0.4)' }}
          transition={{ duration: 0.15 }}
          className="glass-card neon-border group cursor-pointer h-full"
        >
          <motion.div
            whileHover={{ scale: 1.08, rotate: 3 }}
            transition={{ duration: 0.15 }}
            className={`p-4 rounded-xl bg-gradient-to-br ${gradient} mb-4 w-fit`}
          >
            {icon}
          </motion.div>
          <h3 className="text-xl font-semibold text-text-primary mb-2 group-hover:text-cta transition-colors duration-200">
            {title}
          </h3>
          <p className="text-sm text-text-secondary leading-relaxed">{description}</p>
        </motion.div>
      </Link>
    </motion.div>
  );
}

export default function DashboardStats() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function fetchStats() {
      try {
        const response = await fetch('/api/dashboard/stats');
        if (!response.ok) throw new Error('Failed to fetch stats');
        const data = await response.json();
        setStats(data);
      } catch (err) {
        console.error('Failed to fetch dashboard stats:', err);
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (error || !stats) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-card max-w-md mx-auto text-center p-8"
      >
        <div className="text-error text-4xl mb-4">⚠️</div>
        <h3 className="text-xl font-semibold text-text-primary mb-2">无法加载数据</h3>
        <p className="text-sm text-text-secondary">请检查网络连接或稍后重试</p>
      </motion.div>
    );
  }

  const { novelCount, videoCount, projectCount } = stats;

  return (
    <motion.div
      initial="initial"
      animate="animate"
      variants={staggerContainer}
      className="space-y-8"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          index={0}
          title="小说项目"
          value={novelCount}
          icon={<BookOpen className="w-6 h-6 text-white" />}
          gradient="from-cta to-cta/70"
        />
        <StatCard
          index={1}
          title="视频作品"
          value={videoCount}
          icon={<Video className="w-6 h-6 text-white" />}
          gradient="from-accent to-accent/70"
        />
        <StatCard
          index={2}
          title="总项目数"
          value={projectCount}
          icon={<TrendingUp className="w-6 h-6 text-white" />}
          gradient="from-orange-500 to-orange-500/70"
        />
      </div>

      <motion.div initial="initial" animate="animate" variants={fadeInUp}>
        <h2 className="text-2xl font-semibold text-text-primary mb-6">快速开始</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <QuickActionCard
            index={0}
            href="/dashboard/novels/new"
            icon={<Sparkles className="w-6 h-6 text-white" />}
            title="创建新小说"
            description="使用 AI 生成原创小说内容，从创意到完整故事"
            gradient="from-cta to-cta/70"
          />
          <QuickActionCard
            index={1}
            href="/dashboard/novels"
            icon={<BookOpen className="w-6 h-6 text-white" />}
            title="管理小说"
            description="查看和编辑已有小说项目，继续您的创作"
            gradient="from-accent to-accent/70"
          />
          <QuickActionCard
            index={2}
            href="/dashboard/videos"
            icon={<Video className="w-6 h-6 text-white" />}
            title="视频制作"
            description="将小说转换为视频内容，一键生成成品"
            gradient="from-orange-500 to-orange-500/70"
          />
        </div>
      </motion.div>

      <motion.div initial="initial" animate="animate" variants={fadeInUp} className="glass-card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-semibold text-text-primary">最近活动</h2>
          <Link href="/dashboard/novels" className="text-sm text-cta hover:underline">
            查看全部 →
          </Link>
        </div>

        {novelCount === 0 && videoCount === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-6xl mb-4 flex justify-center text-text-tertiary"
            >
              <Film className="w-16 h-16" />
            </motion.div>
            <h3 className="text-xl font-semibold text-text-primary mb-2">开始您的第一个创作</h3>
            <p className="text-text-secondary mb-6">使用 AI 驱动的工具，将您的创意变成现实</p>
            <Link href="/dashboard/novels/new">
              <Button size="lg" className="bg-cta hover:bg-cta/90 shadow-lg shadow-cta/25">
                <Zap className="w-5 h-5 mr-2 flex-shrink-0" />
                <span>立即开始</span>
              </Button>
            </Link>
          </motion.div>
        ) : (
          <div className="space-y-4">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="flex items-center gap-4 p-4 rounded-xl bg-bg-tertiary hover:bg-bg-elevated transition-colors cursor-pointer"
              whileHover={{ x: 4 }}
            >
              <div className="w-10 h-10 rounded-full bg-cta/20 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-cta" />
              </div>
              <div className="flex-1">
                <p className="text-text-primary font-medium">欢迎来到 StoryForge AI</p>
                <p className="text-sm text-text-secondary">开始您的创作之旅</p>
              </div>
              <span className="text-xs text-text-tertiary">刚刚</span>
            </motion.div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
