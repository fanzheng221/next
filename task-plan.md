# Task Plan: StoryForge AI - 一站式AI视频生成平台开发

<!--
  WHAT: 这是整个项目的路线图，作为"磁盘上的工作记忆"
  WHY: 超过50次工具调用后，原始目标可能会被遗忘。这个文件保持目标新鲜。
  WHEN: 首先创建此文件，在开始任何工作之前。每个阶段完成后更新。
-->

## Goal

构建一个从创意到成品视频的一站式AI自动化平台，集成智谱AI(小说生成)、Gemini(分镜/图像)、Edge TTS(语音合成)、FFmpeg(视频渲染)。

## Current Phase

Phase 10 (测试与质量保证 - BDD 测试覆盖) - 开始 2026-02-06

### 功能完整性审计摘要 (2026-02-05)

| 模块       | 完成度 | 状态                     |
| ---------- | ------ | ------------------------ |
| 小说生成器 | 90%    | 核心功能完整             |
| 分镜生成器 | 85%    | 镜头保存/删除UI未调用API |
| 视频合成器 | 80%    | 章节内镜头合并未实现     |
| 工作流引擎 | 95%    | novelId关联TODO          |
| 认证系统   | 70%    | 缺OAuth/密码重置         |
| AI服务     | 95%    | 统一接口完整             |
| 数据库     | 100%   | Schema完整               |
| UI/UX      | 85%    | 16个页面存在             |

## Phases

### Phase 0: 项目规划与文档准备

- [x] 文档结构整理
- [x] AI服务选型确认
- [x] 创建规划文档 (task_plan.md, findings.md, progress.md)
- [x] 技术栈决策记录
- **Status:** complete

### Phase 1: 项目初始化与基础架构

- [x] 初始化Next.js项目 (使用pnpm)
- [x] 配置TypeScript、ESLint、Prettier
- [x] 设置Tailwind CSS和PostCSS
- [x] 配置Ant Design和相关依赖
- [x] 配置Prisma和数据库Schema
- [x] 创建完整项目目录结构
- [x] 安装AI SDK (智谱AI、Gemini、Edge TTS)
- [x] 创建基础工具函数和类型定义
- **Status:** complete

### Phase 2: AI服务集成

- [x] 集成智谱AI SDK (GLM-4) - 支持GLM-4V视觉模型
- [x] 集成Gemini SDK (Flash系列、Nano Banana系列)
- [x] 集成Edge TTS服务
- [x] 配置FFmpeg
- [x] 创建统一AI服务接口 (src/lib/ai/index.ts)
- **Status:** complete

### Phase 3: 数据库与状态管理

- [x] 设计Prisma Schema
- [x] 创建数据库迁移
- [x] 实现Zustand stores
- [x] 实现React Query hooks
- **Status:** complete

### Phase 4: 核心模块实现

- [x] 小说生成器模块 (src/modules/novel-generator)
  - [x] 大纲生成功能
  - [x] 章节写作功能
  - [x] 内容润色功能
  - [x] 人物追踪功能
- [x] 分镜生成器模块 (src/modules/storyboard-generator)
  - [x] 场景分析功能
  - [x] 镜头规划功能
  - [x] 图像生成功能
  - [x] 角色一致性管理
- [x] 音视频合成器模块 (src/modules/video-composer)
  - [x] TTS语音合成
  - [x] 音频时间轴编辑
  - [x] 视频渲染引擎
  - [x] 导出功能
- [x] 工作流编排服务 (src/modules/workflow)
- **Status:** complete

### Phase 5: UI组件实现

- [x] 基础UI组件 (Button, Card, Input, Modal等)
- [x] 小说创作界面 (dashboard/novels/[id]/page.tsx)
- [x] 分镜编辑界面 (dashboard/storyboards/[id]/page.tsx)
- [x] 工作流执行界面 (dashboard/workflow/page.tsx)
- [x] 工作流列表界面 (dashboard/workflows/page.tsx)
- [x] 响应式布局 (完整Dashboard布局)
- **Status:** complete

