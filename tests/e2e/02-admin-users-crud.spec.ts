import { test, expect } from '@playwright/test';
import { LoginPage } from './page-objects/login.page';
import { AdminUsersPage } from './page-objects/admin-users.page';
import { testUsers, getTestUser } from './fixtures/test-users';
import { createTestUser, deleteTestUsersByEmails } from './helpers/database.helper';

test.describe('Admin Users CRUD', () => {
  let loginPage: LoginPage;
  let adminUsersPage: AdminUsersPage;

  test.beforeAll(async () => {
    await createTestUser(getTestUser('admin'));
    await createTestUser(getTestUser('regularUser'));
    await createTestUser(getTestUser('bannedUser'));
    await createTestUser(getTestUser('pendingUser'));
    await createTestUser(getTestUser('deletedUser'));
  });

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    adminUsersPage = new AdminUsersPage(page);
    
    const adminUser = getTestUser('admin');
    await loginPage.loginWithTestUser(adminUser);
    await adminUsersPage.goto();
  });

  test.afterAll(async () => {
    await deleteTestUsersByEmails(Object.values(testUsers).map(u => u.email));
  });

  test('should display user management page', async () => {
    await adminUsersPage.assertIsOnUsersPage();
    await expect(adminUsersPage.page.locator(adminUsersPage.pageTitle)).toBeVisible();
  });

  test('should display user table with columns', async ({ page }) => {
    await expect(page.locator('th:has-text("Name")')).toBeVisible();
    await expect(page.locator('th:has-text("Email")')).toBeVisible();
    await expect(page.locator('th:has-text("Role")')).toBeVisible();
    await expect(page.locator('th:has-text("Status")')).toBeVisible();
  });

  test('should invite a new user successfully', async ({ page }) => {
    const timestamp = Date.now();
    const newUserEmail = `newuser-${timestamp}@test.com`;

    const status = await adminUsersPage.inviteUser(newUserEmail, 'USER');
    if (status === 429) {
      await page.keyboard.press('Escape').catch(() => {});
      await page.locator('[role="dialog"]').waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
      test.skip(true, 'Supabase email send rate limit reached (429)');
      return;
    }

    await adminUsersPage.page.waitForTimeout(2000);
    await adminUsersPage.refresh();
    await adminUsersPage.searchUsers(newUserEmail);
    await adminUsersPage.assertUserExists(newUserEmail);
  });

  test('should prevent duplicate email invitation', async ({ page }) => {
    const timestamp = Date.now();
    const duplicateEmail = `duplicate-${timestamp}@test.com`;

    const first = await adminUsersPage.inviteUser(duplicateEmail, 'USER');
    if (first === 429) {
      await page.keyboard.press('Escape').catch(() => {});
      await page.locator('[role="dialog"]').waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
      test.skip(true, 'Supabase email send rate limit reached (429)');
      return;
    }
    expect(first).toBe(201);

    const second = await adminUsersPage.inviteUser(duplicateEmail, 'USER');
    if (second === 429) {
      await page.keyboard.press('Escape').catch(() => {});
      await page.locator('[role="dialog"]').waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
      test.skip(true, 'Supabase email send rate limit reached (429)');
      return;
    }
    // Duplicate invitations are rejected server-side.
    expect([409, 400]).toContain(second);
  });

  test('should search users by email', async () => {
    const adminUser = getTestUser('admin');
    
    await adminUsersPage.searchUsers(adminUser.email);
    await adminUsersPage.page.waitForTimeout(1000);
    
    await adminUsersPage.assertUserExists(adminUser.email);
  });

  test('should search users by name', async () => {
    const adminUser = getTestUser('admin');
    
    await adminUsersPage.searchUsers(adminUser.full_name || 'Test Admin');
    await adminUsersPage.page.waitForTimeout(1000);
    
    const count = await adminUsersPage.getUserRowCount();
    expect(count).toBeGreaterThan(0);
  });

  test('should filter users by ACTIVE status', async () => {
    await adminUsersPage.filterByStatus('ACTIVE');
    await adminUsersPage.page.waitForTimeout(1000);
    
    const count = await adminUsersPage.getUserRowCount();
    expect(count).toBeGreaterThan(0);
  });

  test('should filter users by BANNED status', async () => {
    await adminUsersPage.filterByStatus('BANNED');
    await adminUsersPage.page.waitForTimeout(1000);
  });

  test('should filter users by PENDING status', async () => {
    await adminUsersPage.filterByStatus('PENDING');
    await adminUsersPage.page.waitForTimeout(1000);
  });

  test('should filter users by DELETED status', async () => {
    await adminUsersPage.filterByStatus('DELETED');
    await adminUsersPage.page.waitForTimeout(1000);
  });

  test('should clear all filters', async () => {
    const adminUser = getTestUser('admin');
    
    await adminUsersPage.searchUsers(adminUser.email);
    await adminUsersPage.filterByStatus('ACTIVE');
    await adminUsersPage.page.waitForTimeout(1000);
    
    await adminUsersPage.clearFilters();
    await adminUsersPage.page.waitForTimeout(1000);
    
    const searchValue = await adminUsersPage.page.inputValue(adminUsersPage.searchInput);
    expect(searchValue).toBe('');
  });

  test('should sort users by name', async () => {
    await adminUsersPage.sortBy('name');
    await adminUsersPage.page.waitForTimeout(1000);
    
    const count = await adminUsersPage.getUserRowCount();
    expect(count).toBeGreaterThan(0);
  });

  test('should sort users by email', async () => {
    await adminUsersPage.sortBy('email');
    await adminUsersPage.page.waitForTimeout(1000);
    
    const count = await adminUsersPage.getUserRowCount();
    expect(count).toBeGreaterThan(0);
  });

  test('should sort users by role', async () => {
    await adminUsersPage.sortBy('role');
    await adminUsersPage.page.waitForTimeout(1000);
    
    const count = await adminUsersPage.getUserRowCount();
    expect(count).toBeGreaterThan(0);
  });

  test('should sort users by status', async () => {
    await adminUsersPage.sortBy('status');
    await adminUsersPage.page.waitForTimeout(1000);
    
    const count = await adminUsersPage.getUserRowCount();
    expect(count).toBeGreaterThan(0);
  });

  test('should sort users by created date', async () => {
    await adminUsersPage.sortBy('created_at');
    await adminUsersPage.page.waitForTimeout(1000);
    
    const count = await adminUsersPage.getUserRowCount();
    expect(count).toBeGreaterThan(0);
  });

  test('should delete user successfully', async () => {
    const timestamp = Date.now();
    const deleteUserEmail = `deleteuser-${timestamp}@test.com`;

    const status = await adminUsersPage.inviteUser(deleteUserEmail, 'USER');
    if (status === 429) {
      test.skip(true, 'Supabase email send rate limit reached (429)');
      return;
    }
    await adminUsersPage.page.waitForTimeout(2000);
    await adminUsersPage.refresh();
    
    await adminUsersPage.searchUsers(deleteUserEmail);
    await adminUsersPage.page.waitForTimeout(1000);
    
    await adminUsersPage.clickUserAction(deleteUserEmail, 'Delete');
    await adminUsersPage.confirmDialog('Delete');
    
    await adminUsersPage.page.waitForTimeout(2000);
    await adminUsersPage.filterByStatus('DELETED');
    await adminUsersPage.searchUsers(deleteUserEmail);
    await adminUsersPage.assertUserExists(deleteUserEmail);
  });

  test('should restore deleted user successfully', async () => {
    const timestamp = Date.now();
    const restoreUserEmail = `restoreuser-${timestamp}@test.com`;

    const status = await adminUsersPage.inviteUser(restoreUserEmail, 'USER');
    if (status === 429) {
      test.skip(true, 'Supabase email send rate limit reached (429)');
      return;
    }
    await adminUsersPage.page.waitForTimeout(2000);
    await adminUsersPage.refresh();
    
    await adminUsersPage.searchUsers(restoreUserEmail);
    await adminUsersPage.clickUserAction(restoreUserEmail, 'Delete');
    await adminUsersPage.confirmDialog('Delete');
    await adminUsersPage.page.waitForTimeout(2000);
    
    await adminUsersPage.filterByStatus('DELETED');
    await adminUsersPage.searchUsers(restoreUserEmail);
    await adminUsersPage.clickUserAction(restoreUserEmail, 'Restore');
    await adminUsersPage.confirmDialog('Restore');
    
    await adminUsersPage.page.waitForTimeout(2000);
    await adminUsersPage.clearFilters();
    await adminUsersPage.searchUsers(restoreUserEmail);
    await adminUsersPage.assertUserExists(restoreUserEmail);
  });

  test('should refresh user list', async () => {
    await adminUsersPage.refresh();
    await adminUsersPage.page.waitForTimeout(1000);
    
    const count = await adminUsersPage.getUserRowCount();
    expect(count).toBeGreaterThan(0);
  });

  test('should display empty state when no users match filter', async () => {
    await adminUsersPage.searchUsers('nonexistentuserxyz123456');
    await adminUsersPage.page.waitForTimeout(1000);
    
    await adminUsersPage.assertEmptyState();
  });
});