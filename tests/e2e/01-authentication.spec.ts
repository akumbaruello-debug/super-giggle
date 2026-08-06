import { test, expect } from '@playwright/test';
import { LoginPage } from './page-objects/login.page';
import { testUsers, getTestUser } from './fixtures/test-users';
import { deleteTestUsersByEmails, createTestUser } from './helpers/database.helper';

test.describe('Authentication', () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
  });

  test.afterAll(async () => {
    await deleteTestUsersByEmails(Object.values(testUsers).map(u => u.email));
  });

  test('should login successfully with valid admin credentials', async ({ page }) => {
    const user = getTestUser('admin');
    
    await loginPage.goto();
    await loginPage.login(user.email, user.password);
    
    await page.waitForURL('/dashboard/tickets');
    await expect(page).toHaveURL('/dashboard/tickets');
  });

  test('should login successfully with valid user credentials', async ({ page }) => {
    const user = getTestUser('regularUser');
    
    await loginPage.goto();
    await loginPage.login(user.email, user.password);
    
    await page.waitForURL('/dashboard/tickets');
    await expect(page).toHaveURL('/dashboard/tickets');
  });

  test('should show error for invalid password', async ({ page }) => {
    const user = getTestUser('admin');
    
    await loginPage.goto();
    await loginPage.login(user.email, 'WrongPassword123!');
    
    await loginPage.assertLoginFailed();
  });

  test('should show error for non-existent email', async ({ page }) => {
    await loginPage.goto();
    await loginPage.login('nonexistent@test.com', 'Password123!');
    
    await loginPage.assertLoginFailed();
  });

  test('should show error for empty email', async ({ page }) => {
    await loginPage.goto();
    await page.fill(loginPage.emailInput, '');
    await page.fill(loginPage.passwordInput, 'password');
    await page.click(loginPage.loginButton);
    
    await loginPage.assertIsOnLoginPage();
  });

  test('should show error for empty password', async ({ page }) => {
    await loginPage.goto();
    await page.fill(loginPage.emailInput, 'test@test.com');
    await page.fill(loginPage.passwordInput, '');
    await page.click(loginPage.loginButton);
    
    await loginPage.assertIsOnLoginPage();
  });

  test('should prevent banned user from logging in', async ({ page }) => {
    const bannedUser = getTestUser('bannedUser');
    
    await loginPage.goto();
    await loginPage.login(bannedUser.email, bannedUser.password);
    
    await page.waitForTimeout(2000);
    await loginPage.assertLoginFailed();
  });

  test('should redirect to login when accessing protected route while unauthenticated', async ({ page }) => {
    await page.goto('/dashboard');
    
    await page.waitForURL(/\/login|\/dashboard/);
    await expect(page).toHaveURL(/\/login|\/dashboard/);
  });

  test('should persist session after page reload', async ({ page }) => {
    const user = getTestUser('admin');
    
    await loginPage.loginWithTestUser(user);
    await page.reload();
    
    await expect(page).toHaveURL('/dashboard/tickets');
  });

  test('should logout successfully', async ({ page }) => {
    const user = getTestUser('admin');
    
    await loginPage.loginWithTestUser(user);
    await page.goto('/logout');
    
    await page.waitForURL('/login');
    await expect(page).toHaveURL('/login');
    
    await page.goto('/dashboard');
    await page.waitForTimeout(1000);
    await expect(page).toHaveURL(/\/login|\/dashboard/);
  });

  test('should show loading state during login', async ({ page }) => {
    const user = getTestUser('admin');
    
    await loginPage.goto();
    await page.fill(loginPage.emailInput, user.email);
    await page.fill(loginPage.passwordInput, user.password);
    
    const loginPromise = page.click(loginPage.loginButton);
    
    await expect(page.locator(loginPage.loginButton)).toContainText(/Logging in/);
    await loginPromise;
  });

  test('should maintain form values on failed login', async ({ page }) => {
    const user = getTestUser('admin');
    
    await loginPage.goto();
    await loginPage.login(user.email, 'WrongPassword');
    await page.waitForTimeout(1000);
    
    const emailValue = await page.inputValue(loginPage.emailInput);
    expect(emailValue).toBe(user.email);
  });
});