### Phase 6: API路由实现

- [x] 小说相关API
- [x] 分镜相关API
- [x] 视频相关API
- [x] AI服务API
- [x] 工作流管理API
- [x] 工作流删除API (/api/workflows/[id])
- [ ] WebSocket实时通信
- **Status:** 95% complete

### Phase 7: 用户认证系统

- [x] NextAuth.js v5配置
- [x] 用户注册/登录API
- [x] 登录弹窗组件
- [x] Dashboard登录检查
- [x] Header用户信息显示
- [x] GlobalConfirmModal组件（修复showModal功能）
- [ ] OAuth集成 (Google/GitHub)
- [ ] API用户隔离
- **Status:** 85% complete

### Phase 7.5: 工作流核心功能完善

- [x] 图像生成API重构（移除嵌套重写）
- [x] 图像本地保存功能（Buffer → 文件）
- [x] TTS语音合成服务（Edge TTS）
- [x] 视频合成服务（FFmpeg）
- [x] 工作流音频映射修复
- [x] config.video属性获取修复
- **Status:** complete

### Phase 8.5: Workflow 架构重构

- [x] 服务层重构（统一 AIService 接口）
- [x] API 路由统一（RESTful 规范）
- [x] 引入工作流编排器（4层架构）
- [x] 清理废弃代码
- [x] 创建迁移文档
- **Status:** complete

### Phase 8.6: 通信协议优化 (SSE → 轮询)

- [x] 移除 WorkflowEventEmitter (SSE 架构遗留)
- [x] 清理 WorkflowEngine 中的事件发射代码
- [x] 确认轮询机制正常工作 (useWorkflowPolling)
- [x] 修复 ZodError.errors → ZodError.issues
- **Status:** complete

### Phase 8.7: 轮询机制优化与流程修复

- [x] 修复导入数据时 progress 状态不正确的问题
- [x] 修复轮询停止的问题（扩展 enabled 条件）
- [x] 将轮询间隔从 2s 改为 1s
- [x] 支持从工作流列表直接跳转到运行中页面
- **Status:** complete

### Phase 8.8: Workflow 流程核心修复

- [x] 修复轮询 hook 重复触发请求问题（useCallback 依赖优化）
- [x] 修复 "Ready to start" 状态不更新问题（立即保存初始进度）
- [x] 修复前端步骤状态显示（idle/running/paused 状态显示 active）
- [x] 确保 workflow 启动后状态正确流转
- **Status:** complete

### Phase 8.9: Workflow 暂停/恢复机制修复

- [x] 修复暂停接口 500 错误（实例不在内存时的数据库恢复逻辑）
- [x] 修复暂停时重复 transition 状态导致错误
- [x] 修复轮询在 paused 状态时继续执行的问题
- [x] 修复恢复功能从新开始而不是继续执行的问题
- [x] 添加 orchestrator.setState() 方法保证状态一致性
- **Status:** complete

### Phase 8.10: Workflow 核心节点实现修复

- [x] 修复 analyze_scenes 节点 - 使用 Gemini 3 Flash 分析小说内容
- [x] 修复 generate_shots 节点 - 使用 Gemini 3 Flash 生成镜头
- [x] 修复 generate_images 节点 - 根据场景和镜头生成图片
- [x] 实现 generate_audio 节点 - 将小说内容转换为音频（Edge TTS）
- [x] 实现 compose_video 节点 - 整合音频和图片渲染视频（FFmpeg）
- [x] 确保场景和镜头数据保存到数据库
- **Status:** complete

### Phase 8.11: 服务层架构重构

- [x] 创建统一 media 服务层（src/lib/media/index.ts）
- [x] 更新 aiService 添加 generateShotsForScene 方法
- [x] 修复 storyboardService 通过 aiService 调用（而非直接导入 Gemini）
- [x] 更新 WorkflowExecutor 使用统一服务层（aiService + mediaService）
- [x] 确保所有 AI 调用通过 aiService 统一接口
- [x] 确保所有媒体调用通过 mediaService 统一接口
- **Status:** complete

