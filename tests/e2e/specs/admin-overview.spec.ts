import { test, expect } from '@playwright/test';
import { LoginPage } from '../page-objects/login.page';
import { getTestUser } from '../fixtures/test-users';
import { createTestUser, deleteTestUserByEmail } from '../helpers/database.helper';

test.describe('Admin Overview E2E', () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.loginWithTestUser(getTestUser('admin'));
  });

  test('should navigate to Admin Overview dashboard', async ({ page }) => {
    await page.goto('/admin/dashboard');
    await page.waitForURL('/admin/dashboard');

    await expect(page.locator('h1')).toContainText('Admin overview');
  });

  test('should display KPI stat cards', async ({ page }) => {
    await page.goto('/admin/dashboard');

    const kpiCards = page.locator('div.grid.grid-cols-2');
    await expect(kpiCards).toContainText('Total Tickets');
    await expect(kpiCards).toContainText('Open Tickets');
    await expect(kpiCards).toContainText('In Progress');
    await expect(kpiCards).toContainText('Resolved');
    await expect(kpiCards).toContainText('Total Users');
    await expect(kpiCards).toContainText('Active Users');
    await expect(kpiCards).toContainText('Banned Users');
  });

  test('should show ticket analytics charts section', async ({ page }) => {
    await page.goto('/admin/dashboard');

    await expect(page.getByText('Ticket analytics').first()).toBeVisible();
    await expect(page.getByText('Tickets by status').first()).toBeVisible();
    await expect(page.getByText('Tickets by category')).toHaveCount(0);
    await expect(page.getByText('Tickets by division').first()).toBeVisible();
    await expect(page.getByText('Monthly ticket trend').first()).toBeVisible();
  });

  test('should show recent tickets section with view all link', async ({ page }) => {
    await page.goto('/admin/dashboard');

    await expect(page.getByText('Latest ticket activity').first()).toBeVisible();
    await expect(
      page.locator('a[href="/admin/tickets"]').last(),
    ).toBeVisible();
  });

  test('should show user overview section with manage link', async ({ page }) => {
    await page.goto('/admin/dashboard');

    await expect(page.getByText('User overview').first()).toBeVisible();
    await expect(
      page.locator('a[href="/admin/users"]').last(),
    ).toBeVisible();
  });

  test('should show quick actions section', async ({ page }) => {
    await page.goto('/admin/dashboard');

    await expect(page.getByText('Quick actions').first()).toBeVisible();
  });

  test('should navigate to admin tickets from quick action', async ({ page }) => {
    await page.goto('/admin/dashboard');

    await page.locator('a[href="/admin/tickets"]').last().click();
    await page.waitForURL('/admin/tickets');
  });

  test('should navigate to admin users from quick action', async ({ page }) => {
    await page.goto('/admin/dashboard');

    await page.locator('a[href="/admin/users"]').last().click();
    await page.waitForURL('/admin/users');
  });

  test('should prevent regular user from accessing admin dashboard', async ({ page }) => {
    const regularUser = getTestUser('regularUser');
    await createTestUser(regularUser);
    await loginPage.login(regularUser.email, regularUser.password);
    await page.waitForTimeout(1000);

    await page.goto('/admin/dashboard');
    await page.waitForTimeout(1000);

    const currentUrl = page.url();
    expect(currentUrl).not.toContain('/admin/dashboard');

    await deleteTestUserByEmail(regularUser.email);
  });

  test('should render admin overview on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/admin/dashboard');
    await page.waitForURL('/admin/dashboard');

    await expect(page.locator('h1')).toContainText('Admin overview');
  });

  test('should render admin overview on tablet viewport', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/admin/dashboard');

    await expect(page.locator('h1')).toContainText('Admin overview');
  });
});
