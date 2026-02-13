/**
 * AuthGuard 组件
 *
 * 用于保护需要登录的页面或组件
 * 当用户未登录时，立即显示登录弹窗
 * 记录用户已关闭弹窗的状态，避免重复打扰
 */

'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import { AuthModal } from '@/components/auth/AuthModal';

interface AuthGuardProps {
  children: React.ReactNode;
  /**
   * 是否在组件挂载时立即检查登录状态
   * @default true
   */
  checkOnMount?: boolean;
  /**
   * 登录成功后的跳转地址
   * @default 当前路径
   */
  redirectUrl?: string;
}

// 全局状态：记录用户是否已关闭过登录弹窗
let hasClosedAuthModal = false;

export function AuthGuard({ children, checkOnMount = true, redirectUrl }: AuthGuardProps) {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [hasChecked, setHasChecked] = useState(false);

  const showModal = useCallback(() => {
    // 如果用户已经关闭过弹窗，不再自动显示
    if (hasClosedAuthModal) {
      return;
    }
    setIsModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    hasClosedAuthModal = true;
  }, []);

  useEffect(() => {
    if (!checkOnMount || hasChecked) {
      return;
    }

    // 等待 session 加载完成
    if (status === 'loading') {
      return;
    }

    setHasChecked(true);

    // 如果未登录，立即显示登录弹窗（不延迟）
    if (!session?.user) {
      showModal();
    }
  }, [status, session, checkOnMount, hasChecked, showModal]);

  // 如果已登录，直接渲染子组件
  if (session?.user) {
    return <>{children}</>;
  }

  // 未登录时，仍然渲染子组件（受限功能），但显示登录弹窗
  return (
    <>
      {children}
      <AuthModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        redirectUrl={redirectUrl || pathname}
      />
    </>
  );
}