### Phase 8.12: 细节功能修复 (完成 2026-02-05)

- [x] ~~修复镜头保存API调用~~ - API已完整实现
- [x] ~~修复镜头删除API调用~~ - API已完整实现
- [x] 修复novelId/storyboardId关联 - Workflow启动时创建Novel/Storyboard记录
- [x] ~~实现章节内镜头视频合并~~ - mergeChapterVideos()已实现
- [x] 实现文件大小获取 - getVideoInfo返回实际size
- [x] 实现分镜预览视频生成 - TTS音频 + 转场效果
- **Status:** complete
- **完成时间:** 2026-02-05
- **实际用时:** ~15分钟（Wave 1并行）

### Phase 8.13: 认证系统完善 (新增 2026-02-05)

- [ ] 添加 Google OAuth Provider
- [ ] 添加 GitHub OAuth Provider
- [ ] 实现密码重置功能
- [ ] 配置 Session 过期时间 (maxAge)
- [ ] 实现邮箱验证流程
- **Status:** pending
- **预计时间:** 4-6小时

### Phase 9: AI Agent 架构迁移 (完成 2026-02-06)

- [x] LangChain 基础设施搭建
  - [x] 安装依赖 (@langchain/core, @langchain/langchain)
  - [x] 创建模型封装 (ZhipuLLM, GeminiLLM) - `src/lib/ai/langchain/models/`
  - [x] 创建工具封装 (NovelTools, StoryboardTools, VideoTools) - `src/lib/ai/langchain/tools/`
- [x] Agent 与记忆管理
  - [x] 实现 NovelAgent - `src/lib/ai/langchain/agents/novel-agent.ts`
  - [x] 实现 StoryboardAgent - `src/lib/ai/langchain/agents/storyboard-agent.ts`
  - [x] 实现 NovelMemory - `src/lib/ai/langchain/memory/novel-memory.ts`
  - [x] 实现 CharacterMemory - `src/lib/ai/langchain/memory/character-memory.ts`
  - [x] 实现 SummaryMemory - `src/lib/ai/langchain/memory/summary-memory.ts`
- [x] 工作流重构
  - [x] 创建 NovelGenerationChain - `src/lib/ai/langchain/chains/novel-chain.ts`
  - [x] 创建 StoryboardGenerationChain - `src/lib/ai/langchain/chains/storyboard-chain.ts`
  - [x] 创建 VideoChain - `src/lib/ai/langchain/chains/video-chain.ts`
  - [x] 创建 WorkflowChain - `src/lib/ai/langchain/chains/workflow-chain.ts`
- [x] 集成与优化
  - [x] 更新 WorkflowEngine (三种执行模式: functional, LangChain, legacy)
  - [x] 添加 WorkflowTracer - `src/lib/ai/langchain/tracers.ts`
  - [x] 性能基准测试脚本 - `scripts/benchmark/workflow-performance.ts`
  - [x] E2E 测试 (18 passed) - `tests/langchain-agent.e2e.test.ts`
- **Status:** complete
- **完成时间:** 2026-02-06
- **详细方案**: [AI_AGENT_MIGRATION_PLAN.md](./AI_AGENT_MIGRATION_PLAN.md)

### Phase 12: LangGraph 多代理架构迁移 (新增 2026-02-10)

**目标**: 从函数式 LangChain 架构迁移到 LangGraph 状态图架构

**优势**:
- 状态管理自动化 (Annotation 定义，自动合并)
- 内置检查点恢复 (PostgresCheckpointer)
- 条件路由灵活 (addConditionalEdges)
- 并行执行原生支持 (addParallelEdges)
- 流式输出实时 (stream() 原生支持)
- Agent 集成简单 (createReactAgent 一行代码)
- LangSmith 完整追踪
- 工作流可视化 (Mermaid 图导出)

