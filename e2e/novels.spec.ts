import { test, expect } from '@playwright/test';

test.describe('Novels Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/novels');
  });

  test('should display novels page title', async ({ page }) => {
    await expect(page.getByText('小说管理')).toBeVisible();
  });

  test('should display create novel button', async ({ page }) => {
    const createButton = page.getByRole('link', { name: /创建新小说/ });
    await expect(createButton).toBeVisible();
  });

  test('should navigate to new novel page when clicking create button', async ({ page }) => {
    const createButton = page.getByRole('link', { name: /创建新小说/ });
    await createButton.click();

    await expect(page).toHaveURL(/\/dashboard\/novels\/new/);
  });

  test('should have correct page title', async ({ page }) => {
    await expect(page).toHaveTitle(/控制台/);
  });

  test('should be responsive on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    await expect(page.getByText('小说管理')).toBeVisible();
    await expect(page.getByRole('link', { name: /创建新小说/ })).toBeVisible();
  });
});

test.describe('New Novel Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/novels/new');
  });

  test('should display new novel form', async ({ page }) => {
    await expect(page.getByPlaceholder(/为您的小说起一个吸引人的名字/)).toBeVisible();
    await expect(page.getByPlaceholder(/简短的副标题/)).toBeVisible();
    await expect(page.getByPlaceholder(/简要描述小说的主要内容/)).toBeVisible();
    await expect(page.getByPlaceholder(/例如：一个现代程序员穿越到古代/)).toBeVisible();
  });

  test('should display genre selector', async ({ page }) => {
    await expect(page.getByText('小说类型')).toBeVisible();
    await expect(page.getByText('玄幻')).toBeVisible();
  });

  test('should display style selector', async ({ page }) => {
    await expect(page.getByText('写作风格')).toBeVisible();
    await expect(page.getByText('轻松幽默')).toBeVisible();
  });

  test('should display chapter count input', async ({ page }) => {
    await expect(page.getByText('计划章节数')).toBeVisible();
    await expect(page.getByText('章')).toBeVisible();
  });

  test('should display create button', async ({ page }) => {
    const createButton = page.getByRole('button', { name: /开始创作/ });
    await expect(createButton).toBeVisible();
  });

  test('should display back button', async ({ page }) => {
    const backButton = page.getByRole('button', { name: /返回/ });
    await expect(backButton).toBeVisible();
  });

  test('should navigate to novels page when clicking back', async ({ page }) => {
    const backButton = page.getByRole('button', { name: /返回/ });
    await backButton.click();

    await expect(page).toHaveURL(/\/dashboard\/novels/);
  });

  test('should validate required fields', async ({ page }) => {
    await page.getByRole('button', { name: /开始创作/ }).click();

    await expect(page.getByText('标题不能为空')).toBeVisible();
  });

  test('should fill and submit form with valid data', async ({ page }) => {
    await page.getByPlaceholder(/为您的小说起一个吸引人的名字/).fill('测试小说');
    await page.getByPlaceholder(/简短的副标题/).fill('这是一个测试');
    await page
      .getByPlaceholder(/例如：一个现代程序员穿越到古代/)
      .fill('测试创意想法，至少10个字符');
    await page.getByRole('button', { name: /开始创作/ }).click();

    await page.waitForURL(/\/dashboard\/novels\//, { timeout: 30000 });
    await expect(page).toHaveURL(/\/dashboard\/novels\/[a-z0-9-]+/);
  });

  test('should have correct page title', async ({ page }) => {
    await expect(page).toHaveTitle(/创建新小说/);
  });
});
