# Task Plan: Project Architecture & Development Standards Refactoring

<!--
  WHAT: 全面重构项目架构、文档、测试和后端TDD驱动开发
  WHY: 现有文档与代码不符，测试混乱，后端需要TDD驱动重构
  WHEN: 2026-02-10
-->

## Goal

对 StoryForge AI 项目进行全面架构重构，包括：

1. 更新技术文档以反映实际代码状态
2. 采用 TDD 驱动的后端重构
3. 统一测试文件结构
4. 调整前端以匹配实际后端接口
5. 清理冗余文档

## Current Phase

**Phase 0: 探索与分析** - complete

## Phases

### Phase 1: 技术文档更新 (2-3 days)

- [ ] 更新 TECH_STACK.md 反映实际技术栈
- [ ] 更新 ARCHITECTURE.md 反映 LangChain 架构
- [ ] 更新 README.md 移除 Ant Design 引用
- [ ] 更新 findings.md 添加最新技术决策

### Phase 2: 测试结构统一 (1-2 days)

- [ ] 创建统一的测试目录结构
- [ ] 迁移所有测试到 test/ 文件夹
- [ ] 创建测试分类子目录
- [ ] 更新测试配置和脚本

### Phase 3: 后端 TDD 驱动重构 (5-7 days)

- [ ] 数据库 Schema 与类型同步
- [ ] 创建函数式 API 接口规范
- [ ] 为每个后端模块编写测试（TDD）
- [ ] 重构后端服务层
- [ ] 更新 API 路由

### Phase 4: 前端适配 (2-3 days)

- [ ] 调整前端接口调用
- [ ] 更新类型定义
- [ ] 修复前端与后端不匹配问题
- [ ] 运行 E2E 测试验证

### Phase 5: 文档清理 (1 day)

- [ ] 删除冗余的 plan md 文件
- [ ] 合并重复的文档
- [ ] 创建核心文档索引
- [ ] 更新 progress.md

## Key Questions

1. Q: 实际使用的UI库是什么？
   A: Shadcn/ui (基于Radix UI)，不是 Ant Design

2. Q: AI服务技术栈是什么？
   A: 智谱AI GLM-4 + Gemini Flash + Gemini Nano Banana + Edge TTS + Gemini Veo

3. Q: LangChain架构使用情况？
   A: 完整的 LangChain 架构在 src/lib/ai/langchain/

4. Q: 当前测试文件分布？
   A: tests/、src/modules/workflow/functional/**tests**/、e2e/，分散且混乱

5. Q: 后端API是否使用函数式结构？
   A: 部分是，部分不是，需要统一

## Decisions Made

| Decision                | Rationale                                   |
| ----------------------- | ------------------------------------------- |
| 保留LangChain架构       | 完整的LangChain实现已在代码中，只需文档更新 |
| Shadcn/ui替代Ant Design | 实际代码使用Shadcn，文档需更新              |
| 统一测试目录结构        | test/下按类型分类，e2e/单独存放             |
| TDD驱动后端重构         | 保证质量和覆盖率                            |
| 删除冗余plan文档        | 避免混淆和误导                              |

## Errors Encountered

| Error | Attempt | Resolution |
| ----- | ------- | ---------- |
| N/A   | N/A     | N/A        |

## Notes

### 实际技术栈总结

**前端:**

- Next.js 16 (App Router)
- Shadcn/ui (Radix UI)
- Tailwind CSS v4
- Zustand + React Query
- TypeScript 5

**后端:**

- Next.js API Routes
- Prisma 6 ORM
- PostgreSQL
- NextAuth.js v5
- Bull + Redis (可选)

**AI服务:**

- 智谱AI GLM-4: 小说生成
- Gemini Flash: 场景分析
- Gemini Nano Banana: 图像生成
- Edge TTS: 语音合成
- Gemini Veo: 视频生成
- FFmpeg: 视频合成
- LangChain: 链式编排

**测试框架:**

- Vitest (单元/集成测试)
- Playwright (E2E测试)

### 需要删除的冗余文档

根据探索，以下文档需要删除或合并：

- API_FIX_SUMMARY.md (内容已集成到 api-fix-plan.md)
- 任何过时的 plan md 文件
- 重复的技术文档

### 测试文件现状

**当前分布：**

- tests/ 目录: setup.ts, steps/, support/
- e2e/ 目录: 7个 spec.ts 文件
- src/modules/workflow/functional/**tests**/: 4个 test.ts
- src/lib/ai/langchain/: 多个 .test.ts

