import { test, expect } from '@playwright/test';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { LoginPage } from '../page-objects/login.page';
import { testUsers, getTestUser } from '../fixtures/test-users';
import {
  createTestUser,
  deleteTestUsersByEmails,
  getUserIdByEmail,
} from '../helpers/database.helper';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY || '';

const RUN_ID = Date.now().toString();

interface TestUserLike {
  email: string;
  password: string;
  role?: 'ADMIN' | 'USER';
  status?: 'ACTIVE' | 'BANNED' | 'PENDING_INVITATION' | 'DELETED';
  full_name?: string;
}

const adminUser: TestUserLike = {
  email: `admin-${RUN_ID}@test.com`,
  password: 'AdminPass123!',
  role: 'ADMIN',
  status: 'ACTIVE',
  full_name: 'MED-14 Admin',
};

const victimUser: TestUserLike = {
  email: `victim-${RUN_ID}@test.com`,
  password: 'VictimPass123!',
  role: 'USER',
  status: 'ACTIVE',
  full_name: 'MED-14 Victim',
};

const regularUser: TestUserLike = {
  email: `regular-${RUN_ID}@test.com`,
  password: 'RegularPass123!',
  role: 'USER',
  status: 'ACTIVE',
  full_name: 'MED-14 Regular',
};

const FAKE_IP = '10.0.0.99';
const FAKE_UA = 'Med-14-Forged-Browser/1.0';

const makeSecretClient = (): SupabaseClient =>
  createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

interface AuditEntry {
  target_user_id: string;
  ip_address: string | null;
  user_agent: string | null;
  action: string;
  created_at: string;
}

async function countAuditEntriesFor(
  secretClient: SupabaseClient,
  userId: string,
  action: string
): Promise<number> {
  const { count, error } = await secretClient
    .from('audit_logs')
    .select('*', { count: 'exact', head: true })
    .eq('target_user_id', userId)
    .eq('action', action);
  if (error) {
    throw new Error(`Failed to count audit entries: ${error.message}`);
  }
  return count ?? 0;
}

async function latestAuditEntryFor(
  secretClient: SupabaseClient,
  userId: string,
  action: string
): Promise<AuditEntry | null> {
  const { data, error } = await secretClient
    .from('audit_logs')
    .select('target_user_id, ip_address, user_agent, action, created_at')
    .eq('target_user_id', userId)
    .eq('action', action)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();
  if (error) {
    if (error.code === 'PGRST116') {
      return null;
    }
    throw new Error(`Failed to fetch latest audit entry: ${error.message}`);
  }
  return data as AuditEntry | null;
}

async function cleanupAuditEntries(
  secretClient: SupabaseClient,
  userId: string,
  action: string
): Promise<void> {
  await secretClient
    .from('audit_logs')
    .delete()
    .eq('target_user_id', userId)
    .eq('action', action);
}

