import { test, expect } from '@playwright/test';
import { LoginPage } from '../page-objects/login.page';
import { getTestUser } from '../fixtures/test-users';

test.describe('Profile & Settings pages (authenticated)', () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
  });

  test('regular USER can view /profile with overview, personal info, and security', async ({
    page,
  }) => {
    const user = getTestUser('regularUser');
    await loginPage.loginWithTestUser(user);

    await page.goto('/profile');
    await expect(page).toHaveURL('/profile');

    await expect(page.getByRole('heading', { name: 'Account overview' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Personal information' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Account & security/i })).toBeVisible();
    await expect(page.getByText('Role', { exact: true })).toBeVisible();
    await expect(
      page.getByLabel('Account overview').getByText(user.full_name!)
    ).toBeVisible();
    await expect(page.getByLabel('Account overview').getByText(user.email!)).toBeVisible();
  });

  test('regular USER can view /settings', async ({ page }) => {
    const user = getTestUser('regularUser');
    await loginPage.loginWithTestUser(user);

    await page.goto('/settings');
    await expect(page).toHaveURL('/settings');
    await expect(page.getByRole('heading', { name: 'Current session' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  });

  test('/profile and /settings redirect to /login when unauthenticated', async ({
    page,
  }) => {
    await page.goto('/profile');
    await expect(page).toHaveURL('/login');
    await page.goto('/settings');
    await expect(page).toHaveURL('/login');
  });

  test('admin can view /profile with Administrator badge', async ({ page }) => {
    const admin = getTestUser('admin');
    await loginPage.loginWithTestUser(admin);

    await page.goto('/profile');
    await expect(page).toHaveURL('/profile');
    await expect(page.getByRole('heading', { name: 'Account overview' })).toBeVisible();
    await expect(page.getByText('Role', { exact: true })).toBeVisible();
    await expect(page.getByText('Administrator', { exact: true })).toBeVisible();
  });
});
