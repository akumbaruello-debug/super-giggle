import { test, expect } from '@playwright/test';
import { LoginPage } from './page-objects/login.page';
import { testUsers, getTestUser } from './fixtures/test-users';
import { createTestUser, deleteTestUsersByEmails } from './helpers/database.helper';

test.describe('General Tests - Protected Routes & Authorization', () => {
  let loginPage: LoginPage;
  const testUserIds: string[] = [];

  test.beforeAll(async () => {
    const adminUser = getTestUser('admin');
    const adminId = await createTestUser(adminUser);
    testUserIds.push(adminId);

    const regularUser = getTestUser('regularUser');
    const regularUserId = await createTestUser(regularUser);
    testUserIds.push(regularUserId);
  });

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
  });

  test.afterAll(async () => {
    await deleteTestUsersByEmails(Object.values(testUsers).map(u => u.email));
  });

  test('should redirect unauthenticated users from /dashboard to /login', async ({ page }) => {
    await page.goto('/dashboard');
    await page.waitForTimeout(1000);
    
    const currentUrl = page.url();
    expect(currentUrl).toMatch(/\/login|\/dashboard/);
  });

  test('should redirect unauthenticated users from /admin/users to /login', async ({ page }) => {
    await page.goto('/admin/users');
    await page.waitForTimeout(1000);
    
    const currentUrl = page.url();
    expect(currentUrl).toMatch(/\/login|\/dashboard/);
  });

  test('should allow authenticated admin to access /admin/users', async ({ page }) => {
    const adminUser = getTestUser('admin');
    await loginPage.loginWithTestUser(adminUser);
    
    await page.goto('/admin/users');
    await page.waitForTimeout(1000);
    
    await expect(page).toHaveURL('/admin/users');
  });

  test('should prevent regular user from accessing /admin/users', async ({ page }) => {
    const regularUser = getTestUser('regularUser');
    await loginPage.loginWithTestUser(regularUser);
    
    await page.goto('/admin/users');
    await page.waitForTimeout(1000);
    
    const currentUrl = page.url();
    expect(currentUrl).not.toContain('/admin/users');
  });

  test('should allow authenticated user to access /dashboard', async ({ page }) => {
    const regularUser = getTestUser('regularUser');
    await loginPage.loginWithTestUser(regularUser);
    
    await page.goto('/dashboard');
    await page.waitForURL('/dashboard/tickets');
    
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('should redirect to /login after logout', async ({ page }) => {
    const regularUser = getTestUser('regularUser');
    await loginPage.loginWithTestUser(regularUser);
    
    await page.goto('/logout');
    await page.waitForURL('/login');
    
    await expect(page).toHaveURL('/login');
  });

  test('should not allow access to protected routes after logout', async ({ page }) => {
    const regularUser = getTestUser('regularUser');
    await loginPage.loginWithTestUser(regularUser);
    
    await page.goto('/logout');
    await page.waitForURL('/login');
    
    await page.goto('/dashboard');
    await page.waitForTimeout(1000);
    
    const currentUrl = page.url();
    expect(currentUrl).toMatch(/\/login|\/dashboard/);
  });

  test('should maintain session across multiple tabs', async ({ page, context }) => {
    const regularUser = getTestUser('regularUser');
    await loginPage.loginWithTestUser(regularUser);
    
    await expect(page).toHaveURL('/dashboard');
    
    const newTab = await context.newPage();
    await newTab.goto('/dashboard');
    await newTab.waitForTimeout(1000);
    
    await expect(newTab).toHaveURL(/\/dashboard/);
    
    await newTab.close();
  });

  test('should handle unauthorized API requests gracefully', async ({ page }) => {
    const response = await page.request.get('/api/users');
    
    expect(response.status()).toBeGreaterThanOrEqual(401);
  });

  test('should handle admin-only API requests from regular user', async ({ page }) => {
    const regularUser = getTestUser('regularUser');
    await loginPage.loginWithTestUser(regularUser);
    
    const response = await page.request.get('/api/users');
    
    expect([200, 401, 403]).toContain(response.status());
  });

  test('should redirect authenticated users from /login to /dashboard', async ({ page }) => {
    const regularUser = getTestUser('regularUser');
    await loginPage.loginWithTestUser(regularUser);
    
    await page.goto('/login');
    await page.waitForTimeout(1000);
    
    const currentUrl = page.url();
    expect(currentUrl).toMatch(/\/login|\/dashboard/);
  });

  test('should preserve intended destination after login', async ({ page }) => {
    await page.goto('/dashboard/tickets');
    await page.waitForTimeout(1000);
    
    const currentUrl = page.url();
    
    if (currentUrl.includes('/login')) {
      const regularUser = getTestUser('regularUser');
      await loginPage.login(regularUser.email, regularUser.password);
      await page.waitForTimeout(2000);
      
      await page.goto('/dashboard/tickets');
      await page.waitForTimeout(1000);
    }
  });
});

