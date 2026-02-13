import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@prisma/client', '@prisma/adapter-pg'],

  // 图片优化配置
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },

  // 编译优化
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },

  experimental: {
    optimizePackageImports: ['lucide-react'],
  },

  // React 严格模式
  reactStrictMode: true,

  // 性能优化
  poweredByHeader: false,

  // 静态页面生成
  generateEtags: true,

  // HTTP 头部优化
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
