# 🎬 StoryForge AI

> 一站式AI视频生成平台 - 从创意到成品视频的自动化解决方案

[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748)](https://www.prisma.io/)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)

---

## 项目简介

StoryForge AI 是一个创新的一站式AI视频生成平台，能够将用户的创意想法转化为完整的视频作品。只需输入一个创意想法，平台即可自动完成小说创作、分镜设计、语音合成和视频制作。

### 核心功能

- ✨ **AI小说生成**: 基于智谱AI GLM-4的智能创作
- 🎬 **智能分镜**: Gemini Nano Banana驱动的场景分析
- 🖼️ **AI图像生成**: Gemini原生图像生成
- 🎙️ **语音合成**: Edge TTS高质量中文语音
- 🎥 **视频渲染**: FFmpeg专业级视频合成
- 🔄 **工作流引擎**: 端到端自动化、断点续传、状态持久化

---

## 快速开始

### 环境要求

- Node.js 20+
- PostgreSQL 15+
- Redis 7+ (可选，用于队列)

### 安装

```bash
# 克隆项目
git clone https://github.com/your-username/storyforge-ai.git
cd storyforge-ai

# 安装依赖
pnpm install

# 配置环境变量
cp .env.example .env.local

# 初始化数据库
pnpm db:setup

# 启动开发服务器
pnpm dev
```

访问 http://localhost:3000

---

## 核心文档

| 文档                                | 说明                              |
| ----------------------------------- | --------------------------------- |
| [整体规划](./task-plan.md)          | 项目开发路线图和进度跟踪          |
| [架构设计](./ARCHITECTURE.md)       | 技术架构、数据模型、模块设计      |
| [技术栈](./TECH_STACK.md)           | 前后端技术栈和AI服务详解          |
| [代码组织](./CODE_ORGANIZATION.md)  | 目录结构、命名规范、分层原则      |
| [UI设计系统](./UI_DESIGN_SYSTEM.md) | UI/UX设计规范、组件标准、视觉指南 |
| [开发日志](./progress.md)           | 会话变更记录和问题修复            |
| [知识库](./findings.md)             | 研究发现、技术决策、资源链接      |
| [重构计划](./REFACTOR_PLAN.md)      | 项目架构重构计划                  |
| [认证配置](./docs/AUTH_SETUP.md)    | OAuth、邮箱验证、密码重置配置指南 |
| [认证测试](./docs/AUTH_TESTING.md)  | 认证系统功能测试清单              |

> 归档文档（已完成项目）：参见 [archive/](./archive/) 目录

---

## 技术栈

### 前端

- **框架**: Next.js 16 (App Router)
- **UI**: Shadcn/ui (Radix UI) + Tailwind CSS v4
- **图标**: Lucide React
- **状态**: Zustand + React Query
- **动画**: Framer Motion

### 后端

- **API**: Next.js API Routes
- **数据库**: PostgreSQL + Prisma ORM
- **认证**: NextAuth.js v5
  - Google/GitHub OAuth 登录
  - 邮箱+密码登录
  - 邮箱验证功能（Resend 邮件服务）
  - 密码重置功能
  - Session 有效期 30 天（2592000 秒）
  - 账号关联（支持相同邮箱多种登录方式）
- **队列**: Bull + Redis (可选)

### AI服务

- **小说生成**: 智谱AI GLM-4
- **分镜分析**: Gemini Flash系列
- **图像生成**: Gemini Nano Banana系列
- **语音合成**: Edge TTS
- **视频生成**: Gemini Veo 3.1
- **视频渲染**: FFmpeg
- **AI编排**: LangChain (链式调用、模板管理、记忆管理)
- **多代理架构**: LangGraph (状态图、检查点恢复、条件路由、并行执行)

---

## 项目结构

```
storyforge-ai/
├── docs/                   # 完整文档
├── src/
│   ├── app/               # Next.js App Router
│   │   ├── api/          # API路由
│   │   └── dashboard/    # 控制台页面
│   ├── components/        # React组件
│   │   ├── auth/         # 认证组件
│   │   ├── layout/       # 布局组件
│   │   └── ui/           # UI组件库
│   ├── lib/               # 核心库
│   │   ├── ai/           # AI服务集成
│   │   ├── services/     # 业务服务
│   │   ├── db/           # 数据库
│   │   └── ffmpeg/       # FFmpeg封装
│   ├── modules/           # 业务模块
│   │   ├── novel-generator/
│   │   ├── storyboard-generator/
│   │   ├── video-composer/
│   │   └── workflow/
│   ├── stores/            # Zustand状态管理
│   └── types/             # TypeScript类型
├── prisma/                # 数据库Schema
└── [核心文档]             # README/task-plan/ARCHITECTURE等
```

---

## 认证系统

### 认证方式

平台支持多种认证方式，满足不同用户需求：

1. **OAuth 登录**
   - Google 账号一键登录
   - GitHub 账号一键登录
   - OAuth 用户自动验证邮箱

2. **邮箱+密码登录**
   - 传统邮箱密码注册/登录
   - 注册后需验证邮箱才能使用功能
   - 密码使用 bcrypt 加密存储

3. **账号关联**
   - 支持同一邮箱使用多种登录方式
   - OAuth 和邮箱密码可关联到同一账户

### 邮箱验证

- 使用 Resend 服务发送验证邮件
- 24 小时令牌有效期
- 支持重新发送验证邮件
- API 端点: `POST /api/auth/send-verification`, `POST /api/auth/verify-email`

### 密码重置

- 安全的密码重置流程
- 通过邮件发送重置链接
- 1 小时令牌有效期
- API 端点: `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`

### Session 管理

- JWT 策略存储会话
- Session 有效期 30 天（2592000 秒）
- 支持多设备同时登录
- 安全登出机制

### 环境变量

认证系统需要配置以下环境变量：

```bash
# NextAuth.js
NEXTAUTH_SECRET=your-secret-key
NEXTAUTH_URL=http://localhost:3000

# OAuth Providers
AUTH_GOOGLE_ID=google-client-id
AUTH_GOOGLE_SECRET=google-client-secret
AUTH_GITHUB_ID=github-client-id
AUTH_GITHUB_SECRET=github-client-secret

# Email Service (Resend)
RESEND_API_KEY=resend-api-key
RESEND_FROM_EMAIL=noreply@yourdomain.com
```

详细配置指南: [AUTH_SETUP.md](./docs/AUTH_SETUP.md)

### 测试指南

认证系统功能测试清单: [AUTH_TESTING.md](./docs/AUTH_TESTING.md)

---

## 开发进度

- [x] 项目规划完成
- [x] 基础架构搭建
- [x] AI服务集成
- [x] 核心模块实现
- [x] UI实现
- [x] 用户认证系统
- [x] 工作流引擎
- [ ] 性能优化
- [ ] 部署上线

---

## 开发指南

### 添加新功能

1. 阅读 [ARCHITECTURE.md](./ARCHITECTURE.md) 了解系统架构
2. 参考 [CODE_ORGANIZATION.md](./CODE_ORGANIZATION.md) 遵循代码规范
3. 更新 [task-plan.md](./task-plan.md) 记录任务进度
4. 在 [progress.md](./progress.md) 中记录开发日志

### 代码规范

- 组件文件使用 PascalCase (如 `NovelCard.tsx`)
- Hook 文件使用 `use-` 前缀 (如 `useNovels.ts`)
- API 路由遵循 RESTful 规范
- 所有 AI 调用通过 `AIService` 统一接口

---

## 贡献指南

欢迎贡献！请先阅读开发指南和代码规范。

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'feat: 添加某功能'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

---

## 许可证

MIT License - 详见 [LICENSE](LICENSE)

---

## 联系方式

- 项目主页: [GitHub](https://github.com/your-username/storyforge-ai)
- 问题反馈: [Issues](https://github.com/your-username/storyforge-ai/issues)

---

**Made with ❤️ by StoryForge AI Team**
