import { test, expect } from '@playwright/test';

test.describe('Landing Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should display hero section with correct content', async ({ page }) => {
    await expect(page.getByText('从创意到成品')).toBeVisible();
    await expect(page.getByText('一站式 AI 视频生成平台')).toBeVisible();
    await expect(page.getByText('让您的创意故事瞬间变成精彩视频')).toBeVisible();
  });

  test('should display feature cards with correct content', async ({ page }) => {
    await expect(page.getByText('AI 小说生成')).toBeVisible();
    await expect(page.getByText('智能分镜')).toBeVisible();
    await expect(page.getByText('视频合成')).toBeVisible();
    await expect(page.getByText('智谱AI GLM-4 驱动，一键生成原创小说内容')).toBeVisible();
    await expect(page.getByText('Gemini Flash 自动分析场景，规划镜头')).toBeVisible();
    await expect(page.getByText('Edge TTS语音 + Gemini图像 + FFmpeg渲染')).toBeVisible();
  });

  test('should display workflow steps', async ({ page }) => {
    await expect(page.getByText('创作流程')).toBeVisible();
    await expect(page.getByText('四个步骤，从创意到成品')).toBeVisible();
    await expect(page.getByText('输入创意')).toBeVisible();
    await expect(page.getByText('生成小说')).toBeVisible();
    await expect(page.getByText('制作分镜')).toBeVisible();
    await expect(page.getByText('导出视频')).toBeVisible();
  });

  test('should navigate to dashboard when clicking start button', async ({ page }) => {
    const startButton = page.getByRole('button', { name: /开始创作/ }).first();
    await startButton.click();

    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('should navigate to novels page when clicking examples button', async ({ page }) => {
    const examplesButton = page.getByRole('button', { name: /查看示例/ });
    await examplesButton.click();

    await expect(page).toHaveURL(/\/dashboard\/novels/);
  });

  test('should navigate to dashboard when clicking free start button', async ({ page }) => {
    const freeStartButton = page.getByRole('button', { name: /免费开始创作/ });
    await freeStartButton.click();

    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('should display StoryForge AI branding', async ({ page }) => {
    await expect(page.getByText('STORYFORGE AI')).toBeVisible();
    await expect(page.getByText('AI 驱动的一站式视频创作平台')).toBeVisible();
    await expect(page.getByText('BETA')).toBeVisible();
  });

  test('should display footer', async ({ page }) => {
    await expect(page.getByText('© 2026 StoryForge AI. All rights reserved.')).toBeVisible();
  });

  test('should have correct page title', async ({ page }) => {
    await expect(page).toHaveTitle(/StoryForge AI/);
  });

  test('should be responsive on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    await expect(page.getByText('一站式 AI 视频生成平台')).toBeVisible();
    await expect(page.getByText('AI 小说生成')).toBeVisible();
    await expect(page.locator('a').filter({ hasText: '开始创作' })).toBeVisible();
  });
});