#### Wave 1: 基础设施 (1 周)
- [ ] 安装依赖 (@langchain/langgraph, @langchain/persist-Postgres)
- [ ] 创建 VideoStateAnnotation 状态定义
- [ ] 配置 PostgresCheckpointer
- [ ] 迁移现有 tools 到 LangGraph 格式

#### Wave 2: 核心 Agent 实现 (1.5 周)
- [ ] validateConfigAgent (验证配置 + 设置默认值)
- [ ] novelAgent (大纲 + 人物生成)
- [ ] chaptersAgent (串行/并行章节生成)
- [ ] analyzeScenesAgent (场景分析 + 并行图像生成)
- [ ] storyboardAgent (分镜脚本生成)
- [ ] **generateAudioAgent (TTS 配音：Edge TTS)**
- [ ] veoVideoAgent + ffmpegAgent (两种视频生成模式，含音频合并)

#### Wave 3: 工作流编排 (1 周)
- [ ] 实现条件路由函数 (routeAfterValidate, routeAfterNovel, etc.)
- [ ] 组装完整 StateGraph
- [ ] 实现流式输出处理
- [ ] 错误处理和重试机制

#### Wave 4: API 集成 (1 周)
- [ ] 新建 /api/workflows/langgraph 端点
- [ ] 更新前端 useWorkflowPolling 支持新格式
- [ ] 创建兼容层保持旧 API 可用
- [ ] 编写 E2E 测试

#### Wave 5: 优化与监控 (0.5 周)
- [ ] LangSmith 完整追踪配置
- [ ] 并行处理优化 (图像生成、章节生成)
- [ ] 导出工作流 Mermaid 可视化图
- [ ] 更新 ARCHITECTURE.md 文档

- **Status:** pending
- **预计时间:** 4-6 周
- **详细方案**: [LANGGRAPH_MIGRATION_PLAN.md](./LANGGRAPH_MIGRATION_PLAN.md)

### Phase 10: 测试与质量保证 (BDD 测试覆盖)

#### Wave 1: 测试框架搭建

- [ ] 安装 BDD 测试依赖 (cucumber, vitest-cucumber)
- [ ] 创建测试目录结构 (`tests/features/`, `tests/steps/`, `tests/support/`)
- [ ] 配置 vitest + cucumber 集成

#### Wave 2: 核心模块 BDD 测试

- [ ] NovelGenerator BDD 测试
  - [ ] Feature: 小说大纲生成 (generateOutline)
  - [ ] Feature: 章节内容生成 (generateChapter)
  - [ ] Feature: 角色生成 (generateCharacter)
  - [ ] Feature: 内容润色 (polishContent)
- [ ] StoryboardGenerator BDD 测试
  - [ ] Feature: 场景分析 (analyzeScenes)
  - [ ] Feature: 镜头生成 (generateShots)
  - [ ] Feature: 图像生成 (generateImages)
- [ ] VideoComposer BDD 测试
  - [ ] Feature: 视频创建 (createVideoFromImages)
  - [ ] Feature: 时间轴合成 (composeTimeline)
  - [ ] Feature: 字幕添加 (addSubtitles)

#### Wave 3: 工作流引擎 BDD 测试

- [ ] WorkflowEngine BDD 测试
  - [ ] Feature: 8 步工作流执行
  - [ ] Feature: 检查点/恢复机制
  - [ ] Feature: 进度跟踪
  - [ ] Feature: 暂停/恢复功能

#### Wave 4: API 与认证 BDD 测试

- [ ] Authentication BDD 测试
  - [ ] Feature: OAuth 登录 (Google/GitHub)
  - [ ] Feature: 邮箱验证
  - [ ] Feature: 密码重置
- [ ] API Routes BDD 测试
  - [ ] Feature: 小说 CRUD API
  - [ ] Feature: 分镜 CRUD API
  - [ ] Feature: 工作流 API

#### Wave 5: 集成测试与覆盖率

