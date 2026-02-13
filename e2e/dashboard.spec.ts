import { test, expect } from '@playwright/test';

test.describe('Dashboard Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard');
  });

  test('should display welcome message', async ({ page }) => {
    await expect(page.getByText('欢迎回来')).toBeVisible();
    await expect(page.getByText('准备好开始新的创作了吗？')).toBeVisible();
  });

  test('should display stats cards', async ({ page }) => {
    await expect(page.getByText('小说项目')).toBeVisible();
    await expect(page.getByText('视频作品')).toBeVisible();
    await expect(page.getByText('总项目数')).toBeVisible();
  });

  test('should display quick action cards', async ({ page }) => {
    await expect(page.getByText('快速开始')).toBeVisible();
    await expect(page.getByText('创建新小说')).toBeVisible();
    await expect(page.getByText('管理小说')).toBeVisible();
    await expect(page.getByText('视频制作')).toBeVisible();
  });

  test('should navigate to new novel page when clicking create novel button', async ({ page }) => {
    const createNovelButton = page.getByRole('link', { name: /新建项目/ });
    await createNovelButton.click();

    await expect(page).toHaveURL(/\/dashboard\/novels\/new/);
  });

  test('should navigate to new novel page when clicking create novel quick action', async ({
    page,
  }) => {
    const quickActionCard = page.getByRole('link', { name: /创建新小说/ });
    await quickActionCard.click();

    await expect(page).toHaveURL(/\/dashboard\/novels\/new/);
  });

  test('should navigate to novels page when clicking manage novels quick action', async ({
    page,
  }) => {
    const manageNovelsCard = page.getByRole('link', { name: /管理小说/ });
    await manageNovelsCard.click();

    await expect(page).toHaveURL(/\/dashboard\/novels/);
  });

  test('should navigate to videos page when clicking video production quick action', async ({
    page,
  }) => {
    const videoProductionCard = page.getByRole('link', { name: /视频制作/ });
    await videoProductionCard.click();

    await expect(page).toHaveURL(/\/dashboard\/videos/);
  });

  test('should display recent activity section', async ({ page }) => {
    await expect(page.getByText('最近活动')).toBeVisible();
  });

  test('should navigate to novels when clicking view all link', async ({ page }) => {
    const viewAllLink = page.getByRole('link', { name: /查看全部/ });
    await viewAllLink.click();

    await expect(page).toHaveURL(/\/dashboard\/novels/);
  });

  test('should display empty state when no projects exist', async ({ page }) => {
    const emptyState = page.getByText('开始您的第一个创作');
    if (await emptyState.isVisible()) {
      await expect(emptyState).toBeVisible();
      await expect(page.getByText('使用 AI 驱动的工具，将您的创意变成现实')).toBeVisible();
      await expect(page.getByRole('link', { name: /立即开始/ })).toBeVisible();
    }
  });

  test('should have correct page title', async ({ page }) => {
    await expect(page).toHaveTitle(/仪表盘/);
  });

  test('should be responsive on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    await expect(page.getByText('欢迎回来')).toBeVisible();
    await expect(page.getByText('小说项目')).toBeVisible();
    await expect(page.getByRole('link', { name: /新建项目/ })).toBeVisible();
  });
});
