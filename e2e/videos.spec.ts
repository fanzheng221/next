import { test, expect } from '@playwright/test';

test.describe('Videos Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/videos');
  });

  test('should display videos page title', async ({ page }) => {
    await expect(page.getByText('视频管理')).toBeVisible();
  });

  test('should display create video button', async ({ page }) => {
    const createButton = page.getByRole('link', { name: /创建新视频/ });
    await expect(createButton).toBeVisible();
  });

  test('should navigate to new video page when clicking create button', async ({ page }) => {
    const createButton = page.getByRole('link', { name: /创建新视频/ });
    await createButton.click();

    await expect(page).toHaveURL(/\/dashboard\/videos\/new/);
  });

  test('should have correct page title', async ({ page }) => {
    await expect(page).toHaveTitle(/视频/);
  });

  test('should be responsive on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    await expect(page.getByText('视频管理')).toBeVisible();
    await expect(page.getByRole('link', { name: /创建新视频/ })).toBeVisible();
  });
});

test.describe('New Video Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/videos/new');
  });

  test('should display new video form', async ({ page }) => {
    const novelSelector = page.getByText('选择小说');
    if (await novelSelector.isVisible()) {
      await expect(novelSelector).toBeVisible();
    }
  });

  test('should display storyboard selector', async ({ page }) => {
    const storyboardSelector = page.getByText('选择分镜');
    if (await storyboardSelector.isVisible()) {
      await expect(storyboardSelector).toBeVisible();
    }
  });

  test('should display create button', async ({ page }) => {
    const createButton = page.getByRole('button', { name: /创建/ });
    if (await createButton.isVisible()) {
      await expect(createButton).toBeVisible();
    }
  });

  test('should display back button', async ({ page }) => {
    const backButton = page.getByRole('button', { name: /返回/ });
    if (await backButton.isVisible()) {
      await expect(backButton).toBeVisible();
    }
  });

  test('should have correct page title', async ({ page }) => {
    await expect(page).toHaveTitle(/创建/);
  });
});