test.describe('MED-14 — Audit log forgery is prevented: userId/ipAddress/userAgent are always derived from the authenticated session, never from the request body', () => {
  let loginPage: LoginPage;
  let secretClient: SupabaseClient;

  test.beforeAll(async () => {
    await createTestUser(getTestUser('admin'));
    await createTestUser(getTestUser('regularUser'));
    await createTestUser(adminUser);
    await createTestUser(victimUser);
    await createTestUser(regularUser);
    secretClient = makeSecretClient();
  });

  test.afterAll(async () => {
    await deleteTestUsersByEmails([
      ...Object.values(testUsers).map((u) => u.email),
      adminUser.email,
      victimUser.email,
      regularUser.email,
    ]);
  });

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
  });

  test('admin POSTing body-controlled userId/ipAddress/userAgent does NOT create a login audit entry for the victim — identity is always the authenticated caller', async ({ page }) => {
    const adminId = await getUserIdByEmail(adminUser.email);
    const victimId = await getUserIdByEmail(victimUser.email);
    expect(adminId, 'admin profile exists').not.toBeNull();
    expect(victimId, 'victim profile exists').not.toBeNull();

    await loginPage.loginWithTestUser(adminUser);

    // Establish a baseline of the victim's login entries immediately before the explicit API call.
    const victimBefore = await countAuditEntriesFor(secretClient, victimId!, 'USER_LOGGED_IN');

    // Even though the admin sends a victim userId plus spoofed ip/userAgent in the body,
    // those values MUST be ignored.
    const res = await page.request.post('/api/auth/log-login', {
      headers: { 'Content-Type': 'application/json' },
      data: {
        userId: victimId,
        ipAddress: FAKE_IP,
        userAgent: FAKE_UA,
      },
    });

    expect(res.status()).toBe(200);

    const victimAfter = await countAuditEntriesFor(secretClient, victimId!, 'USER_LOGGED_IN');
    expect(victimAfter, 'no NEW login audit entry should be created for the victim by the forged call').toBe(victimBefore);

    // An entry SHOULD have been created for the admin themselves (the authenticated caller).
    const adminEntry = await latestAuditEntryFor(secretClient, adminId!, 'USER_LOGGED_IN');
    expect(adminEntry, 'login audit entry for the admin caller must exist').not.toBeNull();
    expect(adminEntry!.target_user_id).toBe(adminId);
    expect(adminEntry!.action).toBe('USER_LOGGED_IN');

    // The recorded ip_address and user_agent must NOT match the attacker-supplied values.
    // They must be derived from the request, not the body.
    expect(adminEntry!.ip_address).not.toBe(FAKE_IP);
    expect(adminEntry!.user_agent).not.toBe(FAKE_UA);

    await cleanupAuditEntries(secretClient, adminId!, 'USER_LOGGED_IN');

    await page.goto('/logout');
  });

  test('admin POSTing body-controlled userId/ipAddress/userAgent does NOT create a logout audit entry for the victim — identity is always the authenticated caller', async ({ page }) => {
    const adminId = await getUserIdByEmail(adminUser.email);
    const victimId = await getUserIdByEmail(victimUser.email);
    expect(adminId, 'admin profile exists').not.toBeNull();
    expect(victimId, 'victim profile exists').not.toBeNull();

    await loginPage.loginWithTestUser(adminUser);

    // Establish a baseline of the victim's logout entries immediately before the explicit API call.
    const victimBefore = await countAuditEntriesFor(secretClient, victimId!, 'USER_LOGGED_OUT');

    const res = await page.request.post('/api/auth/log-logout', {
      headers: { 'Content-Type': 'application/json' },
      data: {
        userId: victimId,
        ipAddress: FAKE_IP,
        userAgent: FAKE_UA,
      },
    });

    expect(res.status()).toBe(200);

    // Query for the most recent audit entry targeting the victim.
    const victimAfter = await countAuditEntriesFor(secretClient, victimId!, 'USER_LOGGED_OUT');
    expect(victimAfter, 'no NEW logout audit entry should be created for the victim by the forged call').toBe(victimBefore);

    // An entry SHOULD have been created for the admin themselves (the authenticated caller).
    const adminEntry = await latestAuditEntryFor(secretClient, adminId!, 'USER_LOGGED_OUT');
    expect(adminEntry, 'logout audit entry for the admin caller must exist').not.toBeNull();
    expect(adminEntry!.target_user_id).toBe(adminId);
    expect(adminEntry!.action).toBe('USER_LOGGED_OUT');

    // The recorded ip_address and user_agent must NOT match the attacker-supplied values.
    expect(adminEntry!.ip_address).not.toBe(FAKE_IP);
    expect(adminEntry!.user_agent).not.toBe(FAKE_UA);

    await cleanupAuditEntries(secretClient, adminId!, 'USER_LOGGED_OUT');

    await page.goto('/logout');
  });

  test('normal USER can create their own login and logout audit entries', async ({ page }) => {
    const userId = await getUserIdByEmail(regularUser.email);
    expect(userId, 'regular user profile exists').not.toBeNull();

    // Establish baselines immediately before the explicit API calls.
    const loginBefore = await countAuditEntriesFor(secretClient, userId!, 'USER_LOGGED_IN');
    const logoutBefore = await countAuditEntriesFor(secretClient, userId!, 'USER_LOGGED_OUT');

    await loginPage.loginWithTestUser(regularUser);

    const loginRes = await page.request.post('/api/auth/log-login', {
      headers: { 'Content-Type': 'application/json' },
    });
    expect(loginRes.status()).toBe(200);

    const loginAfter = await countAuditEntriesFor(secretClient, userId!, 'USER_LOGGED_IN');
    expect(loginAfter, 'login entry count must increase').toBeGreaterThan(loginBefore);

    // Query for the newest login entry for this user and verify its specific fields.
    const loginEntry = await latestAuditEntryFor(secretClient, userId!, 'USER_LOGGED_IN');
    expect(loginEntry, 'login entry must exist').not.toBeNull();
    expect(loginEntry!.target_user_id).toBe(userId);
    expect(loginEntry!.action).toBe('USER_LOGGED_IN');

    const logoutRes = await page.request.post('/api/auth/log-logout', {
      headers: { 'Content-Type': 'application/json' },
    });
    expect(logoutRes.status()).toBe(200);

    const logoutAfter = await countAuditEntriesFor(secretClient, userId!, 'USER_LOGGED_OUT');
    expect(logoutAfter, 'logout entry count must increase').toBeGreaterThan(logoutBefore);

    // Query for the newest logout entry for this user and verify its specific fields.
    const logoutEntry = await latestAuditEntryFor(secretClient, userId!, 'USER_LOGGED_OUT');
    expect(logoutEntry, 'logout entry must exist').not.toBeNull();
    expect(logoutEntry!.target_user_id).toBe(userId);
    expect(logoutEntry!.action).toBe('USER_LOGGED_OUT');

    await cleanupAuditEntries(secretClient, userId!, 'USER_LOGGED_IN');
    await cleanupAuditEntries(secretClient, userId!, 'USER_LOGGED_OUT');

    await page.goto('/logout');
  });

  test('unauthenticated request to log-login is rejected with 401', async ({ page }) => {
    const res = await page.request.post('/api/auth/log-login', {
      headers: { 'Content-Type': 'application/json' },
      data: { userId: 'does-not-matter', ipAddress: FAKE_IP, userAgent: FAKE_UA },
    });
    expect(res.status()).toBe(401);
  });

  test('unauthenticated request to log-logout is rejected with 401', async ({ page }) => {
    const res = await page.request.post('/api/auth/log-logout', {
      headers: { 'Content-Type': 'application/json' },
      data: { userId: 'does-not-matter', ipAddress: FAKE_IP, userAgent: FAKE_UA },
    });
    expect(res.status()).toBe(401);
  });

  test('forged userId in the body for log-login must never appear as a victim audit entry', async ({ page }) => {
    const adminId = await getUserIdByEmail(adminUser.email);
    const victimId = await getUserIdByEmail(victimUser.email);
    expect(adminId, 'admin profile exists').not.toBeNull();
    expect(victimId, 'victim profile exists').not.toBeNull();

    await loginPage.loginWithTestUser(adminUser);

    // Establish baselines AFTER login (so UI flow entries are counted) and BEFORE forged calls.
    const adminBefore = await countAuditEntriesFor(secretClient, adminId!, 'USER_LOGGED_IN');
    const victimBefore = await countAuditEntriesFor(secretClient, victimId!, 'USER_LOGGED_IN');

    const markerIp = `med14-forge-ip-${Date.now()}`;
    const markerUa = `Med-14-Forged-Browser/1.0`;

    for (let i = 0; i < 3; i++) {
      await page.request.post('/api/auth/log-login', {
        headers: { 'Content-Type': 'application/json' },
        data: { userId: victimId, ipAddress: markerIp, userAgent: markerUa },
      });
    }

    // Verify no NEW entry was created for the victim.
    const victimAfter = await countAuditEntriesFor(secretClient, victimId!, 'USER_LOGGED_IN');
    expect(victimAfter, 'no NEW login audit entry should be created for the victim').toBe(victimBefore);

    // Verify exactly 3 entries were created for the admin (the authenticated caller), not the victim.
    const adminAfter = await countAuditEntriesFor(secretClient, adminId!, 'USER_LOGGED_IN');
    const newAdminEntries = adminAfter - adminBefore;
    expect(newAdminEntries, 'exactly 3 forged calls should each create one admin login audit entry').toBe(3);

    await cleanupAuditEntries(secretClient, adminId!, 'USER_LOGGED_IN');

    await page.goto('/logout');
  });
});
