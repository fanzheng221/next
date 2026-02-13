# Everything Claude Code 配置总结

## 已安装内容

### 1. 规则 (Rules) ✅

位置: `~/.claude/rules/`

已安装规则：

- ✅ `common/*` - 通用规则（编码风格、Git 工作流、测试、性能、安全等）
- ✅ `typescript/*` - TypeScript/JavaScript 特定规则

**使用方式**: 这些规则会自动应用于所有项目，AI 会始终遵循这些指导原则。

### 2. OpenCode 配置 ✅

位置: `.opencode/`

已配置内容：

- ✅ `opencode.json` - 主配置文件
- ✅ `commands/` - 24+ 个斜杠命令
- ✅ `prompts/agents/` - 12 个专业代理提示词
- ✅ `plugins/` - Hook 插件（自动格式化、TypeScript 检查等）
- ✅ `tools/` - 自定义工具（测试运行、覆盖率检查、安全审计）

**使用方式**: OpenCode 会自动加载这些配置。

### 3. 技能 (Skills) ✅

位置: `skills/`

已安装技能（30+ 个）：

- ✅ `coding-standards` - 编码最佳实践
- ✅ `backend-patterns` - API、数据库、缓存模式
- ✅ `frontend-patterns` - React、Next.js 模式
- ✅ `tdd-workflow` - 测试驱动开发
- ✅ `security-review` - 安全检查清单
- ✅ `continuous-learning` - 从会话中提取模式
- ✅ `continuous-learning-v2` - 基于直觉的学习
- ✅ `iterative-retrieval` - 子代理渐进式上下文细化
- ✅ `strategic-compact` - 手动压缩建议
- ✅ `eval-harness` - 验证循环评估
- ✅ `verification-loop` - 持续验证
- ✅ `python-patterns` - Python 模式
- ✅ `python-testing` - Python 测试
- ✅ `golang-patterns` - Go 模式
- ✅ `golang-testing` - Go 测试
- ✅ `django-patterns` - Django 模式
- ✅ `django-tdd` - Django TDD
- ✅ `springboot-patterns` - Spring Boot 模式
- ✅ ... 以及·更多

**使用方式**: 技能可以通过指令引用，或通过 `/learn` 命令自动提取。

---

## 可用代理 (Agents)

| 代理                   | 描述         | 何时使用             |
| ---------------------- | ------------ | -------------------- |
| `build`                | 主要编码代理 | 日常开发工作         |
| `planner`              | 规划专家     | 复杂功能、重构       |
| `architect`            | 架构师       | 系统设计决策         |
| `code-reviewer`        | 代码审查     | 编写代码后立即使用   |
| `security-reviewer`    | 安全审查     | 处理敏感数据、认证等 |
| `tdd-guide`            | TDD 专家     | 新功能、Bug 修复     |
| `build-error-resolver` | 构建错误解决 | 构建失败、类型错误   |
| `e2e-runner`           | E2E 测试     | 关键用户流程         |
| `doc-updater`          | 文档更新     | 更新文档和代码图     |
| `refactor-cleaner`     | 重构清理     | 移除死代码、重复代码 |
| `go-reviewer`          | Go 代码审查  | Go 项目代码审查      |
| `go-build-resolver`    | Go 构建错误  | Go 构建问题          |
| `database-reviewer`    | 数据库优化   | 查询优化、模式设计   |

---

## 可用命令 (Commands)

### 规划与开发

- `/plan` - 为复杂功能创建详细实现计划
- `/tdd` - 强制 TDD 工作流（80%+ 测试覆盖率）
- `/orchestrate` - 编排多个代理处理复杂任务

### 代码质量

- `/code-review` - 审查代码质量、安全性和可维护性
- `/security` - 运行全面安全审查
- `/refactor-clean` - 移除死代码和重复代码

### 构建与测试

- `/build-fix` - 修复构建和 TypeScript 错误
- `/e2e` - 使用 Playwright 生成和运行 E2E 测试
- `/test-coverage` - 分析测试覆盖率

### 学习与验证

- `/learn` - 从会话中提取模式和经验
- `/checkpoint` - 保存验证状态和进度
- `/verify` - 运行验证循环
- `/eval` - 根据标准运行评估

### 文档

- `/update-docs` - 更新文档
- `/update-codemaps` - 更新代码图

### Go 专用

- `/go-review` - Go 代码审查
- `/go-test` - Go TDD 工作流
- `/go-build` - 修复 Go 构建错误

### 技能创建

- `/skill-create` - 从 Git 历史生成技能
- `/instinct-status` - 查看已学习的直觉
- `/instinct-import` - 导入直觉
- `/instinct-export` - 导出直觉
- `/evolve` - 将相关直觉聚类到技能中

### 配置

- `/setup-pm` - 配置包管理器

---

## Hook 插件

已配置自动执行的操作：

- ✅ **Prettier** - 自动格式化 JS/TS 文件
- ✅ **TypeScript 检查** - 编辑后自动运行 tsc
- ✅ **console.log 警告** - 提醒移除调试语句
- ✅ **安全检查** - 提交前检查敏感信息

---

## 使用建议

### 1. 日常开发流程

```bash
# 开始新功能
/plan "添加用户认证功能"

# 使用 TDD 开发
/tdd "实现用户注册接口"

# 编写代码后审查
/code-review

# 提交前安全检查
/security
```

### 2. 多代理并行执行

对于复杂的任务，可以并行启动多个代理：

```bash
# 并行执行不同方面的分析
1. 代码审查（code-reviewer）
2. 安全审查（security-reviewer）
3. 性能评估（使用专门的分析）
```

### 3. 持续学习

```bash
# 定期从会话中提取模式
/learn

# 查看已学习的直觉
/instinct-status

# 将直觉聚合成技能
/evolve
```

---

## 配置文件结构

```
项目根目录/
├── .opencode/              # OpenCode 配置
│   ├── opencode.json      # 主配置
│   ├── commands/         # 命令模板
│   ├── prompts/agents/    # 代理提示词
│   ├── plugins/          # Hook 插件
│   └── tools/           # 自定义工具
│
├── skills/               # 技能集合
│   ├── coding-standards/
│   ├── tdd-workflow/
│   ├── security-review/
│   └── ...
│
└── ~/.claude/            # 用户级配置
    ├── rules/            # 规则（已安装）
    └── settings.json     # Claude Code 配置
```

---

## 验证安装

运行以下命令验证配置是否正确：

```bash
# 检查规则
ls ~/.claude/rules/

# 检查 OpenCode 配置
ls .opencode/

# 检查技能
ls skills/

# 尝试一个命令
/plan "测试配置"
```

---

## 下一步

1. **阅读指南**:
   - [精简指南](https://x.com/affaanmustafa/status/2012378465664745795)
   - [详细指南](https://x.com/affaanmustafa/status/2014040193557471352)

2. **探索功能**:
   - 尝试不同的代理和命令
   - 查看 skills/ 目录中的可用技能
   - 了解 continuous-learning-v2 的直觉系统

3. **自定义配置**:
   - 根据你的技术栈调整规则
   - 添加你自己的技能
   - 配置项目特定的 MCP 服务器

---

## 参考资源

- **GitHub 仓库**: https://github.com/affaan-m/everything-claude-code
- **OpenCode 文档**: https://opencode.ai/
- **作者**: [@affaanmustafa](https://x.com/affaanmustafa)

---

**配置完成日期**: 2026-02-06
**版本**: Everything Claude Code v1.4.0+
