import { test, expect } from '@playwright/test';
import { LoginPage } from './page-objects/login.page';
import { AdminUsersPage } from './page-objects/admin-users.page';
import { AdminUsersEditPage } from './page-objects/admin-users-edit.page';
import { getTestUser } from './fixtures/test-users';
import { createTestUser } from './helpers/database.helper';

test.describe('Admin User Management - User Actions', () => {
  let loginPage: LoginPage;
  let adminUsersPage: AdminUsersPage;
  let adminUsersEditPage: AdminUsersEditPage;

  test.beforeAll(async () => {
    await createTestUser(getTestUser('admin'));
    await createTestUser(getTestUser('regularUser'));
  });

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    adminUsersPage = new AdminUsersPage(page);
    adminUsersEditPage = new AdminUsersEditPage(page);

    const adminUser = getTestUser('admin');
    await loginPage.loginWithTestUser(adminUser);
    await adminUsersPage.goto();
  });

  test('should ban user successfully', async ({ page }) => {
    const timestamp = Date.now();
    const newUserEmail = `banneduser-${timestamp}@test.com`;

    await createTestUser({
      email: newUserEmail,
      password: 'Password123!',
      role: 'USER',
      status: 'ACTIVE',
      full_name: 'Banned User',
    });

    await adminUsersPage.refresh();

    await adminUsersPage.searchUsers(newUserEmail);
    await adminUsersPage.clickUserAction(newUserEmail, 'Ban');
    await adminUsersPage.confirmDialog('Ban');

    await adminUsersPage.page.waitForTimeout(2000);
    await adminUsersPage.filterByStatus('BANNED');
    await adminUsersPage.searchUsers(newUserEmail);
    await adminUsersPage.assertUserExists(newUserEmail);
  });

  test('should unban user successfully', async ({ page }) => {
    const timestamp = Date.now();
    const newUserEmail = `unbanneduser-${timestamp}@test.com`;

    await createTestUser({
      email: newUserEmail,
      password: 'Password123!',
      role: 'USER',
      status: 'BANNED',
      full_name: 'Unbanned User',
    });

    await adminUsersPage.refresh();

    await adminUsersPage.filterByStatus('BANNED');
    await adminUsersPage.searchUsers(newUserEmail);
    await adminUsersPage.assertUserExists(newUserEmail);

    await adminUsersPage.clearFilters();
    await adminUsersPage.searchUsers(newUserEmail);
    await adminUsersPage.clickUserAction(newUserEmail, 'Unban');
    await adminUsersPage.confirmDialog('Unban');

    await adminUsersPage.page.waitForTimeout(2000);
    await adminUsersPage.searchUsers(newUserEmail);
    await adminUsersPage.assertUserExists(newUserEmail);
    await adminUsersPage.filterByStatus('ACTIVE');
    await adminUsersPage.searchUsers(newUserEmail);
    await adminUsersPage.assertUserExists(newUserEmail);
  });

  test('should reset user password successfully', async ({ page }) => {
    const timestamp = Date.now();
    const newUserEmail = `resetpassworduser-${timestamp}@test.com`;

    await createTestUser({
      email: newUserEmail,
      password: 'Password123!',
      role: 'USER',
      status: 'ACTIVE',
      full_name: 'Reset Password User',
    });

    await adminUsersPage.refresh();

    await adminUsersPage.searchUsers(newUserEmail);
    await adminUsersPage.clickUserAction(newUserEmail, 'Edit');
    await adminUsersEditPage.assertIsOnEditPage();
    await adminUsersEditPage.clickResetPassword();
    await adminUsersEditPage.clickConfirmDialog('Send Reset');

    await adminUsersPage.page.waitForTimeout(2000);
    await adminUsersPage.assertNotificationAppeared('Password reset email sent');
  });

  test('should update user profile successfully', async ({ page }) => {
    const timestamp = Date.now();
    const newUserEmail = `updateuser-${timestamp}@test.com`;

    await createTestUser({
      email: newUserEmail,
      password: 'Password123!',
      role: 'USER',
      status: 'PENDING_INVITATION',
      full_name: 'Update User',
    });

    await adminUsersPage.refresh();

    await adminUsersPage.searchUsers(newUserEmail);
    await adminUsersPage.clickUserAction(newUserEmail, 'Edit');
    await adminUsersEditPage.assertIsOnEditPage();

    await adminUsersEditPage.fillFullName(`Updated User ${timestamp}`);
    await adminUsersEditPage.clickSave();
    await adminUsersEditPage.clickConfirmDialog('Save');

    await adminUsersPage.page.waitForTimeout(2000);
    await page.waitForURL(/\/admin\/users\/[^/]+$/);
    await expect(page.locator('h1')).toHaveText('User Details');
    await expect(page.locator('body')).toContainText(newUserEmail);
    await expect(page.locator('body')).toContainText('PENDING_INVITATION');
    await page.click('button:has-text("Back")');
    await adminUsersPage.page.waitForURL('/admin/users');
    await adminUsersPage.refresh();
    await adminUsersPage.searchUsers(`Updated User ${timestamp}`);
    await adminUsersPage.assertUserExists(`Updated User ${timestamp}`);
  });

  test('should view user details successfully', async ({ page }) => {
    const timestamp = Date.now();
    const newUserEmail = `viewuser-${timestamp}@test.com`;

    await createTestUser({
      email: newUserEmail,
      password: 'Password123!',
      role: 'USER',
      status: 'PENDING_INVITATION',
      full_name: 'View User',
    });

    await adminUsersPage.refresh();

    await adminUsersPage.searchUsers(newUserEmail);
    const userRow = await adminUsersPage.getUserRowByEmail(newUserEmail);
    await userRow.locator('td').first().click();
    await page.waitForURL(/\/admin\/users\/[^/]+$/);

    await expect(page.locator('h1')).toHaveText('User Details');
    await expect(page.locator('body')).toContainText(newUserEmail);
    await expect(page.locator('body')).toContainText('USER');
    await expect(page.locator('body')).toContainText('PENDING_INVITATION');
  });
});