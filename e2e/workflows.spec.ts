import { test, expect } from '@playwright/test';

test.describe('Workflows List Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/workflows');
  });

  test('should display workflows page title', async ({ page }) => {
    await expect(page.getByText('工作流历史')).toBeVisible();
  });

  test('should display workflow list description', async ({ page }) => {
    await expect(page.getByText('查看和管理所有工作流执行记录')).toBeVisible();
  });

  test('should have correct page title', async ({ page }) => {
    await expect(page).toHaveTitle(/控制台/);
  });

  test('should be responsive on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    await expect(page.getByText('工作流历史')).toBeVisible();
  });

  test('should display empty state when no workflows', async ({ page }) => {
    const emptyState = page.getByText('暂无工作流记录');
    if (await emptyState.isVisible()) {
      await expect(emptyState).toBeVisible();
      await expect(page.getByText('创建第一个工作流')).toBeVisible();
    }
  });

  test('should display refresh and create buttons', async ({ page }) => {
    const refreshButton = page.getByText('刷新');
    const createButton = page.getByText('新建工作流');

    await expect(refreshButton.first()).toBeVisible();
    await expect(createButton.first()).toBeVisible();
  });
});

test.describe('Single Workflow Execution Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/workflow');
  });

  test('should display workflow page', async ({ page }) => {
    await expect(page.getByText('AI自动化工作流')).toBeVisible();
  });

  test('should be responsive on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    await expect(page.getByText('AI自动化工作流')).toBeVisible();
  });
});
