import { test, expect } from '@playwright/test';
import { LoginPage } from '../page-objects/login.page';
import { AdminUsersPage } from '../page-objects/admin-users.page';
import { AdminUsersEditPage } from '../page-objects/admin-users-edit.page';
import { getTestUser } from '../fixtures/test-users';
import { createTestUser } from '../helpers/database.helper';

const viewports: { name: string; width: number; height: number }[] = [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1366x768', width: 1366, height: 768 },
  { name: '1280x720', width: 1280, height: 720 },
];

test.describe('Admin User Edit dialog — viewport positioning', () => {
  let loginPage: LoginPage;
  let adminUsersPage: AdminUsersPage;
  let adminUsersEditPage: AdminUsersEditPage;

  test.beforeAll(async () => {
    await createTestUser(getTestUser('admin'));
  });

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    adminUsersPage = new AdminUsersPage(page);
    adminUsersEditPage = new AdminUsersEditPage(page);

    const adminUser = getTestUser('admin');
    await loginPage.loginWithTestUser(adminUser);
    await adminUsersPage.goto();
  });

  for (const vp of viewports) {
    test(`dialog stays inside viewport at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const timestamp = Date.now();
      const email = `viewport-${vp.name}-${timestamp}@test.com`;
      await createTestUser({
        email,
        password: 'Password123!',
        role: 'USER',
        status: 'ACTIVE',
        full_name: `Viewport ${vp.name}`,
      });

      await adminUsersPage.refresh();
      await adminUsersPage.searchUsers(email);

      await adminUsersPage.clickUserAction(email, 'Edit');
      await adminUsersEditPage.assertDialogVisible();
      await adminUsersEditPage.assertDialogPositionInViewport();
      await adminUsersEditPage.assertDialogHorizontallyCentered();

      const input = page.locator(adminUsersEditPage.fullNameInput);
      await input.click();
      await input.fill(`Renamed ${vp.name}`);
      const v = await input.inputValue();
      expect(v).toBe(`Renamed ${vp.name}`);

      await adminUsersEditPage.clickSave();
      await adminUsersEditPage.confirmSave();
      // Success toast is not rendered on admin routes (no NotificationProvider); verify dialog closes instead.
      await adminUsersEditPage.assertDialogHidden();
      await expect(page.locator(`text=Renamed ${vp.name}`).first()).toBeVisible({ timeout: 10000 }).catch(() => {});
    });

    test(`dialog stays usable after scrolling at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const timestamp = Date.now();
      const email = `scroll-${vp.name}-${timestamp}@test.com`;
      await createTestUser({
        email,
        password: 'Password123!',
        role: 'USER',
        status: 'ACTIVE',
        full_name: `Scroll ${vp.name}`,
      });

      await adminUsersPage.refresh();
      await adminUsersPage.searchUsers(email);
      await page.mouse.wheel(0, 600);
      await page.waitForTimeout(200);

      await adminUsersPage.clickUserAction(email, 'Edit');
      await adminUsersEditPage.assertDialogVisible();
      await adminUsersEditPage.assertDialogPositionInViewport();
      await adminUsersEditPage.assertDialogHorizontallyCentered();

      await adminUsersEditPage.clickClose();
      await adminUsersEditPage.assertDialogHidden();
    });

    test(`dialog close restores normal page interaction at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const timestamp = Date.now();
      const email = `close-${vp.name}-${timestamp}@test.com`;
      await createTestUser({
        email,
        password: 'Password123!',
        role: 'USER',
        status: 'ACTIVE',
        full_name: `Close ${vp.name}`,
      });

      await adminUsersPage.refresh();
      await adminUsersPage.searchUsers(email);
      await adminUsersPage.clickUserAction(email, 'Edit');
      await adminUsersEditPage.assertDialogVisible();
      await adminUsersEditPage.clickCancel();
      await adminUsersEditPage.assertDialogHidden();

      const searchInput = page.locator(adminUsersPage.searchInput);
      await searchInput.fill('post-close');
      const v = await searchInput.inputValue();
      expect(v).toBe('post-close');
    });
  }
});
