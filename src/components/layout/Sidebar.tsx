'use client';

import { useState } from 'react';
import { Button } from '@/components/ui';
import {
  LayoutDashboard,
  BookOpen,
  Clapperboard,
  Video,
  Workflow,
  Users,
  ChevronLeft,
  ChevronRight,
  User,
} from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useProjectStore } from '@/stores/projectStore';
import { cn } from '@/lib/utils';
import Link from 'next/link';

const menuItems = [
  {
    key: '/dashboard',
    icon: LayoutDashboard,
    label: '仪表盘',
  },
  {
    key: '/dashboard/novels',
    icon: BookOpen,
    label: '小说创作',
  },
  {
    key: '/dashboard/characters',
    icon: Users,
    label: '角色管理',
  },
  {
    key: '/dashboard/storyboards',
    icon: Clapperboard,
    label: '分镜设计',
  },
  {
    key: '/dashboard/videos',
    icon: Video,
    label: '视频合成',
  },
  {
    key: '/dashboard/workflows',
    icon: Workflow,
    label: '工作流',
  },
];

export function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const { sidebarCollapsed, setSidebarCollapsed } = useProjectStore();

  const isMenuActive = (key: string) => {
    if (key === '/dashboard') {
      return pathname === key;
    }
    return pathname === key || pathname?.startsWith(key + '/');
  };

  return (
    <motion.aside
      initial={{ x: -20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.4, delay: 0.1 }}
      className={cn(
        'left-0 top-0 bottom-0 z-40 glass border-0 border-r border-glass-border transition-all duration-300 shrink-0',
        sidebarCollapsed ? 'w-20' : 'w-60'
      )}
    >
      <div className="flex flex-col h-full">
        <div className="flex items-center justify-between h-16 px-4 border-b border-glass-border">
          <Link
            href="/"
            className={cn(
              'flex items-center gap-2 transition-opacity hover:opacity-80 cursor-pointer',
              sidebarCollapsed && 'mx-auto'
            )}
          >
            <AnimatePresence mode="wait">
              {!sidebarCollapsed ? (
                <motion.h1
                  key="full-logo"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-xl font-bold gradient-text"
                >
                  StoryForge AI
                </motion.h1>
              ) : (
                <motion.div
                  key="collapsed-logo"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="w-8 h-8 rounded-lg bg-cta flex items-center justify-center text-white font-bold"
                >
                  S
                </motion.div>
              )}
            </AnimatePresence>
          </Link>

          <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="ml-auto hover:bg-bg-tertiary"
              aria-label={sidebarCollapsed ? '展开侧边栏' : '收起侧边栏'}
            >
              {sidebarCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </Button>
          </motion.div>
        </div>

        <nav className="flex-1 py-4 px-3 overflow-y-auto">
          <ul className="space-y-1">
            {menuItems.map((item, index) => {
              const Icon = item.icon;
              const isActive = isMenuActive(item.key);

              return (
                <motion.li
                  key={item.key}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: 0.1 + index * 0.05 }}
                >
                  <motion.button
                    onClick={() => router.push(item.key)}
                    whileHover={{ scale: 1.02, x: 2 }}
                    whileTap={{ scale: 0.98 }}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200',
                      'text-sm font-medium',
                      isActive
                        ? 'bg-cta/20 text-cta'
                        : 'text-text-secondary hover:text-text-primary hover:bg-bg-tertiary',
                      sidebarCollapsed && 'justify-center'
                    )}
                  >
                    <motion.div
                      whileHover={{ rotate: isActive ? 0 : 5 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Icon className="w-5 h-5" />
                    </motion.div>
                    <AnimatePresence>
                      {!sidebarCollapsed && (
                        <motion.span
                          initial={{ opacity: 0, width: 0 }}
                          animate={{ opacity: 1, width: 'auto' }}
                          exit={{ opacity: 0, width: 0 }}
                          className="whitespace-nowrap overflow-hidden"
                        >
                          {item.label}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.button>
                </motion.li>
              );
            })}
          </ul>
        </nav>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="p-4 border-t border-glass-border"
        >
          <motion.div
            whileHover={{ scale: 1.02, backgroundColor: 'rgba(26, 26, 36, 1)' }}
            className={cn(
              'flex items-center gap-3 rounded-lg p-2',
              'bg-bg-tertiary/50 transition-colors cursor-pointer',
              sidebarCollapsed && 'justify-center'
            )}
          >
            <motion.div
              whileHover={{ scale: 1.1 }}
              className="w-9 h-9 rounded-full bg-cta flex items-center justify-center text-white"
            >
              <User className="w-5 h-5" />
            </motion.div>
            <AnimatePresence>
              {!sidebarCollapsed && (
                <motion.div
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: 'auto' }}
                  exit={{ opacity: 0, width: 0 }}
                  className="flex-1 min-w-0 overflow-hidden"
                >
                  <p className="text-sm font-medium text-text-primary truncate">创作者</p>
                  <p className="text-xs text-text-tertiary">Free Plan</p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      </div>
    </motion.aside>
  );
}
