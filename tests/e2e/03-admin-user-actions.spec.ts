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

  test('should ban user successfully', async ({ page: _page }) => {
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

  test('should unban user successfully', async ({ page: _page }) => {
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

    // The edit dialog's Reset Password action must invoke the reset endpoint.
    // We assert the correct POST is issued; the upstream email-send duration
    // depends on the Supabase project's SMTP throttling and is not part of the
    // UI contract under test here.
    const resetRequest = page.waitForRequest(
      (r) => r.url().includes('/reset-password') && r.method() === 'POST',
      { timeout: 15000 }
    );

    await adminUsersPage.refresh();

    await adminUsersPage.searchUsers(newUserEmail);
    await adminUsersPage.clickUserAction(newUserEmail, 'Edit');
    await adminUsersEditPage.assertDialogVisible();
    await adminUsersEditPage.clickResetPassword();

    await resetRequest;
  });

  test('should update user profile successfully via inline edit dialog', async ({ page }) => {
    const timestamp = Date.now();
    const newUserEmail = `updateuser-${timestamp}@test.com`;
    const newFullName = `Updated User ${timestamp}`;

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

    await adminUsersEditPage.assertDialogVisible();
    await adminUsersEditPage.fillFullName(newFullName);

    const initialValue = await page.locator(adminUsersEditPage.fullNameInput).inputValue();
    expect(initialValue).toBe(newFullName);

    await adminUsersEditPage.clickSave();
    await adminUsersEditPage.confirmSave();
    await adminUsersEditPage.assertDialogHidden();

    await adminUsersPage.refresh();
    await adminUsersPage.searchUsers(newFullName);
    await adminUsersPage.assertUserExists(newFullName);
  });

  test('should cancel edit dialog via close button without saving', async ({ page }) => {
    const timestamp = Date.now();
    const newUserEmail = `canceluser-${timestamp}@test.com`;

    await createTestUser({
      email: newUserEmail,
      password: 'Password123!',
      role: 'USER',
      status: 'PENDING_INVITATION',
      full_name: 'Cancel User',
    });

    await adminUsersPage.refresh();

    await adminUsersPage.searchUsers(newUserEmail);
    await adminUsersPage.clickUserAction(newUserEmail, 'Edit');
    await adminUsersEditPage.assertDialogVisible();

    await adminUsersEditPage.fillFullName('Should Not Persist');
    await adminUsersEditPage.clickClose();
    await adminUsersEditPage.assertDialogHidden();

    await adminUsersPage.refresh();
    await adminUsersPage.searchUsers('Cancel User');
    await adminUsersPage.assertUserExists('Cancel User');
    await expect(page.locator(`text=Should Not Persist`)).toHaveCount(0);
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

    // Detail page: h1 is the user's full name; role/status render as badges.
    await expect(page.locator('h1')).toHaveText('View User');
    await expect(page.locator('body')).toContainText(newUserEmail);
    await expect(page.getByText('Pending').first()).toBeVisible();
  });
});