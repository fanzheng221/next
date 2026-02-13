'use client';

import Link from 'next/link';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import {
  Sparkles,
  Wand2,
  Film,
  Play,
  ChevronRight,
  Zap,
  Globe,
  Layers,
  Cpu,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui';

// Animation variants
const fadeInUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0 },
};

const fadeIn = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
};

export default function HomePage() {
  const { scrollYProgress } = useScroll();
  const backgroundY = useTransform(scrollYProgress, [0, 1], ['0%', '50%']);

  return (
    <div className="min-h-screen relative overflow-hidden bg-bg-primary">
      {/* Animated Background - 多层效果 */}
      <div className="absolute inset-0 animated-bg">
        {/* 网格层 */}
        <div className="absolute inset-0 grid-bg opacity-30" />

        {/* 光晕层 */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 2 }}
          className="absolute top-1/4 left-1/4 w-96 h-96 bg-cta/20 rounded-full blur-[128px]"
          style={{ y: backgroundY }}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 2, delay: 0.5 }}
          className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/20 rounded-full blur-[128px]"
        />

        {/* 移动光效 */}
        <div className="absolute inset-0 overflow-hidden">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
            className="absolute top-1/2 left-1/2 w-96 h-96 bg-gradient-to-r from-cta/10 via-accent/10 to-transparent rounded-full blur-[100px] origin-top-left"
          />
        </div>
      </div>

      {/* Content */}
      <div className="relative z-10">
        {/* Hero Section */}
        <section className="min-h-screen flex items-center justify-center px-6 py-20">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
            className="max-w-6xl mx-auto text-center"
          >
            <motion.div
              variants={fadeIn}
              className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-8"
            >
              {/* Logo/Brand */}
              <motion.div
                whileHover={{ scale: 1.05 }}
                className="inline-flex items-center gap-3 px-6 py-3 rounded-full glass border border-cta/20 hover:border-cta/40 transition-all duration-300 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-cta animate-pulse" />
                <span className="text-sm font-medium text-text-primary tracking-wide">
                  STORYFORGE AI
                </span>
                <div className="ml-2 px-2 py-0.5 rounded-full bg-cta/20 text-xs text-cta font-semibold">
                  BETA
                </div>
              </motion.div>

              {/* Badge */}
              <motion.div
                whileHover={{ scale: 1.05 }}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-bg-tertiary border border-glass-border"
              >
                <Zap className="w-4 h-4 text-accent" />
                <span className="text-sm text-text-secondary">AI 驱动的一站式视频创作平台</span>
              </motion.div>
            </motion.div>

            {/* Main Heading */}
            <motion.h1
              variants={fadeInUp}
              className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight"
            >
              <span className="gradient-text">从创意到成品</span>
              <br />
              <motion.span
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.6 }}
                className="text-text-primary"
              >
                一站式 AI 视频生成平台
              </motion.span>
            </motion.h1>

            {/* Subheading */}
            <motion.p
              variants={fadeInUp}
              className="text-lg md:text-xl text-text-secondary max-w-2xl mx-auto mb-12 leading-relaxed"
            >
              集成智谱AI小说生成、Gemini分镜分析、TTS语音合成和视频渲染
              <br />
              <span className="text-cta">让您的创意故事瞬间变成精彩视频</span>
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              variants={fadeInUp}
              className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-20"
            >
              <Link href="/dashboard" className="group w-full sm:w-auto">
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.98 }}>
                  <Button
                    size="lg"
                    className="relative px-8 py-4 bg-cta hover:bg-cta/90 text-white font-semibold rounded-xl overflow-hidden w-full sm:w-auto shadow-lg shadow-cta/25"
                  >
                    <span className="relative z-10 flex items-center gap-2">
                      <Play className="w-5 h-5" />
                      开始创作
                      <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </Button>
                </motion.div>
              </Link>
              <Link href="/dashboard/novels" className="w-full sm:w-auto">
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.98 }}>
                  <Button
                    variant="outline"
                    size="lg"
                    className="px-8 py-4 glass text-text-primary font-semibold rounded-xl border border-glass-border hover:bg-bg-card-hover hover:border-cta/50 transition-all duration-300 w-full"
                  >
                    查看示例
                  </Button>
                </motion.div>
              </Link>
            </motion.div>

            {/* Feature Preview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {[
                {
                  icon: <Wand2 className="w-10 h-10" />,
                  title: 'AI 小说生成',
                  description: '智谱AI GLM-4 驱动，一键生成原创小说内容',
                  color: 'cta',
                },
                {
                  icon: <Layers className="w-10 h-10" />,
                  title: '智能分镜',
                  description: 'Gemini Flash 自动分析场景，规划镜头',
                  color: 'accent',
                },
                {
                  icon: <Film className="w-10 h-10" />,
                  title: '视频合成',
                  description: 'Edge TTS语音 + Gemini图像 + FFmpeg渲染',
                  color: 'accent-blue',
                },
              ].map((feature, index) => (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.5 + index * 0.1 }}
                  whileHover={{ y: -8 }}
                  className="group"
                >
                  <div className="glass-card neon-border h-full cursor-pointer">
                    {/* Icon with glow effect */}
                    <motion.div
                      className="mb-5 flex items-center justify-center w-16 h-16 rounded-2xl bg-cta/10 p-4 transition-all duration-300"
                      whileHover={{ scale: 1.1 }}
                    >
                      <div className="text-cta drop-shadow-[0_0_15px_rgba(225,29,72,0.8)]">
                        {feature.icon}
                      </div>
                    </motion.div>

                    <h3 className="text-xl font-semibold mb-3 text-text-primary group-hover:text-cta transition-colors duration-300">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-text-secondary leading-relaxed mb-4">
                      {feature.description}
                    </p>

                    {/* Tech stats */}
                    <div className="flex items-center gap-4 text-xs text-text-tertiary">
                      <div className="flex items-center gap-1.5">
                        <Cpu className="w-3.5 h-3.5" />
                        <span>AI驱动</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5" />
                        <span>云端渲染</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </section>

        {/* Workflow Section */}
        <section className="py-32 px-6">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="max-w-6xl mx-auto"
          >
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-20"
            >
              <h2 className="text-4xl md:text-5xl font-bold mb-4 gradient-text">创作流程</h2>
              <p className="text-lg text-text-secondary">四个步骤，从创意到成品</p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                {
                  step: '01',
                  icon: <Sparkles className="w-6 h-6 text-cta" />,
                  title: '输入创意',
                  desc: '描述您的故事想法',
                },
                {
                  step: '02',
                  icon: <Wand2 className="w-6 h-6 text-accent" />,
                  title: '生成小说',
                  desc: 'AI 自动生成完整小说',
                },
                {
                  step: '03',
                  icon: <Layers className="w-6 h-6 text-accent-blue" />,
                  title: '制作分镜',
                  desc: '智能规划视觉镜头',
                },
                {
                  step: '04',
                  icon: <Play className="w-6 h-6 text-success" />,
                  title: '导出视频',
                  desc: '一键生成成品视频',
                },
              ].map((item, index) => (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="relative"
                >
                  {index < 3 && (
                    <motion.div
                      initial={{ scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.8, delay: index * 0.2 }}
                      className="hidden lg:block absolute top-12 left-full w-8 h-0.5 bg-gradient-to-r from-cta/50 to-cta/20 origin-left"
                    />
                  )}

                  <motion.div
                    whileHover={{ scale: 1.02, borderColor: 'rgba(225, 29, 72, 0.3)' }}
                    transition={{ duration: 0.2 }}
                    className="glass-card h-full"
                  >
                    <div className="text-4xl font-bold text-text-tertiary mb-4 opacity-30">
                      {item.step}
                    </div>

                    <motion.div
                      whileHover={{ rotate: 5 }}
                      className="mb-4 p-3 rounded-xl bg-bg-tertiary inline-block"
                    >
                      {item.icon}
                    </motion.div>

                    <h3 className="text-xl font-semibold text-text-primary mb-2">{item.title}</h3>
                    <p className="text-sm text-text-secondary">{item.desc}</p>
                  </motion.div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </section>

        <section className="py-32 px-6" aria-label="call-to-action">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="max-w-4xl mx-auto"
          >
            <div className="glass-card neon-border relative overflow-hidden group">
              <motion.div
                animate={{
                  background: [
                    'linear-gradient(135deg, rgba(225,29,72,0.1) 0%, rgba(139,92,246,0.1) 100%)',
                    'linear-gradient(135deg, rgba(139,92,246,0.1) 0%, rgba(225,29,72,0.1) 100%)',
                  ],
                }}
                transition={{ duration: 5, repeat: Infinity, repeatType: 'reverse' }}
                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
              />

              <div className="absolute inset-0 bg-gradient-to-r from-cta/5 via-accent/5 to-transparent opacity-0 group-hover:opacity-30 transition-opacity duration-500 blur-xl" />

              <div className="relative z-10 text-center py-12 px-6">
                <motion.h2
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  className="text-3xl md:text-4xl font-bold text-text-primary mb-6"
                >
                  准备好开始了吗？
                </motion.h2>
                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.1 }}
                  className="text-lg text-text-secondary mb-8"
                >
                  立即注册，体验 AI 视频创作的魔力
                </motion.p>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.2 }}
                >
                  <Link href="/dashboard" className="group">
                    <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.98 }}>
                      <Button
                        size="lg"
                        className="relative px-10 py-4 bg-gradient-to-r from-cta to-accent text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
                      >
                        <span className="relative z-10 flex items-center gap-2">
                          <Play className="w-5 h-5" />
                          免费开始创作
                          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </span>
                      </Button>
                    </motion.div>
                  </Link>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Footer */}
        <footer className="py-12 px-6 border-t border-glass-border">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4"
          >
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-cta animate-pulse" />
              <span className="text-sm text-text-secondary font-medium">StoryForge AI</span>
            </div>
            <p className="text-sm text-text-tertiary">© 2026 StoryForge AI. All rights reserved.</p>
          </motion.div>
        </footer>
      </div>
    </div>
  );
}
