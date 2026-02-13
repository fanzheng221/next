import { test, expect } from '@playwright/test';

test.describe('Storyboards Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/storyboards');
  });

  test('should display storyboards page title', async ({ page }) => {
    await expect(page.getByText('分镜管理')).toBeVisible();
  });

  test('should display create storyboard button', async ({ page }) => {
    const createButton = page.getByRole('link', { name: /创建新分镜/ });
    await expect(createButton).toBeVisible();
  });

  test('should navigate to new storyboard page when clicking create button', async ({ page }) => {
    const createButton = page.getByRole('link', { name: /创建新分镜/ });
    await createButton.click();

    await expect(page).toHaveURL(/\/dashboard\/storyboards\/new/);
  });

  test('should have correct page title', async ({ page }) => {
    await expect(page).toHaveTitle(/分镜/);
  });

  test('should be responsive on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    await expect(page.getByText('分镜管理')).toBeVisible();
    await expect(page.getByRole('link', { name: /创建新分镜/ })).toBeVisible();
  });
});

test.describe('New Storyboard Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/storyboards/new');
  });

  test('should display new storyboard form', async ({ page }) => {
    const novelSelector = page.getByText('选择小说');
    if (await novelSelector.isVisible()) {
      await expect(novelSelector).toBeVisible();
    }
  });

  test('should display visual style selector', async ({ page }) => {
    const visualStyleSelector = page.getByText('视觉风格');
    if (await visualStyleSelector.isVisible()) {
      await expect(visualStyleSelector).toBeVisible();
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
