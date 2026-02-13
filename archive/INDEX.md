# 归档文档索引 - StoryForge AI

**最后更新**: 2026-02-10

本目录包含已归档的项目文档。这些文档不再活跃，但保留作为历史参考。

---

## 归档文档列表

### 已完成的项目

#### AI Agent 架构迁移
- **文档**: `AI_AGENT_MIGRATION_PLAN.md`
- **创建日期**: 2026-02-03
- **完成日期**: 2026-02-06
- **相关阶段**: task-plan.md Phase 9
- **状态**: 已完成
- **说明**: LangChain 架构迁移已在 Phase 9 完成。这是一次性迁移计划，包含完整的迁移方案和实施步骤。

---

### 已被替代的文档

#### API 通信修复计划
- **文档**: `api-fix-plan.md`
- **创建日期**: 2026-02-09
- **替代方案**: `REFACTOR_PLAN.md`
- **原因**: 重构计划包含了更全面的 API 修复和后端重构方案
- **说明**: 详细的 API 修复计划，解决前后端 API 通信错误（400/500 错误）

#### API 修复执行摘要
- **文档**: `API_FIX_SUMMARY.md`
- **创建日期**: 2026-02-09
- **替代方案**: `REFACTOR_PLAN.md`
- **原因**: 重构计划包含了更全面的修复方案
- **说明**: API 修复计划的执行摘要，包含问题分析和解决方案概述

---

### 临时文档

#### TDD 实施总结
- **文档**: `TDD_IMPLEMENTATION_SUMMARY.md`
- **创建日期**: 2026-02-09
- **原因**: 一次性实施总结，无需持续维护
- **说明**: 测试驱动开发（TDD）实施的总结报告，包含 LangChain 工作流修复的 RED-GREEN-REFACTOR 循环

#### Everything Claude Code 配置总结
- **文档**: `ECC_CONFIG_SUMMARY.md`
- **创建日期**: 2026-02-07
- **原因**: 配置记录，保留作为参考
- **说明**: Everything Claude Code 的完整配置总结，包含已安装的规则、OpenCode 配置、技能（Skills）和可用代理

---

## 归档原因分类

### 1. 已完成的一次性计划
这些文档描述了已完成的一次性项目或迁移：

- `AI_AGENT_MIGRATION_PLAN.md` - LangChain 架构迁移（Phase 9）

### 2. 已被替代的计划
这些文档的内容已被新的计划替代：

- `api-fix-plan.md` - 被 `REFACTOR_PLAN.md` 替代
- `API_FIX_SUMMARY.md` - 被 `REFACTOR_PLAN.md` 替代

### 3. 临时参考文档
这些文档是一次性总结或配置记录，保留作为历史参考：

- `TDD_IMPLEMENTATION_SUMMARY.md` - TDD 实施总结
- `ECC_CONFIG_SUMMARY.md` - Everything Claude Code 配置

---

## 查阅指南

### 如果您正在查找...

**当前项目规划**：请查看根目录的 `task-plan.md`

**技术架构信息**：请查看根目录的 `ARCHITECTURE.md`

**当前重构计划**：请查看根目录的 `REFACTOR_PLAN.md`

**API 修复方案**：请查看根目录的 `REFACTOR_PLAN.md`（包含更全面的方案）

**LangChain 架构信息**：请查看根目录的 `ARCHITECTURE.md` 和 `TECH_STACK.md`（已更新）

**TDD 实施方法**：请查看根目录的 `CODE_ORGANIZATION.md`（包含测试规范）

**Everything Claude Code 配置**：如需配置参考，可查看 `ECC_CONFIG_SUMMARY.md`

---

## 维护说明

### 归档文档的保留期限

| 文档类型 | 保留期限 | 说明 |
|---------|---------|------|
| 已完成的一次性计划 | 永久保留 | 作为项目历史和实施参考 |
| 已被替代的计划 | 1 年后审查 | 如果新计划稳定，可考虑删除 |
| 临时参考文档 | 6 个月后审查 | 根据实际价值决定是否保留 |

### 新归档文档的添加

当需要归档新文档时：

1. 将文档移动到 `/archive/` 目录
2. 在此 `INDEX.md` 中添加条目
3. 更新根目录的 `DOC_CLEANUP_REPORT.md`
4. 更新 `README.md`（如引用了该文档）

### 归档文档的删除

删除归档文档前：

1. 确认文档内容已被新文档完全替代
2. 确认文档内容不再有历史参考价值
3. 更新此 `INDEX.md`，移除相关条目
4. 更新根目录的 `DOC_CLEANUP_REPORT.md`

---

## 相关文档

- **根目录**: [返回项目根目录](../)
- **清理报告**: [DOC_CLEANUP_REPORT.md](../DOC_CLEANUP_REPORT.md)
- **主计划**: [task-plan.md](../task-plan.md)
- **重构计划**: [REFACTOR_PLAN.md](../REFACTOR_PLAN.md)

---

**索引版本**: 1.0
**创建者**: 文档管理专家代理
**维护者**: 项目负责人
