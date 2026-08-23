import { test, expect } from '@playwright/test';
import { LoginPage } from '../page-objects/login.page';
import { getTestUser } from '../fixtures/test-users';

test.describe('Admin Overview Data Wiring', () => {
  test('KPI cards reflect real DB counts (not zeros) when DB has data', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.loginWithTestUser(getTestUser('admin'));
    await page.goto('/admin/dashboard');

    const card = page.locator('div').filter({ hasText: /^Total Tickets/ }).first();
    await expect(card).toBeVisible();
    const cardText = await card.textContent();
    expect(cardText).toBeTruthy();
    const match = cardText?.match(/Total Tickets\s*(\d+)/i);
    expect(match).not.toBeNull();
    expect(Number(match![1])).toBeGreaterThan(0);

    const userOverview = page.getByText('User overview').first();
    await expect(userOverview).toBeVisible();
    const userCard = page.locator('.card').filter({ hasText: 'User overview' }).first();
    await expect(userCard).toBeVisible();
    const userCardText = await userCard.textContent();
    // User overview shows "X total · Y active · Z banned"
    const userMatch = userCardText?.match(/(\d+)\s+total/i);
    expect(userMatch).not.toBeNull();
    expect(Number(userMatch![1])).toBeGreaterThan(0);
  });

  test('Recent Tickets section renders at least one ticket row when DB has tickets', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.loginWithTestUser(getTestUser('admin'));
    await page.goto('/admin/dashboard');

    await expect(page.getByText('Recent tickets')).toBeVisible();
    // RecentTicketsSection uses useMediaQuery hydration gate — wait for client render.
    await expect(page.locator('text=/^TCK-/').first()).toBeVisible({ timeout: 15000 });

    const emptyState = page.getByText('No recent tickets');
    const rows = page.locator('text=/^TCK-/');
    const rowCount = await rows.count();
    expect(rowCount).toBeGreaterThan(0);
    await expect(emptyState).toHaveCount(0);
  });

  test('Dashboard API charts endpoint returns real status counts with keys', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.loginWithTestUser(getTestUser('admin'));

    const charts = await page.request.get('/api/admin/dashboard/charts');
    expect(charts.ok()).toBeTruthy();
    const chartsBody = await charts.json();
    const statusData = chartsBody.data.ticketsByStatus;
    expect(statusData).toBeDefined();
    expect(Array.isArray(statusData)).toBeTruthy();

    const totalChartCount = statusData.reduce(
      (s: number, c: { count: number }) => s + c.count,
      0,
    );
    expect(totalChartCount).toBeGreaterThan(0);

    for (const entry of statusData) {
      expect(entry.key).toBeDefined();
      expect(entry.label).toBeDefined();
      expect(typeof entry.count).toBe('number');
    }

    const validKeys = ['OPEN', 'PROCESS', 'DONE', 'REJECTED'];
    for (const entry of statusData) {
      expect(validKeys).toContain(entry.key);
    }
  });

  test('Dashboard API charts endpoint returns division names (no UUIDs)', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.loginWithTestUser(getTestUser('admin'));

    const charts = await page.request.get('/api/admin/dashboard/charts');
    expect(charts.ok()).toBeTruthy();
    const chartsBody = await charts.json();
    const divisionData = chartsBody.data.ticketsByDivision;
    expect(divisionData).toBeDefined();

    const totalDivisionCount = divisionData.reduce(
      (s: number, c: { count: number }) => s + c.count,
      0,
    );
    expect(totalDivisionCount).toBeGreaterThanOrEqual(0);

    for (const entry of divisionData) {
      expect(entry.label).toBeDefined();
      expect(typeof entry.label).toBe('string');
      expect(entry.label).not.toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    }
  });

  test('Dashboard API charts endpoint returns continuous monthly trend', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.loginWithTestUser(getTestUser('admin'));

    const charts = await page.request.get('/api/admin/dashboard/charts');
    expect(charts.ok()).toBeTruthy();
    const chartsBody = await charts.json();
    const monthlyData = chartsBody.data.monthlyTrend;
    expect(monthlyData).toBeDefined();
    expect(Array.isArray(monthlyData)).toBeTruthy();
    expect(monthlyData.length).toBeGreaterThanOrEqual(6);

    const months = monthlyData.map((d: { month: string }) => d.month);
    const sorted = [...months].sort();
    expect(months).toEqual(sorted);

    for (const entry of monthlyData) {
      expect(entry.month).toBeDefined();
      expect(typeof entry.count).toBe('number');
      expect(entry.count).toBeGreaterThanOrEqual(0);
    }
  });

  test('Dashboard API charts endpoint does not return category analytics', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.loginWithTestUser(getTestUser('admin'));

    const charts = await page.request.get('/api/admin/dashboard/charts');
    expect(charts.ok()).toBeTruthy();
    const chartsBody = await charts.json();
    expect(chartsBody.data.ticketsByCategory).toBeUndefined();
  });

  test('Dashboard API endpoints return real data for admin (browser session)', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.loginWithTestUser(getTestUser('admin'));

    const stats = await page.request.get('/api/admin/dashboard/stats');
    expect(stats.ok()).toBeTruthy();
    const statsBody = await stats.json();
    expect(statsBody.data.totalUsers).toBeGreaterThan(0);
    expect(
      statsBody.data.openTickets +
        statsBody.data.closedTickets +
        statsBody.data.inProgressTickets,
    ).toBeGreaterThan(0);

    const recent = await page.request.get('/api/admin/dashboard/recent');
    expect(recent.ok()).toBeTruthy();
    const recentBody = await recent.json();
    expect(recentBody.data.latestTickets.length).toBeGreaterThan(0);

    const charts = await page.request.get('/api/admin/dashboard/charts');
    expect(charts.ok()).toBeTruthy();
    const chartsBody = await charts.json();
    const totalChartCount = chartsBody.data.ticketsByStatus.reduce(
      (s: number, c: { count: number }) => s + c.count,
      0,
    );
    expect(totalChartCount).toBeGreaterThan(0);
  });

  test('Dashboard API endpoints return 401/403 for non-admin', async ({ request }) => {
    const stats = await request.get('/api/admin/dashboard/stats');
    expect([401, 403]).toContain(stats.status());
  });
});
