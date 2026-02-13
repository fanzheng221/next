# UI/UX 设计系统 - StoryForge AI

> 一站式AI视频生成平台的完整设计规范

**版本**: 1.0.0
**最后更新**: 2026-01-26

---

## 目录

1. [设计原则](#设计原则)
2. [品牌标识](#品牌标识)
3. [色彩系统](#色彩系统)
4. [字体排版](#字体排版)
5. [组件规范](#组件规范)
6. [布局系统](#布局系统)
7. [动画与交互](#动画与交互)
8. [响应式设计](#响应式设计)
9. [可访问性](#可访问性)
10. [暗色模式](#暗色模式)
11. [性能优化](#性能优化)

---

## 设计原则

### 核心价值

- **创意优先**: 为创意工作者打造，激发创作灵感
- **简单高效**: 复杂的AI技术，简单的用户体验
- **专业可靠**: 企业级品质，稳定的性能输出
- **现代美学**: 电影级视觉效果，沉浸式体验

### 设计风格: Glassmorphism（玻璃态）

- **关键词**: 磨砂玻璃、透明、模糊背景、层次感、活力背景、光源、深度、多层
- **适用场景**: 现代SaaS、金融仪表板、高端企业、生活方式应用、模态框、导航
- **性能**: ⚠ 良好 | **可访问性**: ⚠ 需确保4.5:1对比度

### 关键效果

- 背景模糊 (10-20px)
- 细边框 (1px solid rgba white 0.2)
- 光线反射
- Z轴深度

### 避免的反模式

- ❌ 过度动画
- ❌ 默认暗色模式（需提供切换）
- ❌ 表情符号作为图标（使用SVG）
- ❌ 随意的大z-index值

---

## 品牌标识

### 品牌色彩

| 角色 | Hex | CSS变量 | 用途 |
|------|-----|---------|------|
| **Primary** | `#0F0F23` | `--color-primary` | 主要品牌色、深色背景 |
| **Secondary** | `#1E1B4B` | `--color-secondary` | 次要背景、卡片 |
| **CTA** | `#E11D48` | `--color-cta` | 行动按钮、强调元素 |
| **Background** | `#000000` | `--color-bg-primary` | 主背景（暗色模式） |
| **Text** | `#F8FAFC` | `--color-text-primary` | 主文本 |

**设计理念**: 电影暗 + 播放红 - 营造影院般的视觉体验

### Logo 使用

- **最小尺寸**: 32px 高度
- **安全区域**: Logo周围至少保留 8px 空间
- **背景**: 确保Logo在任何背景下都清晰可见
- **变体**: 提供浅色/深色背景版本

---

## 色彩系统

### CSS 变量定义

```css
:root {
  /* 品牌色 */
  --color-primary: #0F0F23;
  --color-secondary: #1E1B4B;
  --color-cta: #E11D48;
  --color-accent: #8B5CF6;

  /* 背景色 */
  --color-bg-primary: #000000;
  --color-bg-secondary: #0a0a0f;
  --color-bg-tertiary: #1a1a24;
  --color-bg-card: rgba(255, 255, 255, 0.05);
  --color-bg-card-hover: rgba(255, 255, 255, 0.08);

  /* 文本色 */
  --color-text-primary: #ffffff;
  --color-text-secondary: #a0a0b0;
  --color-text-tertiary: #6b7280;
  --color-text-disabled: #4b5563;

  /* 边框色 */
  --color-border: #2a2a3a;
  --color-border-hover: #3a3a4a;
  --color-border-focus: var(--color-cta);

  /* 功能色 */
  --color-success: #22c55e;
  --color-warning: #f59e0b;
  --color-error: #ef4444;
  --color-info: #3b82f6;

  /* 玻璃态效果 */
  --glass-bg: rgba(255, 255, 255, 0.05);
  --glass-border: rgba(255, 255, 255, 0.1);
  --glass-blur: 12px;
}
```

### 色彩对比度要求

| 元素类型 | 最小对比度 | 示例 |
|---------|-----------|------|
| 正文文本 | 4.5:1 | `#ffffff` on `#0a0a0f` |
| 大号文本 | 3:1 | `#ffffff` on `#0a0a0f` |
| 图标/图形 | 3:1 | `#a0a0b0` on `#0a0a0f` |
| 边框 | 1.5:1 | `#2a2a3a` on `#0a0a0f` |

### Tailwind 配置

```javascript
// tailwind.config.ts
colors: {
  primary: '#0F0F23',
  secondary: '#1E1B4B',
  cta: '#E11D48',
  accent: '#8B5CF6',

  bg: {
    primary: '#000000',
    secondary: '#0a0a0f',
    tertiary: '#1a1a24',
    card: 'rgba(255, 255, 255, 0.05)',
    'card-hover': 'rgba(255, 255, 255, 0.08)',
  },

  text: {
    primary: '#ffffff',
    secondary: '#a0a0b0',
    tertiary: '#6b7280',
    disabled: '#4b5563',
  },

  border: {
    DEFAULT: '#2a2a3a',
    hover: '#3a3a4a',
    focus: '#E11D48',
  },

  success: '#22c55e',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',
}
```

---

## 字体排版

### 字体家族

**Plus Jakarta Sans**

- **风格**: 友好、现代、SaaS、干净、亲切、专业
- **适用场景**: SaaS产品、Web应用、仪表板、B2B、生产力工具
- **Google Fonts**: https://fonts.google.com/share?selection?family=Plus+Jakarta+Sans:wght@300;400;500;600;700

### CSS 导入

```css
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap');

:root {
  --font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
}
```

### 字体尺度

| 级别 | 大小 | 字重 | 行高 | 用途 |
|------|------|------|------|------|
| **H1** | 48px | 700 | 1.2 | 页面标题 |
| **H2** | 36px | 600 | 1.3 | 区块标题 |
| **H3** | 30px | 600 | 1.4 | 卡片标题 |
| **H4** | 24px | 600 | 1.5 | 小节标题 |
| **Body Large** | 18px | 400 | 1.6 | 重要内容 |
| **Body** | 16px | 400 | 1.6 | 正文 |
| **Body Small** | 14px | 400 | 1.5 | 辅助文本 |
| **Caption** | 12px | 400 | 1.4 | 说明文字 |

### Tailwind 配置

```javascript
// tailwind.config.ts
fontSize: {
  'h1': ['48px', { lineHeight: '1.2', fontWeight: '700' }],
  'h2': ['36px', { lineHeight: '1.3', fontWeight: '600' }],
  'h3': ['30px', { lineHeight: '1.4', fontWeight: '600' }],
  'h4': ['24px', { lineHeight: '1.5', fontWeight: '600' }],
  'body-lg': ['18px', { lineHeight: '1.6', fontWeight: '400' }],
  'body': ['16px', { lineHeight: '1.6', fontWeight: '400' }],
  'body-sm': ['14px', { lineHeight: '1.5', fontWeight: '400' }],
  'caption': ['12px', { lineHeight: '1.4', fontWeight: '400' }],
}
```

### 排版最佳实践

| 规则 | 说明 |
|------|------|
| **行高** | 正文使用 1.6，标题使用 1.2-1.4 |
| **行长** | 限制在每行 65-75 字符 |
| **段落间距** | 使用 `space-y-4` 或 `mb-4` |
| **字体加载** | 使用 `font-display: swap` 避免不可见文本闪烁 |

---

## 组件规范

### 按钮

#### 标准按钮

```html
<!-- Primary Button -->
<button class="px-6 py-3 bg-cta hover:bg-cta/90 text-white rounded-lg font-medium transition-colors duration-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-cta/50">
  开始创作
</button>

<!-- Secondary Button -->
<button class="px-6 py-3 bg-bg-card hover:bg-bg-card-hover border border-border text-text-primary rounded-lg font-medium transition-all duration-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-border-focus">
  取消
</button>

<!-- Ghost Button -->
<button class="px-6 py-3 text-text-primary hover:text-white hover:bg-bg-tertiary rounded-lg font-medium transition-all duration-200 cursor-pointer">
  了解更多
</button>
```

#### 按钮尺寸

| 尺寸 | Padding | 字体大小 | 图标尺寸 |
|------|---------|----------|----------|
| **Large** | `px-8 py-4` | `text-base` | 24px |
| **Default** | `px-6 py-3` | `text-sm` | 20px |
| **Small** | `px-4 py-2` | `text-sm` | 16px |

#### 按钮状态

```html
<!-- Loading State -->
<button disabled class="px-6 py-3 bg-cta/50 text-white rounded-lg font-medium cursor-not-allowed flex items-center gap-2">
  <svg class="animate-spin h-4 w-4" viewBox="0 0 24 24">
    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none"/>
    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
  </svg>
  处理中...
</button>

<!-- Icon Button (with aria-label) -->
<button aria-label="关闭" class="p-2 hover:bg-bg-tertiary rounded-lg transition-colors cursor-pointer">
  <XIcon className="w-5 h-5" />
</button>
```

### 卡片

```html
<!-- Glass Card -->
<div class="rounded-2xl bg-bg-card border border-glass-border backdrop-blur-xl p-6 hover:shadow-xl hover:bg-bg-card-hover transition-all duration-300 cursor-pointer">
  <div class="space-y-4">
    <!-- Card Content -->
  </div>
</div>

<!-- Interactive Card -->
<a href="#" class="block rounded-2xl bg-bg-card border border-glass-border backdrop-blur-xl p-6 hover:shadow-xl hover:bg-bg-card-hover hover:border-border-hover transition-all duration-300 cursor-pointer">
  <!-- Card Content -->
</a>
```

### 输入框

```html
<!-- Text Input -->
<div class="space-y-2">
  <label for="email" class="block text-sm font-medium text-text-primary">邮箱地址</label>
  <input
    type="email"
    id="email"
    class="w-full px-4 py-3 bg-bg-tertiary border border-border rounded-lg text-text-primary placeholder:text-text-tertiary focus:outline-none focus:ring-2 focus:ring-cta/50 focus:border-cta transition-colors"
    placeholder="your@email.com"
  />
</div>

<!-- Textarea -->
<textarea
  rows="4"
  class="w-full px-4 py-3 bg-bg-tertiary border border-border rounded-lg text-text-primary placeholder:text-text-tertiary focus:outline-none focus:ring-2 focus:ring-cta/50 focus:border-cta transition-colors resize-none"
  placeholder="请输入内容..."
/>
```

### 模态框

```html
<!-- Modal Overlay -->
<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
  <!-- Modal Content -->
  <div class="w-full max-w-lg rounded-2xl bg-bg-secondary border border-glass-border backdrop-blur-xl shadow-2xl">
    <!-- Modal Header -->
    <div class="flex items-center justify-between p-6 border-b border-border">
      <h2 class="text-h4">模态框标题</h2>
      <button aria-label="关闭" class="p-2 hover:bg-bg-tertiary rounded-lg transition-colors cursor-pointer">
        <XIcon className="w-5 h-5" />
      </button>
    </div>
    <!-- Modal Body -->
    <div class="p-6">
      <!-- Content -->
    </div>
    <!-- Modal Footer -->
    <div class="flex justify-end gap-3 p-6 border-t border-border">
      <button class="px-6 py-3 bg-bg-card hover:bg-bg-card-hover border border-border text-text-primary rounded-lg font-medium transition-all cursor-pointer">
        取消
      </button>
      <button class="px-6 py-3 bg-cta hover:bg-cta/90 text-white rounded-lg font-medium transition-colors cursor-pointer">
        确认
      </button>
    </div>
  </div>
</div>
```

---

## 布局系统

### 容器系统

| 容器类型 | 最大宽度 | 用途 |
|---------|---------|------|
| **Container** | `max-w-7xl` (1280px) | 主要内容区域 |
| **Container Narrow** | `max-w-4xl` (896px) | 文章、表单 |
| **Container Wide** | `max-w-full` | 全宽内容 |

### 间距系统

使用 Tailwind 的默认间距系统（4px 基准）：

| Token | 值 | 用途 |
|-------|----|----|
| `space-1` | 4px | 紧密元素 |
| `space-2` | 8px | 小间距 |
| `space-3` | 12px | 默认间距 |
| `space-4` | 16px | 常规间距 |
| `space-6` | 24px | 大间距 |
| `space-8` | 32px | 区块分隔 |

### Z-Index 管理

定义清晰的 Z 轴层次：

| 级别 | 值 | 用途 |
|------|---|----|
| **Base** | 0 | 默认内容 |
| **Raised** | 10 | 悬浮卡片 |
| **Dropdown** | 20 | 下拉菜单 |
| **Sticky** | 30 | 固定头部 |
| **Modal** | 50 | 模态框 |
| **Toast** | 60 | 通知消息 |

**重要**: 不要使用任意大的 z-index 值（如 9999）

### 布局最佳实践

| 规则 | 说明 |
|------|------|
| **浮动导航栏** | 添加 `top-4 left-4 right-4` 间距 |
| **内容留白** | 为固定导航栏预留高度 |
| **最大宽度一致性** | 使用相同的 `max-w-6xl` 或 `max-w-7xl` |
| **响应式容器** | 使用 `px-4` 在移动端提供边距 |

---

## 动画与交互

### 动画时长

| 交互类型 | 时长 | 缓动函数 |
|---------|------|----------|
| **微交互** | 150ms | `ease-out` |
| **标准过渡** | 200ms | `ease-in-out` |
| **复杂动画** | 300ms | `ease-in-out` |
| **加载动画** | 持续 | `linear` |

### 常用动画

```css
/* 淡入 */
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

/* 向上滑动 */
@keyframes slideUp {
  from { transform: translateY(20px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

/* 缩放 */
@keyframes scaleIn {
  from { transform: scale(0.95); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}
```

### Tailwind 动画配置

```javascript
// tailwind.config.ts
extend: {
  animation: {
    'fade-in': 'fadeIn 200ms ease-out',
    'slide-up': 'slideUp 300ms ease-out',
    'scale-in': 'scaleIn 200ms ease-out',
  },
  transitionProperty: {
    'height': 'height',
    'spacing': 'margin, padding',
  }
}
```

### 动画使用原则

| 规则 | 说明 |
|------|------|
| **性能优先** | 使用 `transform` 和 `opacity`，避免 `width/height` |
| **减少动画** | 检查 `prefers-reduced-motion` |
| **连续动画** | 仅用于加载指示器 |
| **悬停反馈** | 使用颜色/透明度过渡，避免缩放导致的布局偏移 |

### 加载状态

```html
<!-- Skeleton Screen -->
<div class="animate-pulse space-y-4">
  <div class="h-4 bg-bg-tertiary rounded w-3/4"></div>
  <div class="h-4 bg-bg-tertiary rounded w-1/2"></div>
  <div class="h-4 bg-bg-tertiary rounded w-5/6"></div>
</div>

<!-- Spinner -->
<div class="flex items-center justify-center">
  <svg class="animate-spin h-8 w-8 text-cta" viewBox="0 0 24 24">
    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none"/>
    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
  </svg>
</div>
```

---

## 响应式设计

### 断点系统

| 断点 | 宽度 | 设备 |
|------|------|------|
| **sm** | 640px | 手机横屏 |
| **md** | 768px | 平板竖屏 |
| **lg** | 1024px | 平板横屏/小笔记本 |
| **xl** | 1280px | 桌面 |
| **2xl** | 1536px | 大屏桌面 |

### 响应式最佳实践

| 规则 | 说明 |
|------|------|
| **最小字体** | 移动端正文字体至少 16px |
| **触摸目标** | 最小 44x44px 的可点击区域 |
| **横向滚动** | 确保内容适应视口宽度 |
| **图片优化** | 使用 WebP、srcset、懒加载 |

### 视口元标签

```html
<meta name="viewport" content="width=device-width, initial-scale=1">
```

---

## 可访问性

### 关键规则

| 规则 | 优先级 | 说明 |
|------|--------|------|
| **颜色对比度** | 关键 | 正文文本最小 4.5:1 对比度 |
| **焦点状态** | 关键 | 所有交互元素可见焦点环 |
| **Alt 文本** | 关键 | 有意义的图像提供描述性 alt |
| **ARIA 标签** | 关键 | 纯图标按钮提供 aria-label |
| **键盘导航** | 关键 | Tab 顺序与视觉顺序一致 |
| **表单标签** | 关键 | 使用 label 的 for 属性 |
| **触摸目标** | 关键 | 最小 44x44px 触摸区域 |

### 可访问性示例

```html
<!-- 焦点可见 -->
<button class="focus:outline-none focus:ring-2 focus:ring-cta/50 focus:ring-offset-2 focus:ring-offset-bg-primary">
  按钮
</button>

<!-- ARIA 标签 -->
<button aria-label="关闭对话框" class="p-2 hover:bg-bg-tertiary rounded">
  <XIcon className="w-5 h-5" />
</button>

<!-- 表单标签 -->
<div class="space-y-2">
  <label for="search" class="block text-sm font-medium">搜索</label>
  <input type="search" id="search" class="w-full px-4 py-3 rounded-lg" />
</div>

<!-- Alt 文本 -->
<img src="/hero.jpg" alt="AI视频生成平台界面展示，包含小说创作和视频编辑工具" />

<!-- 跳过链接（键盘用户） -->
<a href="#main-content" class="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-cta focus:text-white focus:rounded-lg">
  跳转到主要内容
</a>
```

---

## 暗色模式

### 暗色模式最佳实践

| 规则 | 说明 |
|------|------|
| **对比度** | 确保文本和背景有足够对比度 |
| **玻璃卡片** | 使用 `bg-white/5` 或更高不透明度 |
| **文本可见性** | 使用 `#F8FAFC` (slate-50) 作为主文本色 |
| **次要文本** | 使用 `#a0a0b0` (slate-400) 作为次要文本 |
| **边框可见性** | 使用 `border-gray-200` 在浅色模式 |

### 暗色模式 CSS 变量

```css
/* Dark Mode (Default) */
:root {
  --color-bg-primary: #000000;
  --color-bg-secondary: #0a0a0f;
  --color-bg-tertiary: #1a1a24;
  --color-text-primary: #ffffff;
  --color-text-secondary: #a0a0b0;
  --color-border: #2a2a3a;
}

/* Light Mode */
.light {
  --color-bg-primary: #ffffff;
  --color-bg-secondary: #f8fafc;
  --color-bg-tertiary: #f1f5f9;
  --color-text-primary: #0f172a;
  --color-text-secondary: #475569;
  --color-border: #e2e8f0;
}
```

---

## 性能优化

### 图片优化

| 规则 | 说明 |
|------|------|
| **格式** | 优先使用 WebP，回退到 JPEG |
| **懒加载** | 使用 `loading="lazy"` |
| **响应式** | 使用 `srcset` 提供多尺寸 |
| **占位空间** | 使用 `aspect-ratio` 避免布局偏移 |

### 字体优化

```css
/* 字体加载优化 */
@font-face {
  font-family: 'Plus Jakarta Sans';
  font-display: swap; /* 避免不可见文本闪烁 */
  src: url('/fonts/plus-jakarta-sans.woff2') format('woff2');
}
```

### 减少动画（无障碍）

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 交付前检查清单

### 视觉质量

- [ ] 无表情符号作为图标（使用 SVG: Heroicons/Lucide）
- [ ] 所有图标来自一致的图标集
- [ ] 品牌标志正确（从 Simple Icons 验证）
- [ ] 悬停状态不会导致布局偏移
- [ ] 直接使用主题颜色（`bg-primary`）而非 `var()` 包装

### 交互

- [ ] 所有可点击元素有 `cursor-pointer`
- [ ] 悬停状态提供清晰的视觉反馈
- [ ] 过渡流畅（150-300ms）
- [ ] 键盘导航可见焦点状态

### 明暗模式

- [ ] 浅色模式文本有足够对比度（最小 4.5:1）
- [ ] 玻璃/透明元素在浅色模式可见
- [ ] 两种模式下边框都可见
- [ ] 交付前测试两种模式

### 布局

- [ ] 浮动元素与边缘有适当间距
- [ ] 内容不会隐藏在固定导航栏后
- [ ] 响应式: 375px, 768px, 1024px, 1440px
- [ ] 移动端无横向滚动

### 可访问性

- [ ] 所有图像有 alt 文本
- [ ] 表单输入有标签
- [ ] 颜色不是唯一指示器
- [ ] 尊重 `prefers-reduced-motion`

---

## 附录

### 常用图标库

- **Heroicons**: https://heroicons.com/
- **Lucide**: https://lucide.dev/
- **Simple Icons**: https://simpleicons.org/ (品牌图标)

### 设计工具

- **Figma**: UI 设计和原型
- **Storybook**: 组件文档和测试
- **Chrome DevTools**: 响应式测试和性能分析

### 参考资料

- [Tailwind CSS 文档](https://tailwindcss.com/docs)
- [Web Content Accessibility Guidelines (WCAG)](https://www.w3.org/WAI/WCAG21/quickref/)
- [Material Design 设计原则](https://material.io/design)

---

**文档版本**: 1.0.0
**最后更新**: 2026-01-26
**维护者**: StoryForge AI Team