**目标结构：**

```
test/
├── unit/              # 单元测试
│   ├── lib/
│   ├── modules/
│   └── services/
├── integration/        # 集成测试
│   ├── api/
│   └── lib/
├── e2e/              # E2E测试 (从e2e/目录迁移或保持)
└── fixtures/          # 测试固件
```

### 后端重构原则

1. **TDD驱动**: 先写测试，再写代码
2. **类型安全**: TypeScript类型与Prisma Schema完全匹配
3. **函数式**: 所有API接口使用函数式结构
4. **分层清晰**: Controller → Service → Repository → Database
5. **统一错误处理**: 标准化的错误响应格式
6. **输入验证**: 所有输入使用Zod验证

### 数据库与类型同步

需要在 Prisma Schema 和 TypeScript 类型之间建立严格的映射：

- Prisma生成的类型作为单一数据源
- 所有业务类型从Prisma类型派生
- 定期运行类型检查确保一致性

---

## Next Steps

**Phase 1: 技术文档更新**

1. 读取 TECH_STACK.md、ARCHITECTURE.md、README.md
2. 更新UI库部分（Ant Design → Shadcn/ui）
3. 更新AI服务部分（添加Veo）
4. 更新LangChain架构说明
5. 更新 findings.md

**Phase 2: 测试结构统一**

1. 创建新的测试目录结构
2. 迁移分散的测试文件
3. 更新测试配置文件
4. 运行测试确保迁移成功

**Phase 3: 后端TDD重构**

1. 为每个模块创建测试文件（TDD）
2. 确保Prisma类型匹配
3. 重构为函数式结构
4. 统一错误处理
5. 更新API路由

**Phase 4: 前端适配**

1. 更新前端接口调用
2. 同步类型定义
3. 修复不匹配问题
4. 运行E2E测试

**Phase 5: 文档清理**

1. 删除冗余文档
2. 合并重复内容
3. 创建文档索引
4. 更新 progress.md

---

## Phase 1: 技术文档更新 - 详细任务

### 1.1 更新 TECH_STACK.md

**文件**: `/Users/smart/Desktop/next/TECH_STACK.md`

**修改内容**:

1. 前端技术栈 - UI库部分：
   - ❌ 删除: Ant Design
   - ✅ 添加: Shadcn/ui (Radix UI)
   - 更新依赖列表

2. AI服务栈 - 更新模型列表：
   - 添加 Gemini Veo 视频生成
   - 确认 LangChain 架构
   - 更新模型配置表

3. 添加 LangChain 部分：
   ```json
   {
     "框架": "LangChain",
     "用途": "AI链式编排、模板管理、记忆管理",
     "关键组件": "RunnableSequence, ChatPromptTemplate, Memory"
   }
   ```

### 1.2 更新 ARCHITECTURE.md

**文件**: `/Users/smart/Desktop/next/ARCHITECTURE.md`

**修改内容**:

1. AI服务层 - 添加 LangChain 说明
2. 更新服务职责分工表
3. 添加 Veo 视频生成模块

### 1.3 更新 README.md

**文件**: `/Users/smart/Desktop/next/README.md`

**修改内容**:

1. 技术栈表格 - 更新UI库
2. 项目结构 - 反映实际目录

### 1.4 更新 findings.md

**文件**: `/Users/smart/Desktop/next/findings.md`

**添加内容**:

1. 实际技术栈确认
2. LangChain 架构说明
3. Shadcn/ui 决策
4. 测试结构现状

---

## Phase 2: 测试结构统一 - 详细任务

### 2.1 创建测试目录结构

**创建目录**:

```
test/
├── unit/
│   ├── lib/
│   │   ├── ai/
│   │   ├── langchain/
│   │   ├── media/
│   │   └── services/
│   ├── modules/
│   │   ├── novel-generator/
│   │   ├── storyboard-generator/
│   │   ├── video-composer/
│   │   └── workflow/
│   └── types/
├── integration/
│   ├── api/
│   └── lib/
├── e2e/          # 从现有e2e/目录迁移
└── fixtures/
```

### 2.2 迁移测试文件

**待迁移文件**:

