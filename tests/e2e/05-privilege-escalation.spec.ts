import { test, expect } from '@playwright/test';
import { LoginPage } from './page-objects/login.page';
import { testUsers, getTestUser } from './fixtures/test-users';
import {
  createTestUser,
  deleteTestUsersByEmails,
  getUserIdByEmail,
  updateUserStatus,
} from './helpers/database.helper';

test.describe('Privilege Escalation - Role Updates', () => {
  let loginPage: LoginPage;

  test.beforeAll(async () => {
    await createTestUser(getTestUser('admin'));
    await createTestUser(getTestUser('regularUser'));
    await createTestUser(getTestUser('pendingUser'));
  });

  test.afterAll(async () => {
    await deleteTestUsersByEmails(Object.values(testUsers).map((u) => u.email));
  });

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
  });

  test('regular user cannot promote themselves to ADMIN via PATCH /api/users/[id]', async ({ page }) => {
    const regularUser = getTestUser('regularUser');
    const regularUserId = await getUserIdByEmail(regularUser.email);
    expect(regularUserId).not.toBeNull();

    await loginPage.loginWithTestUser(regularUser);
    await updateUserStatus(regularUser.email, 'ACTIVE');

    const response = await page.request.patch(`/api/users/${regularUserId}`, {
      headers: { 'Content-Type': 'application/json' },
      data: { role: 'ADMIN' },
    });

    expect(response.status()).toBe(403);

    const profileResponse = await page.request.get('/api/users/profile');
    const profileBody = await profileResponse.json();
    expect(profileBody.profile.role).toBe('USER');
  });

  test('regular user cannot demote another user via PATCH /api/users/[id]', async ({ page }) => {
    const adminEmail = getTestUser('admin').email;
    const adminId = await getUserIdByEmail(adminEmail);
    expect(adminId).not.toBeNull();

    const regularUser = getTestUser('regularUser');
    await loginPage.loginWithTestUser(regularUser);
    await updateUserStatus(regularUser.email, 'ACTIVE');

    const response = await page.request.patch(`/api/users/${adminId}`, {
      headers: { 'Content-Type': 'application/json' },
      data: { role: 'USER' },
    });

    expect([403, 404]).toContain(response.status());
  });

  test('regular user cannot promote themselves via PUT /api/users/[id]/role', async ({ page }) => {
    const regularUser = getTestUser('regularUser');
    const regularUserId = await getUserIdByEmail(regularUser.email);
    expect(regularUserId).not.toBeNull();

    await loginPage.loginWithTestUser(regularUser);
    await updateUserStatus(regularUser.email, 'ACTIVE');

    const response = await page.request.put(`/api/users/${regularUserId}/role`, {
      headers: { 'Content-Type': 'application/json' },
      data: { role: 'ADMIN' },
    });

    expect(response.status()).toBe(403);
  });

  test('regular user cannot update another user role via PUT /api/users/[id]/role', async ({ page }) => {
    const pendingUserId = await getUserIdByEmail(getTestUser('pendingUser').email);
    expect(pendingUserId).not.toBeNull();

    const regularUser = getTestUser('regularUser');
    await loginPage.loginWithTestUser(regularUser);
    await updateUserStatus(regularUser.email, 'ACTIVE');

    const response = await page.request.put(`/api/users/${pendingUserId}/role`, {
      headers: { 'Content-Type': 'application/json' },
      data: { role: 'ADMIN' },
    });

    expect(response.status()).toBe(403);
  });

  test('unauthenticated request to change role is rejected', async ({ browser }) => {
    const adminId = await getUserIdByEmail(getTestUser('admin').email);
    expect(adminId).not.toBeNull();

    const context = await browser.newContext();
    const anonPage = await context.newPage();
    const anonRequest = anonPage.request;

    const patchResponse = await anonRequest.patch(`/api/users/${adminId}`, {
      headers: { 'Content-Type': 'application/json' },
      data: { role: 'USER' },
    });
    expect(patchResponse.status()).toBe(401);

    const putResponse = await anonRequest.put(`/api/users/${adminId}/role`, {
      headers: { 'Content-Type': 'application/json' },
      data: { role: 'USER' },
    });
    expect(putResponse.status()).toBe(401);

    await context.close();
  });

  test('admin can legitimately change another user role via PUT /api/users/[id]/role', async ({ page }) => {
    const pendingUserId = await getUserIdByEmail(getTestUser('pendingUser').email);
    expect(pendingUserId).not.toBeNull();

    const adminUser = getTestUser('admin');
    await loginPage.loginWithTestUser(adminUser);

    const response = await page.request.put(`/api/users/${pendingUserId}/role`, {
      headers: { 'Content-Type': 'application/json' },
      data: { role: 'ADMIN' },
    });

    expect(response.status()).toBe(200);

    await page.request.put(`/api/users/${pendingUserId}/role`, {
      headers: { 'Content-Type': 'application/json' },
      data: { role: 'USER' },
    });
  });

  test('admin cannot change their own role via PUT /api/users/[id]/role', async ({ page }) => {
    const adminUser = getTestUser('admin');
    const adminId = await getUserIdByEmail(adminUser.email);
    expect(adminId).not.toBeNull();

    await loginPage.loginWithTestUser(adminUser);

    const response = await page.request.put(`/api/users/${adminId}/role`, {
      headers: { 'Content-Type': 'application/json' },
      data: { role: 'USER' },
    });

    expect(response.status()).toBe(403);
  });

  test('legitimate profile update by regular user still works (full_name)', async ({ page }) => {
    const regularUser = getTestUser('regularUser');
    const regularUserId = await getUserIdByEmail(regularUser.email);
    expect(regularUserId).not.toBeNull();

    await loginPage.loginWithTestUser(regularUser);
    await updateUserStatus(regularUser.email, 'ACTIVE');

    const newName = `Renamed User ${Date.now()}`;
    const response = await page.request.patch('/api/users/profile', {
      headers: { 'Content-Type': 'application/json' },
      data: { full_name: newName },
    });

    expect(response.ok()).toBeTruthy();

    const profileResponse = await page.request.get('/api/users/profile');
    expect(profileResponse.ok()).toBeTruthy();
    const body = await profileResponse.json();
    expect(body.profile.full_name).toBe(newName);
  });

  test('regular user PATCH /api/users/[id] cannot sneak role into other field updates', async ({ page }) => {
    const regularUser = getTestUser('regularUser');
    const regularUserId = await getUserIdByEmail(regularUser.email);
    expect(regularUserId).not.toBeNull();

    await loginPage.loginWithTestUser(regularUser);
    await updateUserStatus(regularUser.email, 'ACTIVE');

    const response = await page.request.patch(`/api/users/${regularUserId}`, {
      headers: { 'Content-Type': 'application/json' },
      data: {
        full_name: 'New Name',
        role: 'ADMIN',
        division_id: 'irrelevant',
      },
    });

    expect(response.status()).toBe(403);

    const profileResponse = await page.request.get('/api/users/profile');
    const body = await profileResponse.json();
    expect(body.profile.role).toBe('USER');
  });

  test('regular user GET /api/users/[id] still works (read path unaffected)', async ({ page }) => {
    const regularUser = getTestUser('regularUser');
    const regularUserId = await getUserIdByEmail(regularUser.email);
    expect(regularUserId).not.toBeNull();

    await loginPage.loginWithTestUser(regularUser);
    await updateUserStatus(regularUser.email, 'ACTIVE');

    const response = await page.request.get(`/api/users/${regularUserId}`);
    expect(response.ok()).toBeTruthy();
  });
});