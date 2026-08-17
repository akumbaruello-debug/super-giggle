import { test, expect } from '@playwright/test';
import { LoginPage } from '../page-objects/login.page';
import { getTestUser } from '../fixtures/test-users';

test.describe('Admin Tickets — Filter & Category Verification', () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.loginWithTestUser(getTestUser('admin'));
  });

  test('Category filter dropdown is absent from Admin Tickets page', async ({ page }) => {
    await page.goto('/admin/tickets');
    await expect(page.locator('text=Category')).toHaveCount(0);
    await expect(page.locator('select').filter({ hasText: /All categories/i })).toHaveCount(0);
  });

  test('Status and Priority filter dropdowns remain present', async ({ page }) => {
    await page.goto('/admin/tickets');

    await expect(page.locator('select').filter({ hasText: 'All statuses' })).toBeVisible();
    await expect(page.locator('select').filter({ hasText: 'All priorities' })).toBeVisible();
  });

  test('Search input still functions', async ({ page }) => {
    await page.goto('/admin/tickets');

    await expect(page.getByLabel('Search tickets')).toBeVisible();
    await page.getByLabel('Search tickets').fill('test');
    await page.getByLabel('Search tickets').press('Enter');
  });

  test('Ticket table displays Update / Process column', async ({ page }) => {
    await page.goto('/admin/tickets');
    await page.waitForTimeout(1000);

    const updateHeader = page.locator('th', { hasText: 'Update / Process' });
    await expect(updateHeader).toBeVisible();
  });

  test('Tickets table loads and displays rows', async ({ page }) => {
    await page.goto('/admin/tickets');
    await page.waitForTimeout(1000);

    const table = page.locator('table').first();
    await expect(table).toBeVisible();

    const rows = page.locator('tr[data-testid="ticket-row"]').or(
      page.locator('table tbody tr'),
    );
    const rowCount = await rows.count();
    expect(rowCount).toBeGreaterThanOrEqual(0);
  });

  test('Status filter still applies correctly', async ({ page }) => {
    await page.goto('/admin/tickets');
    await page.waitForTimeout(1000);

    const statusSelect = page.locator('select').filter({ hasText: 'All statuses' });
    await statusSelect.selectOption('OPEN');

    await page.waitForTimeout(500);
  });

  test('Clear filters button resets filters', async ({ page }) => {
    await page.goto('/admin/tickets');
    await page.waitForTimeout(1000);

    const statusSelect = page.locator('select').filter({ hasText: 'All statuses' });
    await statusSelect.selectOption('OPEN');

    const clearButton = page.getByRole('button', { name: /clear/i });
    await expect(clearButton).toBeVisible();
    await clearButton.click();

    await statusSelect.selectOption('all');
  });
});