- `src/lib/ai/langchain/models/zhipu.test.ts` → `test/unit/lib/ai/langchain/`
- `src/lib/ai/langchain/chains/novel-chain.test.ts` → `test/unit/lib/ai/langchain/`
- `src/modules/workflow/functional/__tests__/*.test.ts` → `test/unit/modules/workflow/`
- `tests/workflow.test.ts` → `test/integration/api/`
- `tests/langchain.test.ts` → `test/integration/lib/`
- `e2e/*.spec.ts` → `test/e2e/` (保持)

### 2.3 更新测试配置

**更新文件**: `vitest.config.ts`

**修改内容**:

```typescript
export default defineConfig({
  test: {
    include: ['test/**/*.{test,spec}.{ts,tsx}'],
    exclude: ['node_modules', '.next'],
  },
  coverage: {
    provider: 'v8',
    reporter: ['text', 'json', 'html'],
    include: ['src/**/*.{ts,tsx}'],
    exclude: ['src/**/*.d.ts', 'src/**/*.stories.tsx', 'src/**/*.config.{ts,js}'],
  },
});
```

**更新文件**: `playwright.config.ts`

**修改内容**:

```typescript
export default defineConfig({
  testDir: './test/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
});
```

---

## Phase 3: 后端 TDD 驱动重构 - 详细任务

### 3.1 数据库 Schema 与类型同步

**任务**: 确保所有 TypeScript 类型从 Prisma Schema 生成

**步骤**:

1. 运行 `pnpm db:generate` 重新生成 Prisma Client
2. 检查所有类型定义文件
3. 删除手写的重复类型定义
4. 统一使用 `prisma` 导入的类型

**文件清单**:

- `/Users/smart/Desktop/next/src/types/novel.ts`
- `/Users/smart/Desktop/next/src/types/storyboard.ts`
- `/Users/smart/Desktop/next/src/types/video.ts`
- `/Users/smart/Desktop/next/src/types/workflow.ts`

### 3.2 创建函数式 API 接口规范

**创建文件**: `src/lib/api/routes.ts`

**模板**:

```typescript
// 函数式API接口规范

import { z } from 'zod';

// 请求类型
export type ApiRequest<T = unknown> = T & {
  requestId?: string;
};

// 响应类型
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
    timestamp: string;
  };
}

// 创建API处理器函数
export function createApiHandler<TInput, TOutput>(
  schema: z.ZodSchema<TInput>,
  handler: (input: TInput) => Promise<TOutput>
) {
  return async (request: Request): Promise<NextResponse<ApiResponse<TOutput>>> => {
    try {
      // 解析请求
      const body = await request.json();
      const input = schema.parse(body);

      // 执行处理
      const data = await handler(input);

      // 返回成功响应
      return NextResponse.json({
        success: true,
        data,
      });
    } catch (error) {
      // 统一错误处理
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: 'VALIDATION_ERROR',
              message: '参数验证失败',
              details: error.issues,
              timestamp: new Date().toISOString(),
            },
          },
          { status: 400 }
        );
      }

      // 其他错误
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INTERNAL_ERROR',
            message: error.message || '服务器错误',
            timestamp: new Date().toISOString(),
          },
        },
        { status: 500 }
      );
    }
  };
}
```

### 3.3 为每个后端模块编写测试（TDD）

**顺序**: 按优先级从高到低

1. Novel API (小说)
2. Character API (角色)
3. Storyboard API (分镜)
4. Video API (视频)
5. Workflow API (工作流)

**TDD流程**:

```typescript
// 1. 编写测试 (RED)
import { describe, it, expect } from 'vitest';
import { POST } from './route';

describe('POST /api/novels', () => {
  it('should create a novel with valid input', async () => {
    const request = new Request('http://localhost/api/novels', {
      method: 'POST',
      body: JSON.stringify({ title: 'Test', genre: 'Fantasy' }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.id).toBeDefined();
  });

  it('should reject invalid input', async () => {
    // 测试
  });
});

// 2. 编写实现 (GREEN)
// 3. 重构优化 (REFACTOR)
```

### 3.4 重构后端服务层

**原则**:

- 所有服务函数必须是纯函数（无副作用）
- 使用依赖注入而非直接导入
- 统一错误处理
- 添加JSDoc注释

**重构目标**:

1. `/Users/smart/Desktop/next/src/lib/services/novelService.ts`
2. `/Users/smart/Desktop/next/src/lib/services/storyboardService.ts`

---

## Phase 4: 前端适配 - 详细任务

### 4.1 更新前端接口调用

