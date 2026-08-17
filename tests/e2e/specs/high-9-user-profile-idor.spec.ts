import { test, expect } from '@playwright/test';
import { LoginPage } from '../page-objects/login.page';
import { testUsers, getTestUser } from '../fixtures/test-users';
import { createTestUser, deleteTestUsersByEmails, getUserIdByEmail } from '../helpers/database.helper';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY || '';
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

const RUN_ID = Date.now().toString();

const makeSecretClient = () =>
  createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

interface TestUserLike {
  email: string;
  password: string;
  role?: 'ADMIN' | 'USER';
  status?: 'ACTIVE' | 'BANNED' | 'PENDING_INVITATION' | 'DELETED';
  full_name?: string;
  division_id?: string;
}

const attackerUser: TestUserLike = {
  email: `idor-attacker-${RUN_ID}@test.com`,
  password: 'AttackerPass123!',
  role: 'USER',
  status: 'ACTIVE',
  full_name: 'IDOR Attacker User',
};

test.describe('HIGH-9 — Profile Fetch IDOR: regular USER can read any user profile via /api/users/[id]', () => {
  let loginPage: LoginPage;

  test.beforeAll(async () => {
    await createTestUser(getTestUser('admin'));
    await createTestUser(getTestUser('regularUser'));
    await createTestUser(attackerUser);
  });

  test.afterAll(async () => {
    await deleteTestUsersByEmails([
      ...Object.values(testUsers).map((u) => u.email),
      attackerUser.email,
    ]);
  });

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
  });

  test('[A] vertical escalation: regular USER can fetch ADMIN profile by ID', async ({ page }) => {
    const adminUser = getTestUser('admin');
    const adminId = await getUserIdByEmail(adminUser.email);
    expect(adminId, 'admin user id exists').not.toBeNull();

    // Verify attacker is a normal USER
    const secretClient = makeSecretClient();
    const attackerProfileId = await getUserIdByEmail(attackerUser.email);
    expect(attackerProfileId, 'attacker profile exists').not.toBeNull();

    const { data: attackerProfile } = await secretClient
      .from('profiles')
      .select('role, status')
      .eq('id', attackerProfileId!)
      .single();
    expect(attackerProfile, 'attacker profile exists').not.toBeNull();
    expect(attackerProfile!.role, 'attacker is USER, not ADMIN').toBe('USER');

    // Login as attacker
    await loginPage.loginWithTestUser(attackerUser);

    // Attacker fetches admin's profile by ID via GET /api/users/[id]
    const res = await page.request.get(`/api/users/${adminId}`);

    // VULNERABLE: endpoint returns 200 with admin profile
    expect(
      res.status(),
      `If exploitable, GET /api/users/[id] returns 200 (got ${res.status()}: ${await res.text()})`
    ).toBe(200);

    const body = await res.json();
    expect(body, 'admin profile data leaked').toHaveProperty('id', adminId);
    expect(body).toHaveProperty('role', 'ADMIN');
    expect(body).toHaveProperty('email', adminUser.email);
    expect(body).toHaveProperty('auth_id');

    await page.goto('/logout');
  });

  test('[B] horizontal escalation: regular USER can fetch profile of user in a different division', async ({ page }) => {
    const secretClient = makeSecretClient();

    // Create a division that attacker has NO access to
    const { data: foreignDivision, error: divErr } = await secretClient
      .from('divisions')
      .insert({
        name: `Foreign Division ${RUN_ID}`,
        description: 'Division attacker has no access to',
      })
      .select()
      .single();
    expect(divErr).toBeNull();
    expect(foreignDivision?.id).toBeTruthy();

    // Create a victim user in that foreign division
    const victimUser: TestUserLike = {
      email: `idor-victim-${RUN_ID}@test.com`,
      password: 'VictimPass123!',
      role: 'USER',
      status: 'ACTIVE',
      full_name: 'IDOR Victim in Foreign Division',
      division_id: foreignDivision!.id,
    };
    const victimId = await createTestUser(victimUser);
    expect(victimId, 'victim profile created').not.toBeNull();

    // Confirm attacker has NO division assigned
    const attackerProfileId = await getUserIdByEmail(attackerUser.email);
    const { data: attackerProfile } = await secretClient
      .from('profiles')
      .select('division_id')
      .eq('id', attackerProfileId!)
      .single();
    expect(attackerProfile?.division_id, 'attacker has no division').toBeNull();

    // Confirm via anon client that attacker cannot read victim profile (RLS blocks direct DB access)
    const attackerAnonCreate = createClient(SUPABASE_URL, ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error: signInError } = await attackerAnonCreate.auth.signInWithPassword({
      email: attackerUser.email,
      password: attackerUser.password,
    });
    expect(signInError).toBeNull();

    const { error: rlsReadError } = await attackerAnonCreate
      .from('profiles')
      .select('*')
      .eq('id', victimId)
      .single();
    expect(
      rlsReadError,
      'RLS blocks attacker from reading victim profile via anon client'
    ).not.toBeNull();

    // Login as attacker
    await loginPage.loginWithTestUser(attackerUser);

    // Attacker fetches victim's profile via GET /api/users/[id]
    const res = await page.request.get(`/api/users/${victimId}`);

    // VULNERABLE: endpoint returns 200 with victim profile data despite IDOR
    expect(
      res.status(),
      `If exploitable, GET /api/users/[id] returns 200 (got ${res.status()}: ${await res.text()})`
    ).toBe(200);

    const body = await res.json();
    expect(body, 'victim profile data leaked').toHaveProperty('id', victimId);
    expect(body).toHaveProperty('email', victimUser.email);
    expect(body).toHaveProperty('role', 'USER');
    expect(body).toHaveProperty('division_id', foreignDivision!.id);

    // Cleanup
    await deleteTestUsersByEmails([victimUser.email]);
    await secretClient.from('divisions').delete().eq('id', foreignDivision!.id);
    await page.goto('/logout');
  });
});