- [ ] 端到端工作流集成测试
- [ ] 测试覆盖率报告配置
- [ ] CI/CD 集成 (可选)

- **Status:** in_progress
- **预计时间:** 8-12小时
- **测试目录:** `tests/features/`, `tests/steps/`

### Phase 11: 部署与上线

- [ ] Docker配置
- [ ] Vercel部署配置
- [ ] 生产环境变量配置
- [ ] CDN/S3存储配置
- [ ] 监控和日志配置
- **Status:** pending
- **预计时间:** 4-6小时

## Key Questions

1. 如何处理长时间AI任务的进度反馈？ → **使用轮询机制** (简化架构，移除 SSE/WebSocket)
2. 如何保证AI生成内容的一致性？ → 使用Prompt模板 + 上下文注入 + 记忆管理
3. 如何优化大量图像生成的性能？ → 使用队列池 + 批处理 + 速率限制管理
4. 如何处理视频渲染的内存问题？ → 分段渲染 + 流式输出

## Decisions Made

| Decision                       | Rationale                            |
| ------------------------------ | ------------------------------------ |
| 使用智谱AI GLM-4               | 中文优化、成本可控、API稳定          |
| 使用Gemini Flash + Nano Banana | 高速处理、原生图像生成、免费额度充足 |
| 使用Edge TTS                   | 完全免费、中文声音多、质量高         |
| 使用Bull队列                   | Redis原生支持、任务持久化、进度追踪  |
| 使用Prisma                     | 类型安全、迁移管理、开发效率高       |
| 使用NextAuth.js v5             | Next.js官方推荐、App Router原生支持  |

## Errors Encountered