**任务**: 检查并更新所有API调用

**检查清单**:

- [ ] 小说相关页面
- [ ] 角色相关页面
- [ ] 分镜相关页面
- [ ] 视频相关页面
- [ ] 工作流页面

### 4.2 同步类型定义

**任务**: 确保前端类型与后端响应类型匹配

**更新文件**:

- `/Users/smart/Desktop/next/src/types/api.ts`

### 4.3 修复前端与后端不匹配问题

**常见问题**:

1. API路径错误
2. 请求/响应格式不匹配
3. 类型不一致
4. 错误处理不统一

---

## Phase 5: 文档清理 - 详细任务

### 5.1 删除冗余文档

**待删除**:

- `API_FIX_SUMMARY.md` (内容已合并)
- 任何过时的 plan md (检查创建时间和内容)
- 重复的技术文档

### 5.2 合并重复内容

**操作**:

1. 识别内容重复的文档
2. 选择最完整的版本保留
3. 删除其他版本
4. 更新引用

### 5.3 创建核心文档索引

**创建文件**: `DOCS_INDEX.md`

**内容**:

```markdown
# StoryForge AI 文档索引

## 核心文档

| 文档                                           | 描述               |
| ---------------------------------------------- | ------------------ |
| [README.md](./README.md)                       | 项目概述和快速开始 |
| [ARCHITECTURE.md](./ARCHITECTURE.md)           | 技术架构设计       |
| [TECH_STACK.md](./TECH_STACK.md)               | 技术栈详解         |
| [CODE_ORGANIZATION.md](./CODE_ORGANIZATION.md) | 代码组织规范       |
| [UI_DESIGN_SYSTEM.md](./UI_DESIGN_SYSTEM.md)   | UI/UX设计系统      |

## 项目管理

| 文档                           | 描述             |
| ------------------------------ | ---------------- |
| [task-plan.md](./task-plan.md) | 项目开发规划     |
| [progress.md](./progress.md)   | 开发进度日志     |
| [findings.md](./findings.md)   | 知识库和决策记录 |

## 认证文档

| 文档                                           | 描述         |
| ---------------------------------------------- | ------------ |
| [docs/AUTH_SETUP.md](./docs/AUTH_SETUP.md)     | 认证配置指南 |
| [docs/AUTH_TESTING.md](./docs/AUTH_TESTING.md) | 认证功能测试 |

## 开发指南

| 文档                                                             | 描述         |
| ---------------------------------------------------------------- | ------------ |
| [CODE_ORGANIZATION.md](./CODE_ORGANIZATION.md)                   | 代码组织规范 |
| [TDD_IMPLEMENTATION_SUMMARY.md](./TDD_IMPLEMENTATION_SUMMARY.md) | TDD实施总结  |
```

---

## Success Criteria

### Phase 1: 技术文档更新

- [ ] 所有文档反映实际代码状态
- [ ] 无 Ant Design 引用
- [ ] LangChain 架构已记录
- [ ] Veo 服务已记录

### Phase 2: 测试结构统一

- [ ] 所有测试在 test/ 或 e2e/ 目录
- [ ] 按类型组织
- [ ] 测试配置正确
- [ ] 所有测试运行通过

### Phase 3: 后端 TDD 重构

- [ ] 测试覆盖率 > 80%
- [ ] 所有 API 使用函数式结构
- [ ] 类型与 Schema 100% 匹配
- [ ] 统一错误处理
- [ ] 无 linting 错误

### Phase 4: 前端适配

- [ ] 前端与后端接口匹配
- [ ] 类型定义同步
- [ ] E2E 测试通过

### Phase 5: 文档清理

- [ ] 无冗余 plan 文件
- [ ] 文档索引创建
- [ ] progress.md 更新

---

## Timeline Estimate

| Phase                  | Duration       | Dependencies |
| ---------------------- | -------------- | ------------ |
| Phase 1: 技术文档更新  | 2-3 days       | 无           |
| Phase 2: 测试结构统一  | 1-2 days       | Phase 1      |
| Phase 3: 后端 TDD 重构 | 5-7 days       | Phase 2      |
| Phase 4: 前端适配      | 2-3 days       | Phase 3      |
| Phase 5: 文档清理      | 1 day          | Phase 4      |
| **总计**               | **11-16 days** | -            |

---

**版本**: 1.0.0
**创建时间**: 2026-02-10
**状态**: Ready for execution
