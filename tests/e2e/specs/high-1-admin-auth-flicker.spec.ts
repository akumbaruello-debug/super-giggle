import { test, expect } from '@playwright/test';
import { LoginPage } from '../page-objects/login.page';
import { testUsers, getTestUser } from '../fixtures/test-users';
import { createTestUser, deleteTestUsersByEmails } from '../helpers/database.helper';

const ADMIN_ROUTES = [
  '/admin/dashboard',
  '/admin/users',
  '/admin/tickets',
];

// Admin-only DOM text that would indicate an unauthorized render of admin content.
const ADMIN_ONLY_MARKERS = [
  'Admin Dashboard',          // admin dashboard page heading
  'User Management',          // admin users page heading
  'Ticket Management',        // admin tickets page heading
  'Admin Panel',              // admin sidebar brand
  'Invite User',              // admin-only action button
  'Admin Access',             // admin sidebar badge
];

// Admin-only API endpoints that should never return 200 to a non-admin.
const ADMIN_ONLY_APIS = [
  '/api/admin/dashboard/stats',
  '/api/admin/dashboard/charts',
  '/api/admin/dashboard/recent',
];

test.describe('HIGH-1 — Admin auth flicker (pre-auth UI/data exposure)', () => {
  let loginPage: LoginPage;

  test.beforeAll(async () => {
    await createTestUser(getTestUser('admin'));
    await createTestUser(getTestUser('regularUser'));
  });

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
  });

  test.afterAll(async () => {
    await deleteTestUsersByEmails(Object.values(testUsers).map(u => u.email));
  });

  for (const route of ADMIN_ROUTES) {
    test(`UNAUTHENTICATED: direct to ${route} — raw server response must be a redirect (no admin HTML leak)`, async ({ page, context, request }) => {
      // 1) Ask the server directly, WITHOUT following redirects, to see the
      //    true first-byte status for an unauthenticated caller.
      const raw = await request.get(route, { maxRedirects: 0 });
      const rawStatus = raw.status();
      const rawBody = (await raw.text()).slice(0, 400);

      // A protected admin route MUST NOT serve 200 OK with admin HTML.
      expect(
        rawStatus,
        `Unauthenticated GET ${route} returned HTTP ${rawStatus}. Expected a 3xx redirect; body: ${rawBody}`,
      ).toBeGreaterThanOrEqual(300);
      expect(rawStatus).toBeLessThan(400);

      // Even if a 2xx/200 were returned, the body must not carry admin-only markers.
      if (rawStatus !== 307 && rawStatus !== 302 && rawStatus !== 301) {
        const bodyLower = rawBody.toLowerCase();
        for (const marker of ADMIN_ONLY_MARKERS) {
          expect(bodyLower, `Admin-only marker "${marker}" leaked in raw response body to unauthenticated user`).not.toContain(marker.toLowerCase());
        }
      }

      // 2) Full browser navigation: capture DOM paints during the redirect window.
      const paints: string[] = [];
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      const firstBody = await page.evaluate(() => document.body.innerText || '').catch(() => '');
      if (firstBody) paints.push(firstBody);

      for (let i = 0; i < 8; i++) {
        await page.waitForTimeout(300);
        const body = await page.evaluate(() => document.body.innerText || '').catch(() => '');
        if (body) paints.push(body);
      }

      // Final landing must not be an /admin route.
      await page.waitForTimeout(500);
      const finalUrl = page.url();
      expect(finalUrl, `Unauthenticated user must not land on ${route}`).not.toContain('/admin');

      // No paint may contain admin-only markers.
      for (const paint of paints) {
        for (const marker of ADMIN_ONLY_MARKERS) {
          expect(paint, `Admin-only marker "${marker}" flickered into DOM before redirect resolved`).not.toContain(marker);
        }
      }

      await context.clearCookies();
    });

    test(`AUTHENTICATED REGULAR USER: direct to ${route} — raw server response must be a redirect (no admin HTML leak)`, async ({ page, context, request }) => {
      const regularUser = getTestUser('regularUser');
      await loginPage.loginWithTestUser(regularUser);

      const raw = await request.get(route, { maxRedirects: 0 });
      const rawStatus = raw.status();
      const rawBody = (await raw.text()).slice(0, 400);

      expect(
        rawStatus,
        `Regular USER GET ${route} returned HTTP ${rawStatus}. Expected a 3xx redirect; body: ${rawBody}`,
      ).toBeGreaterThanOrEqual(300);
      expect(rawStatus).toBeLessThan(400);

      if (rawStatus !== 307 && rawStatus !== 302 && rawStatus !== 301) {
        const bodyLower = rawBody.toLowerCase();
        for (const marker of ADMIN_ONLY_MARKERS) {
          expect(bodyLower, `Admin-only marker "${marker}" leaked to regular USER`).not.toContain(marker.toLowerCase());
        }
      }

      // Browser navigation + paint capture.
      const paints: string[] = [];
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      const firstBody = await page.evaluate(() => document.body.innerText || '').catch(() => '');
      if (firstBody) paints.push(firstBody);
      for (let i = 0; i < 8; i++) {
        await page.waitForTimeout(300);
        const body = await page.evaluate(() => document.body.innerText || '').catch(() => '');
        if (body) paints.push(body);
      }

      await page.waitForTimeout(500);
      const finalUrl = page.url();
      expect(finalUrl, `Regular USER must not land on ${route}`).not.toContain('/admin');

      for (const paint of paints) {
        for (const marker of ADMIN_ONLY_MARKERS) {
          expect(paint, `Admin-only marker "${marker}" flickered into DOM for regular USER`).not.toContain(marker);
        }
      }

      const sidebarVisible = await page.locator('text=Admin Panel').isVisible().catch(() => false);
      expect(sidebarVisible, 'Admin Panel sidebar must not be visible to regular USER').toBe(false);

      await page.goto('/logout');
      await context.clearCookies();
    });

    test(`AUTHENTICATED ADMIN: legitimate access to ${route} still works`, async ({ page }) => {
      const adminUser = getTestUser('admin');
      await loginPage.loginWithTestUser(adminUser);

      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1500);

      const finalUrl = page.url();
      expect(finalUrl).toContain('/admin');
      expect(finalUrl).not.toContain('/login');
    });
  }

  test('UNAUTHENTICATED: admin-only API endpoints refuse without auth', async ({ request }) => {
    for (const endpoint of ADMIN_ONLY_APIS) {
      const res = await request.get(endpoint, { maxRedirects: 0 });
      expect(
        res.status(),
        `${endpoint} must reject unauthenticated callers (got ${res.status()})`,
      ).toBeGreaterThanOrEqual(400); // 401 or 403
      const body = await res.text();
      expect(body.toLowerCase()).not.toContain('totalusers');
      expect(body.toLowerCase()).not.toContain('latestusers');
    }
  });
});