| Error                              | Attempt                                | Resolution                                         |
| ---------------------------------- | -------------------------------------- | -------------------------------------------------- |
| Next.js 16 params Promise问题      | 直接访问params.id                      | 使用await params.id                                |
| 镜头图像生成缺少prompt参数         | 使用undefined提示词                    | 使用shot.imagePrompt \|\| shot.description         |
| 分镜图片无法预览                   | 图片存储路径问题                       | 改为base64 data URL格式                            |
| 工作流轮询闭包问题                 | 依赖workflowStatus                     | 使用isMounted标志 + 空依赖数组                     |
| 章节页面显示问题                   | API返回格式不匹配                      | 解构data.chapter \|\| data                         |
| 工作流删除功能缺失                 | 调用不存在的API                        | 创建/api/workflows/[id]/route.ts                   |
| 工作流状态无法恢复                 | 页面切换状态丢失                       | 自动从数据库恢复状态                               |
| showModal不弹窗                    | 缺少全局Modal组件                      | 创建GlobalConfirmModal组件                         |
| 分镜生成不按选中                   | 生成所有镜头                           | 修改为只生成selectedShot或全部                     |
| 图像生成API结构混乱                | 嵌套重写参数                           | 简化为直接传递参数                                 |
| 图像生成后数据丢失                 | Buffer未保存                           | 实现本地文件保存功能                               |
| TTS功能缺失                        | 未实现                                 | 创建TTS服务模块（Edge TTS）                        |
| 视频合成功能缺失                   | 未实现                                 | 创建VideoComposer服务模块（FFmpeg）                |
| 工作流音频映射错误                 | 简单除法映射                           | 改为场景→章节映射逻辑                              |
| 服务层违反分层原则                 | 直接导入 AI 客户端                     | 统一使用 AIService 接口                            |
| API 路由设计混乱                   | 多个路由不规范                         | 重构为 RESTful 规范                                |
| WorkflowEngine 代码臃肿            | 800+行混合职责                         | 分离为 4 层架构，250 行                            |
| ZodError.errors 不存在             | 使用 error.errors                      | 修改为 error.issues                                |
| SSE/WebSocket 架构过于复杂         | EventEmitter + SSE                     | 简化为轮询机制                                     |
| 导入数据后 progress 状态不正确     | loadCheckpoint 未初始化 progress       | 根据 completedSteps 计算 progress                  |
| 轮询在 idle 状态停止               | enabled 条件过严                       | 扩展为排除 completed/cancelled                     |
| 无法查看运行中的工作流             | 缺少跳转按钮                           | 添加"查看"按钮跳转到运行页面                       |
| 轮询触发两次请求                   | useCallback 依赖所有回调               | 使用 ref 存储回调，只依赖 executionId              |
| Workflow 一直显示 "Ready to start" | 启动时未保存进度到数据库               | execute 开始时立即调用 saveCheckpoint              |
| 前端步骤状态不显示 active          | 只检查 running 状态                    | 扩展为检查 idle/running/paused 状态                |
| Workflow 自动暂停机制不合理        | 每个步骤完成后自动暂停                 | 移除自动暂停逻辑，改为连续执行                     |
| 暂停接口 500 错误                  | 实例不在内存时抛出异常                 | 添加数据库恢复逻辑                                 |
| 暂停接口重复 transition 状态       | orchestrator 和 engine 各自 transition | 只使用 orchestrator.stateMachine                   |
| 轮询在 paused 状态继续执行         | 停止条件未包含 paused                  | 添加 paused 到停止条件                             |
| 恢复功能从新开始                   | 新实例未从数据库恢复检查点             | 恢复时调用 restoreFromDatabase                     |
| 恢复时状态机不一致                 | orchestrator 状态未同步                | 同时设置 engine 和 orchestrator 状态               |
| pending_review 状态未使用          | 状态定义但从未使用                     | 清理所有 pending_review 相关代码                   |
| 初始状态提示不清晰                 | 显示 "Ready to start"                  | 优化为"等待启动"                                   |
| 前端 cancelled 状态缺失            | WorkflowStep 类型缺少 cancelled        | 添加 cancelled 到类型定义                          |
| TypeScript 类型错误                | any 类型使用、类型不匹配               | 修复所有关键类型错误，移除 pending_review          |
| analyze_scenes 未使用 Gemini       | 未使用正确的模型                       | 修改为使用 gemini-3-flash 模型                     |
| generate_shots 未使用 Gemini       | 未使用正确的模型                       | 添加 generateShotsForScene 函数使用 gemini-3-flash |
| generate_images 只检查不生成       | 实现逻辑错误                           | 修改为实际调用 Gemini 图像生成 API                 |
| generate_audio 未实现              | 占位符代码                             | 实现 Edge TTS 音频生成                             |
| compose_video 未实现               | 占位符代码                             | 实现 FFmpeg 视频合成                               |
| 服务层调用不规范                   | 直接导入底层模块                       | 统一通过 aiService 和 mediaService 调用            |

## Notes

- 更新阶段状态: pending → in_progress → complete
- 在做重大决策前重新阅读此计划
- 记录所有错误 - 避免重复失败
- 永远不要重复失败的操作 - 改变方法
- 所有AI调用通过AIService统一接口
- 遵循CODE_ORGANIZATION.md的代码规范

## Project Structure Reference

```
storyforge-ai/
├── docs/                    # 完整文档（已整合）
├── src/
│   ├── app/                # Next.js App Router
│   │   ├── api/           # API路由
│   │   └── dashboard/     # 控制台页面
│   ├── components/        # React组件
│   │   ├── ui/           # 基础UI组件
│   │   ├── auth/         # 认证组件
│   │   └── layout/       # 布局组件
│   ├── lib/               # 工具库
│   │   ├── ai/           # AI服务集成
│   │   ├── services/     # 业务服务
│   │   ├── db/           # Prisma客户端
│   │   └── ffmpeg/       # FFmpeg封装
│   ├── modules/           # 业务模块
│   ├── stores/            # Zustand状态管理
│   └── types/             # TypeScript类型
├── prisma/                # 数据库Schema
└── [核心文档]             # README/task-plan/ARCHITECTURE/TECH_STACK/CODE_ORGANIZATION/progress/findings.md
```
