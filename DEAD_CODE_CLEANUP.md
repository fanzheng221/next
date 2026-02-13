# 代码清理清单 (Dead Code Cleanup)

> 最后更新: 2026-02-10
> 扫描范围: 整个 StoryForge AI 项目
> 冗余代码总量: 约 6,000+ 行

## 目录

1. [高优先级清理](#高优先级清理)
2. [中优先级清理](#中优先级清理)
3. [低优先级清理](#低优先级清理)
4. [安全删除建议](#安全删除建议)
5. [清理进度跟踪](#清理进度跟踪)

---

## 高优先级清理

### 1. 废弃的工作流实现 (3,770 行)

**位置:** `src/modules/workflow/_deprecated/`

已被新的函数式架构替代，这些文件完全冗余：

| 文件 | 行数 | 状态 | 替代方案 |
|------|------|------|----------|
| `WorkflowEngine.ts` | 1,147 | 需删除 | `WorkflowOrchestrator.ts` (新版本) |
| `WorkflowExecutor.ts` | 1,414 | 需删除 | `functional/operations.ts` |
| `WorkflowOrchestrator.ts` | 660 | 需删除 | `WorkflowOrchestrator.ts` (根目录) |
| `WorkflowManager.ts` | 428 | 需删除 | `functional/operations.ts` |
| `WorkflowStateMachine.ts` | 121 | 需删除 | `functional/state.ts` |

**删除前检查:**
- [ ] 确认 API 路由不再引用旧实现
- [ ] 更新测试文件中的导入
- [ ] 检查是否有其他模块依赖

**风险:** 中等 - 需要确保所有引用已更新

---

### 2. 旧的测试目录 (tests/)

**位置:** `/tests/` (根目录)

已被新的 `/test/` 目录替代，完全冗余：

| 文件/目录 | 说明 | 新位置 |
|----------|------|--------|
| `tests/workflow.test.ts` | 工作流测试 (247 行) | `test/unit/lib/` |
| `tests/steps/*.ts` | Cucumber 步骤定义 (6 文件) | 已废弃 |
| `tests/support/mocks.ts` | Mock 配置 | `test/setup.ts` |
| `tests/support/world.ts` | Cucumber World | 已废弃 |
| `tests/setup.ts.bak` | 备份文件 | 无需保留 |

**删除前检查:**
- [ ] 确认所有测试逻辑已迁移到 `/test/`
- [ ] 验证新测试目录包含所有必要测试
- [ ] 删除前运行测试套件确保覆盖

**风险:** 低 - 新测试系统已就绪

---

### 3. 备份和临时文件

**位置:** 多处

| 文件 | 类型 | 大小 |
|------|------|------|
| `tests/setup.ts.bak` | 备份文件 | 15 KB |
| `archive/*.md` | 归档文档 | 150 KB |

**建议:**
- 保留 `archive/` 目录用于历史参考
- 删除 `.bak` 文件

---

### 4. 未使用的导出和类型

根据扫描结果，发现大量未使用的导出：

**统计:**
- 未使用的导出: ~231 个
- 未使用的类型: ~104 个
- 重复导出: 2 个

**示例:**
```typescript
// src/modules/novel-generator/index.ts
export const novelGenerator = new NovelGenerator()  // 未被引用

// src/modules/storyboard-generator/index.ts
export const storyboardGenerator = new StoryboardGenerator()  // 未被引用

// src/modules/video-composer/index.ts
export const videoComposer = new VideoComposer()  // 未被引用
```

---

## 中优先级清理

### 1. 重复的 AI 客户端实现

**位置:** `src/lib/ai/`

发现多套 AI 客户端实现，部分功能重复：

| 实现方式 | 文件 | 状态 |
|----------|------|------|
| 面向对象 | `src/lib/ai/index.ts` (AIService 类) | 仍在使用 |
| 函数式 | `src/lib/ai/langchain/` | 仍在使用 |
| 原始客户端 | `src/lib/ai/zhipuai/client.ts` | 仍在使用 |
| Gemini 客户端 | `src/lib/ai/gemini/client.ts` | 仍在使用 |

**建议:**
- 暂时保留所有实现（不同场景使用）
- 标记为"待重构"
- 计划统一到函数式接口

---

### 2. 重复的进度计算逻辑

发现多处进度计算代码，逻辑相似：

**位置:**
- `src/modules/workflow/_deprecated/WorkflowEngine.ts` (第 302-327 行)
- `src/modules/workflow/WorkflowOrchestrator.ts` (第 559-593 行)
- `src/modules/workflow/functional/progress.ts`

**建议:**
- 提取到 `src/lib/utils/progress.ts`
- 统一进度计算逻辑

---

### 3. TODO/FIXME 注释

扫描发现 144 个文件包含 TODO/FIXME/@deprecated 标记：

**高价值 TODO (优先处理):**
```typescript
// src/lib/ai/gemini/client.ts
// TODO: 添加错误重试机制

// src/lib/services/storyboardService.ts
// TODO: 优化场景分析性能

// src/modules/workflow/functional/retry.ts
// FIXME: 指数退避算法需要优化
```

---

### 4. Archive 目录文档

**位置:** `/archive/`

| 文件 | 大小 | 说明 |
|------|------|------|
| `AI_AGENT_MIGRATION_PLAN.md` | 42 KB | 迁移计划（已完成） |
| `API_FIX_SUMMARY.md` | 10 KB | API 修复摘要 |
| `ECC_CONFIG_SUMMARY.md` | 7 KB | ECC 配置摘要 |
| `TDD_IMPLEMENTATION_SUMMARY.md` | 5 KB | TDD 实现摘要 |
| `api-fix-plan.md` | 90 KB | API 修复计划 |

**建议:**
- 保留用于历史参考
- 考虑移动到 `docs/archive/`

---

## 低优先级清理

### 1. 未使用的依赖项

**已验证为活跃使用:**
- 所有 `package.json` 中的依赖都有引用
- 无明显冗余依赖

**建议:**
- 使用 `knip` 进行深度扫描
- 使用 `depcheck` 验证

---

### 2. 代码风格一致性

**发现的问题:**
- 混合使用中文和英文注释
- 不一致的导入顺序
- 不一致的错误处理模式

**建议:**
- 统一使用中文注释（项目规范）
- 使用 ESLint/Prettier 强制风格
- 创建代码风格指南

---

### 3. 类型定义重复

**位置:** `src/types/`

| 文件 | 重复内容 |
|------|----------|
| `src/types/novel.ts` | 与 `prisma.schema` 重复 |
| `src/types/storyboard.ts` | 与 `prisma.schema` 重复 |
| `src/types/video.ts` | 与 `prisma.schema` 重复 |

**建议:**
- 保留类型定义（用于 API 验证）
- 添加注释说明与 Prisma 的关系
- 考虑使用 Prisma 生成的类型

---

## 安全删除建议

### 删除前准备

1. **创建备份分支**
   ```bash
   git checkout -b cleanup/dead-code-removal
   git checkout -b backup/before-cleanup
   ```

2. **运行检测工具**
   ```bash
   # 检查未使用的导出
   npx knip

   # 检查未使用的依赖
   npx depcheck

   # 检查未使用的 TypeScript 导出
   npx ts-prune
   ```

3. **建立基线**
   ```bash
   # 记录当前测试状态
   pnpm test > test-results-before.txt

   # 记录当前构建状态
   pnpm build > build-results-before.txt
   ```

### 分批删除策略

**第一批: 废弃目录 (最高风险)**
```bash
# 删除废弃的工作流实现
rm -rf src/modules/workflow/_deprecated/

# 删除旧的测试目录
rm -rf tests/

# 删除备份文件
rm tests/setup.ts.bak
```

**第二批: 未使用的导出**
- 使用 `knip` 报告逐个删除
- 每次删除后运行测试

**第三批: 代码重构**
- 提取重复逻辑
- 统一进度计算
- 标准化错误处理

### 删除后验证

1. **构建验证**
   ```bash
   pnpm build
   ```

2. **测试验证**
   ```bash
   pnpm test
   pnpm test:e2e
   ```

3. **类型检查**
   ```bash
   pnpm type-check
   ```

4. **Lint 检查**
   ```bash
   pnpm lint
   ```

---

## 清理进度跟踪

### 已完成

- [x] 扫描整个项目结构
- [x] 识别废弃代码
- [x] 分析测试目录重复
- [x] 统计代码行数
- [x] 创建清理清单

### 待处理

- [ ] 删除 `src/modules/workflow/_deprecated/` 目录
  - [ ] 更新 API 路由导入
  - [ ] 更新测试导入
  - [ ] 验证构建

- [ ] 删除 `tests/` 目录
  - [ ] 确认新测试完整
  - [ ] 运行测试套件
  - [ ] 删除旧目录

- [ ] 清理未使用的导出
  - [ ] 运行 `knip`
  - [ ] 逐个删除导出
  - [ ] 验证测试

- [ ] 重构重复逻辑
  - [ ] 提取进度计算
  - [ ] 统一错误处理
  - [ ] 标准化类型定义

### 已知风险

| 风险 | 影响 | 缓解措施 |
|------|------|----------|
| 删除 `_deprecated/` 可能影响 API 路由 | 高 | 先更新所有导入，再删除 |
| 删除 `tests/` 可能丢失测试 | 中 | 确认新测试覆盖所有场景 |
| 清理导出可能破坏动态导入 | 低 | 使用 grep 检查字符串引用 |

---

## 成功指标

清理完成后，项目应达到：

- [ ] 代码减少 ~6,000 行
- [ ] 无未使用的导出
- [ ] 测试覆盖率保持 >80%
- [ ] 构建时间减少
- [ ] 维护性提升

---

## 相关文档

- [删除日志](./docs/DELETION_LOG.md) - 详细删除记录
- [重构报告](./docs/REFACTOR_REPORT.md) - 重构历史
- [项目架构](./ARCHITECTURE.md) - 当前架构

---

**维护说明:** 此文档应在每次清理会话后更新。记录所有删除和重构，以便追踪项目演进。
