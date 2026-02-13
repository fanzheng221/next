# Findings & Decisions - StoryForge AI

<!--
  WHAT: 任务的知识库 - 存储你发现和决定的一切
  WHY: 上下文窗口有限。这是"外部记忆" - 持久且无限
  WHEN: 任何发现后更新，特别是2次view/browser/search操作后（2-Action规则）
-->

## Requirements

<!-- 从用户请求中捕获 -->

- 一站式AI视频生成平台
- AI小说生成 (智谱AI GLM-4)
- 智能分镜 (Gemini Flash + Nano Banana系列)
- 图像生成 (Gemini Nano Banana原生图像生成)
- 语音合成 (Edge TTS)
- 视频渲染 (FFmpeg)
- Next.js 16 + TypeScript
- Ant Design + Tailwind CSS UI
- PostgreSQL + Prisma 6
- NextAuth.js v5 认证
- 工作流引擎（断点续传、状态持久化）

## Research Findings

<!-- 探索过程中的关键发现 -->

### 智谱AI GLM-4

- GLM-4-Flash: 快速推理，适合大纲生成 (0.0001元/千tokens)
- GLM-4-Air: 高性价比，适合章节生成 (0.001元/千tokens)
- GLM-4: 最强性能，适合复杂任务 (0.01元/千tokens)
- 中文优化，比GPT-4更适合中文小说创作
- API稳定，响应速度快

### Gemini 系列模型

#### Flash系列（文本生成+场景分析）

- gemini-2.0-flash-lite: 4000 RPM，超高速
- gemini-2.0-flash: 2000 RPM，高速平衡
- gemini-2.5-flash: 1000 RPM，中速高质量
- 免费额度充足，适合批量处理

#### Nano Banana系列（原生图像生成）

- gemini-2.5-flash-image: 1024px，15 RPM，快速批量
- gemini-3-pro-image-preview: 1K/2K/4K，10 RPM，专业质量
- 支持文本生成图片、图片编辑、多轮优化
- 内置 SynthID 水印

### Edge TTS

- 完全免费，无需API密钥
- 中文语音丰富（15+种声音）
- 质量高，接近真人
- 支持语速、音调、音量调节

## Technical Decisions

<!-- 带有理由的技术决策 -->

| Decision              | Rationale                           |
| --------------------- | ----------------------------------- |
| Next.js 16 App Router | 最新特性、服务端组件、性能优化      |
| Prisma 6 ORM          | 类型安全、迁移管理、开发效率        |
| Zustand + React Query | 轻量状态管理 + 服务端状态同步       |
| Bull队列              | Redis原生、任务持久化、进度追踪     |
| Ant Design            | 企业级UI、中文友好、组件丰富        |
| Tailwind CSS          | 快速开发、易于定制、响应式          |
| Edge TTS              | 完全免费、中文支持好、质量高        |
| 智谱AI                | 中文优化、成本可控、API稳定         |
| Gemini Nano Banana    | 官方原生图像生成，无需第三方服务    |
| NextAuth.js v5        | Next.js官方推荐、App Router原生支持 |

**2026-02-10: 技术栈更新**
| Decision | Rationale |
|----------|-----------|
| UI库迁移至 Shadcn/ui | 实际代码使用 Shadcn/ui (Radix UI)，基于 Tailwind CSS v4，性能和可定制性更优 |
| 添加 Gemini Veo 视频生成 | 新增 Gemini Veo 3.1 视频生成模型，支持文生视频、图片转视频等功能 |
| LangChain AI 编排架构 | 完整的 LangChain 架构已实现，包括链式调用、模板管理、记忆管理 |
| **LangGraph 多代理架构** | **Phase 12 计划：使用 @langchain/langgraph 构建状态图工作流，实现自动状态管理、检查点恢复、条件路由和并行执行** |
| 统一测试目录结构 | 将分散的测试文件统一到 test/ 目录，按类型分类存放 |
| TDD 驱动后端重构 | 采用 TDD 方法论重构后端，保证类型安全和测试覆盖率 |

---

## 2026-02-05: Phase 8.12 完成

**完成的任务:**

1. ✅ 文件大小获取功能 (`getVideoInfo` 返回实际字节数)
2. ✅ Workflow ID 关联修复 (启动时创建 Novel/Storyboard 记录)
3. ✅ 分镜预览视频生成 (TTS 音频 + 转场效果)

**不完整的任务 (已确认由用户跳过):**

- 镜头保存/删除 API - 已实现，不需要修改
- 章节内镜头视频合并 - `mergeChapterVideos()` 已实现

**代码变更:**

- `/Users/smart/Desktop/next/src/lib/ffmpeg/client.ts:387` - 添加 `size: parseInt(data.format?.size || '0', 10)`
- `/Users/smart/Desktop/next/src/modules/video-composer/index.ts:307` - 使用 `size: info.size`
- `/Users/smart/Desktop/next/src/modules/workflow/WorkflowManager.ts:28-81` - createWorkflow() 添加 Novel/Storyboard 创建逻辑
- `/Users/smart/Desktop/next/src/modules/workflow/WorkflowEngine.ts:46-51` - 构造函数接受并存储 novelId/storyboardId
- `/Users/smart/Desktop/next/src/modules/storyboard-generator/index.ts:362-595` - 完整实现 exportPreview() 方法

**实际用时:** ~15分钟（Task1+Task3 并行执行）

---

<!--
  REMINDER: 2-Action规则
  每2次view/browser/search操作后，必须更新此文件
  这可以防止视觉信息丢失
-->

_每次2次view/browser/search操作后更新此文件_
_防止视觉信息丢失_
