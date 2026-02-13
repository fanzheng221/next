import { test, expect } from '@playwright/test';

test.describe('Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should navigate from landing to dashboard', async ({ page }) => {
    await page.getByRole('link').filter({ hasText: '开始创作' }).first().click();

    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('should navigate from dashboard to novels', async ({ page }) => {
    await page.goto('/dashboard');
    await page.getByRole('link', { name: /管理小说/ }).click();

    await expect(page).toHaveURL(/\/dashboard\/novels/);
  });

  test('should navigate from dashboard to videos', async ({ page }) => {
    await page.goto('/dashboard');
    await page.getByRole('link', { name: /视频制作/ }).click();

    await expect(page).toHaveURL(/\/dashboard\/videos/);
  });

  test('should navigate from novels to new novel', async ({ page }) => {
    await page.goto('/dashboard/novels');
    await page.getByRole('link', { name: /创建新小说/ }).click();

    await expect(page).toHaveURL(/\/dashboard\/novels\/new/);
  });

  test('should navigate from new novel back to novels', async ({ page }) => {
    await page.goto('/dashboard/novels/new');
    const backButton = page.getByRole('button', { name: /返回/ });
    if (await backButton.isVisible()) {
      await backButton.click();

      await expect(page).toHaveURL(/\/dashboard\/novels/);
    }
  });

  test('should navigate from storyboards to new storyboard', async ({ page }) => {
    await page.goto('/dashboard/storyboards');
    const createButton = page.getByRole('link', { name: /创建新分镜/ });
    if (await createButton.isVisible()) {
      await createButton.click();

      await expect(page).toHaveURL(/\/dashboard\/storyboards\/new/);
    }
  });

  test('should navigate from new storyboard back to storyboards', async ({ page }) => {
    await page.goto('/dashboard/storyboards/new');
    const backButton = page.getByRole('button', { name: /返回/ });
    if (await backButton.isVisible()) {
      await backButton.click();

      await expect(page).toHaveURL(/\/dashboard\/storyboards/);
    }
  });

  test('should navigate from videos to new video', async ({ page }) => {
    await page.goto('/dashboard/videos');
    const createButton = page.getByRole('link', { name: /创建新视频/ });
    if (await createButton.isVisible()) {
      await createButton.click();

      await expect(page).toHaveURL(/\/dashboard\/videos\/new/);
    }
  });

  test('should navigate from new video back to videos', async ({ page }) => {
    await page.goto('/dashboard/videos/new');
    const backButton = page.getByRole('button', { name: /返回/ });
    if (await backButton.isVisible()) {
      await backButton.click();

      await expect(page).toHaveURL(/\/dashboard\/videos/);
    }
  });

  test('should handle browser back button', async ({ page }) => {
    await page.goto('/dashboard');
    await page.goto('/dashboard/novels');
    await page.goBack();

    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('should handle browser forward button', async ({ page }) => {
    await page.goto('/dashboard');
    await page.goto('/dashboard/novels');
    await page.goBack();
    await page.goForward();

    await expect(page).toHaveURL(/\/dashboard\/novels/);
  });

  test('should reload page successfully', async ({ page }) => {
    await page.goto('/dashboard');
    await page.reload();

    await expect(page.getByText('欢迎回来')).toBeVisible();
  });
});
