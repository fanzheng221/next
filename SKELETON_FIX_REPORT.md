# 骨架屏和动画修复报告

## 修复时间

2026-02-11

## 问题诊断

### 问题 1: 骨架屏不显示

**原因**:

- `DashboardStats`、`NovelsList` 等组件在 loading 状态时返回 `null` 而不是骨架屏
- Suspense 的 fallback 只在组件加载时显示，不管理组件内部的数据获取状态

**错误代码**:

```tsx
// ❌ 错误 - 返回 null 导致空白
if (loading) {
  return null;
}
```

### 问题 2: 内容 opacity 为 0 不显示

**原因**:

- Framer Motion 的 variants 使用了 `hidden: { opacity: 0 }` 作为初始状态
- 如果动画没有正确触发，内容就保持 opacity: 0

**错误代码**:

```tsx
// ❌ 错误 - 初始 opacity 为 0
const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

<motion.div variants={containerVariants} initial="hidden" animate="visible">
  {/* 如果动画失败，这里永远不会显示 */}
</motion.div>;
```

## 修复方案

### 修复 1: 骨架屏正确显示

在每个客户端组件中添加 loading 状态处理：

```tsx
// ✅ 正确 - 导入并返回骨架屏
import DashboardSkeleton from './DashboardSkeleton';

if (loading) {
  return <DashboardSkeleton />;
}
```

### 修复 2: 动画使用正确的初始状态

将动画 variants 从 `hidden/visible` 改为 `initial/animate`：

```tsx
// ✅ 正确 - 使用 initial/animate
const containerVariants = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

<motion.div variants={containerVariants} initial="initial" animate="animate">
  {/* 内容始终可见 */}
</motion.div>;
```

## 修复的文件列表

### 1. Dashboard

- `DashboardStats.tsx` - 添加 loading 状态返回骨架屏，修复动画
- 页面加载时显示骨架屏 → 数据加载完成后显示内容

### 2. 小说列表

- `NovelsList.tsx` - 添加 loading 状态返回骨架屏，修复动画
- 加载时显示 6 张卡片骨架屏

### 3. 分镜列表

- `StoryboardsList.tsx` - 添加 loading 状态返回骨架屏，修复动画
- 加载时显示 6 张卡片骨架屏

### 4. 视频列表

- `VideosList.tsx` - 添加 loading 状态返回骨架屏，修复动画
- 加载时显示 6 张卡片骨架屏

## 动画修复对比

### 之前 (有问题)

```tsx
const variants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

<motion.div variants={variants} initial="hidden" animate="visible">
```

### 之后 (修复)

```tsx
const variants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
};

<motion.div variants={variants} initial="initial" animate="animate">
```

## 加载流程

### 现在正确的加载流程：

1. **页面首次加载**

   ```
   Page (服务端) → 渲染 Header + 骨架屏 (Suspense fallback)
   ```

2. **客户端组件加载中**

   ```
   DashboardStats → loading = true → 返回 DashboardSkeleton
   NovelsList → loading = true → 返回 NovelsSkeleton
   StoryboardsList → loading = true → 返回 StoryboardsSkeleton
   VideosList → loading = true → 返回 VideosSkeleton
   ```

3. **数据加载完成**
   ```
   fetch() 完成 → loading = false → 渲染实际内容 (带动画)
   ```

## 骨架屏组件

每个模块都有自己的骨架屏：

```
dashboard/
├── DashboardSkeleton.tsx    # 仪表盘骨架屏
├── novels/
│   └── loading.tsx         # 小说列表骨架屏
├── storyboards/
│   └── loading.tsx         # 分镜列表骨架屏
└── videos/
    └── loading.tsx         # 视频列表骨架屏
```

## 性能优化

1. **即时反馈**: 用户立即看到骨架屏，而不是空白
2. **渐进式加载**: 内容逐步显示，提升感知性能
3. **减少跳动**: 骨架屏和实际内容尺寸一致，避免布局跳动

## 测试建议

1. **慢网络测试**: 使用 Chrome DevTools 的 Slow 3G 预设
2. **快速刷新**: 验证骨架屏是否立即出现
3. **错误处理**: 断开网络测试错误状态显示
4. **动画流畅度**: 确保动画在 60fps

## 最佳实践

1. **始终处理 loading 状态**: 客户端组件必须处理加载状态
2. **使用骨架屏而非 spinner**: 骨架屏提供更好的用户体验
3. **动画初始状态设为可见**: 避免 opacity: 0 导致内容不可见
4. **Suspense 和 loading 状态结合使用**:
   - Suspense 处理组件加载
   - loading 状态处理数据获取