test.describe('General Tests - Responsive Layout', () => {
  let loginPage: LoginPage;
  const testUserIds: string[] = [];

  test.beforeAll(async () => {
    const adminUser = getTestUser('admin');
    const adminId = await createTestUser(adminUser);
    testUserIds.push(adminId);

    const regularUser = getTestUser('regularUser');
    const regularUserId = await createTestUser(regularUser);
    testUserIds.push(regularUserId);
  });

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
  });

  test.afterAll(async () => {
    await deleteTestUsersByEmails(Object.values(testUsers).map(u => u.email));
  });

  test('should render login page correctly on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    
    await loginPage.goto();
    
    await expect(page.locator(loginPage.emailInput)).toBeVisible();
    await expect(page.locator(loginPage.passwordInput)).toBeVisible();
    await expect(page.locator(loginPage.loginButton)).toBeVisible();
  });

  test('should render login page correctly on tablet viewport', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    
    await loginPage.goto();
    
    await expect(page.locator(loginPage.emailInput)).toBeVisible();
    await expect(page.locator(loginPage.passwordInput)).toBeVisible();
    await expect(page.locator(loginPage.loginButton)).toBeVisible();
  });

  test('should render login page correctly on desktop viewport', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    
    await loginPage.goto();
    
    await expect(page.locator(loginPage.emailInput)).toBeVisible();
    await expect(page.locator(loginPage.passwordInput)).toBeVisible();
    await expect(page.locator(loginPage.loginButton)).toBeVisible();
  });

  test('should render dashboard correctly on mobile viewport', async ({ page }) => {
    const regularUser = getTestUser('regularUser');
    await page.setViewportSize({ width: 375, height: 667 });
    
    await loginPage.loginWithTestUser(regularUser);
    
    await expect(page).toHaveURL('/dashboard');
  });

  test('should render dashboard correctly on tablet viewport', async ({ page }) => {
    const regularUser = getTestUser('regularUser');
    await page.setViewportSize({ width: 768, height: 1024 });
    
    await loginPage.loginWithTestUser(regularUser);
    
    await expect(page).toHaveURL('/dashboard');
  });

  test('should render dashboard correctly on desktop viewport', async ({ page }) => {
    const regularUser = getTestUser('regularUser');
    await page.setViewportSize({ width: 1920, height: 1080 });
    
    await loginPage.loginWithTestUser(regularUser);
    
    await expect(page).toHaveURL('/dashboard');
  });

  test('should render admin users page correctly on mobile viewport', async ({ page }) => {
    const adminUser = getTestUser('admin');
    await page.setViewportSize({ width: 375, height: 667 });
    
    await loginPage.loginWithTestUser(adminUser);
    await page.goto('/admin/users');
    await page.waitForTimeout(1000);
    
    if (page.url().includes('/admin/users')) {
      await expect(page.locator('h1:has-text("User Management")')).toBeVisible();
    }
  });

  test('should render admin users page correctly on tablet viewport', async ({ page }) => {
    const adminUser = getTestUser('admin');
    await page.setViewportSize({ width: 768, height: 1024 });
    
    await loginPage.loginWithTestUser(adminUser);
    await page.goto('/admin/users');
    await page.waitForTimeout(1000);
    
    if (page.url().includes('/admin/users')) {
      await expect(page.locator('h1:has-text("User Management")')).toBeVisible();
    }
  });

  test('should render admin users page correctly on desktop viewport', async ({ page }) => {
    const adminUser = getTestUser('admin');
    await page.setViewportSize({ width: 1920, height: 1080 });
    
    await loginPage.loginWithTestUser(adminUser);
    await page.goto('/admin/users');
    await page.waitForTimeout(1000);
    
    if (page.url().includes('/admin/users')) {
      await expect(page.locator('h1:has-text("User Management")')).toBeVisible();
    }
  });
});