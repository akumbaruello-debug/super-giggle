import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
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

const makeSecretClient = () =>
  createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

test.describe('MED-14 — Audit log forgery via /api/auth/log-login (admin-controlled userId, ipAddress, userAgent from request body)', () => {
  let loginPage: LoginPage;
  let secretClient: ReturnType<typeof createClient>;

  test.beforeAll(async () => {
    await createTestUser(getTestUser('admin'));
    await createTestUser(getTestUser('regularUser'));
    await createTestUser(adminUser);
    await createTestUser(victimUser);
    secretClient = makeSecretClient();
  });

  test.afterAll(async () => {
    await deleteTestUsersByEmails([
      ...Object.values(testUsers).map((u) => u.email),
      adminUser.email,
      victimUser.email,
    ]);
  });

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
  });

  test('admin can forge USER_LOGGED_IN audit entry for arbitrary victim userId with spoofed ipAddress and userAgent', async ({ page }) => {
    const victimId = await getUserIdByEmail(victimUser.email);
    expect(victimId, 'victim profile exists').not.toBeNull();

    // Baseline: count audit logs for the victim user before the forged call
    const { count: beforeCount } = await secretClient
      .from('audit_logs')
      .select('*', { count: 'exact', head: true })
      .eq('target_user_id', victimId!)
      .eq('action', 'USER_LOGGED_IN');
    const baseline = beforeCount ?? 0;

    // Login as the admin
    await loginPage.loginWithTestUser(adminUser);

    // Forge a login audit event for the victim user with a spoofed IP and UA
    const spoofedIp = '10.0.0.99';
    const spoofedUa = 'Med-14-Forged-Browser/1.0';
    const res = await page.request.post('/api/auth/log-login', {
      headers: { 'Content-Type': 'application/json' },
      data: {
        userId: victimId,
        ipAddress: spoofedIp,
        userAgent: spoofedUa,
      },
    });

    expect(
      res.status(),
      `Forge request should succeed for admin (got ${res.status()}: ${await res.text()})`
    ).toBe(200);

    // Verify the forged entry was written to the audit log
    const { data: forgedEntries, error: fetchErr } = await secretClient
      .from('audit_logs')
      .select('ip_address, user_agent, action, target_user_id')
      .eq('target_user_id', victimId!)
      .eq('action', 'USER_LOGGED_IN')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    expect(fetchErr).toBeNull();
    expect(forgedEntries, 'forged audit log entry must exist').not.toBeNull();
    expect(forgedEntries.ip_address).toBe(spoofedIp);
    expect(forgedEntries.user_agent).toBe(spoofedUa);

    // Cleanup: remove the forged entries
    const { error: deleteErr } = await secretClient
      .from('audit_logs')
      .delete()
      .eq('target_user_id', victimId!)
      .eq('action', 'USER_LOGGED_IN')
      .eq('ip_address', spoofedIp);
    expect(deleteErr).toBeNull();

    await page.goto('/logout');
  });

  test('normal USER cannot forge audit log entries via /api/auth/log-login', async ({ page }) => {
    const victimId = await getUserIdByEmail(victimUser.email);
    expect(victimId).not.toBeNull();

    await loginPage.loginWithTestUser(getTestUser('regularUser'));

    const res = await page.request.post('/api/auth/log-login', {
      headers: { 'Content-Type': 'application/json' },
      data: {
        userId: victimId,
        ipAddress: '1.2.3.4',
        userAgent: 'ShouldNotBeLogged',
      },
    });

    expect(res.status()).toBe(401);

    await page.goto('/logout');
  });
});
