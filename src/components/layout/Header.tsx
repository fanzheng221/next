'use client';

import { Bell, HelpCircle, Home, LogOut, User } from 'lucide-react';
import { Button } from '@/components/ui';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth, useAuthRequired } from '@/hooks/use-auth-required';
import { signOut } from 'next-auth/react';
import { toast } from 'sonner';
import { AuthModal } from '@/components/auth/AuthModal';

export function Header() {
  const { user, isAuthenticated } = useAuth();
  const { openAuthModal, isAuthModalOpen, closeAuthModal, pathname } = useAuthRequired();

  const handleLogout = async () => {
    try {
      await signOut({ redirect: true, callbackUrl: '/' });
      toast.success('已退出登录');
    } catch (error) {
      toast.error('退出登录失败');
    }
  };

  return (
    <>
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="h-16 glass border-0 border-b border-glass-border shrink-0 flex items-center justify-between px-6"
      >
        <nav className="flex items-center gap-2 text-sm">
          <Link
            href="/"
            className="flex items-center gap-1.5 text-text-secondary hover:text-text-primary transition-colors group"
          >
            <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}>
              <Home className="w-4 h-4 group-hover:scale-110 transition-transform" />
            </motion.div>
            <span>返回主页</span>
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <AnimatePresence mode="wait">
            {isAuthenticated ? (
              <motion.div
                key="authenticated"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex items-center gap-2"
              >
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-bg-tertiary border border-glass-border"
                >
                  <User className="w-4 h-4 text-text-secondary" />
                  <span className="text-sm text-text-primary">{user?.name || user?.email}</span>
                </motion.div>
                <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleLogout}
                    aria-label="退出登录"
                    className="hover:bg-bg-tertiary"
                  >
                    <LogOut className="w-4 h-4" />
                  </Button>
                </motion.div>
              </motion.div>
            ) : (
              <motion.div
                key="unauthenticated"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Button
                    variant="default"
                    size="sm"
                    onClick={openAuthModal}
                    className="bg-cta hover:bg-cta/90"
                  >
                    登录
                  </Button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}>
            <Button variant="ghost" size="sm" aria-label="帮助" className="hover:bg-bg-tertiary">
              <HelpCircle className="w-4 h-4" />
            </Button>
          </motion.div>

          <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}>
            <Button
              variant="ghost"
              size="sm"
              aria-label="通知"
              className="hover:bg-bg-tertiary relative"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-cta rounded-full" />
            </Button>
          </motion.div>
        </div>
      </motion.header>

      <AuthModal isOpen={isAuthModalOpen} onClose={closeAuthModal} redirectUrl={pathname} />
    </>
  );
}
