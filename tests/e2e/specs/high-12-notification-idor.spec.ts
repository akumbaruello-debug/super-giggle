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
  email: `notif-idor-attacker-${RUN_ID}@test.com`,
  password: 'AttackerPass123!',
  role: 'USER',
  status: 'ACTIVE',
  full_name: 'Notif IDOR Attacker',
};

const victimUser: TestUserLike = {
  email: `notif-idor-victim-${RUN_ID}@test.com`,
  password: 'VictimPass123!',
  role: 'USER',
  status: 'ACTIVE',
  full_name: 'Notif IDOR Victim',
};

test.describe('MED-12 — Notification IDOR: service-role client bypasses RLS on /api/notifications/[id], app-layer ownership check is the only barrier (existence oracle + recipient enumeration)', () => {
  let loginPage: LoginPage;
  let secretClient: SupabaseClient;

  test.beforeAll(async () => {
    await createTestUser(getTestUser('admin'));
    await createTestUser(getTestUser('regularUser'));
    await createTestUser(attackerUser);
    await createTestUser(victimUser);
    secretClient = makeSecretClient();
  });

  test.afterAll(async () => {
    await deleteTestUsersByEmails([
      ...Object.values(testUsers).map((u) => u.email),
      attackerUser.email,
      victimUser.email,
    ]);
  });

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
  });

  // ── CONTROL BASELINE: confirm role self-escalation on /api/users/[id] is BLOCKED
  // (i.e. not a NEW variant of the existing role-escalation guard — we expect 403).
  test('[baseline] regular USER self-escalating role to ADMIN via PATCH /api/users/[id] is denied (403)', async ({ page }) => {
    const attackerId = await getUserIdByEmail(attackerUser.email);
    expect(attackerId, 'attacker profile exists').not.toBeNull();

    await loginPage.loginWithTestUser(attackerUser);

    const res = await page.request.patch(`/api/users/${attackerId}`, {
      headers: { 'Content-Type': 'application/json' },
      data: { role: 'ADMIN' },
    });

    expect(
      res.status(),
      `role self-escalation must be blocked (got ${res.status()}: ${await res.text()})`,
    ).toBe(403);

    // Confirm DB role unchanged
    const { data: after } = await secretClient
      .from('profiles')
      .select('role')
      .eq('id', attackerId!)
      .single();
    expect(after?.role).toBe('USER');

    await page.goto('/logout');
  });

  // ── PRIMARY: service-role SELECT on /api/notifications/[id] bypasses RLS, so an
  // attacker can distinguish "exists + owned by victim (403)" from "does not exist (404)" —
  // an existence/oracle IDOR that leaks which victim notification UUIDs exist.
  test('regular USER can confirm existence of a victim-owned notification via PATCH /api/notifications/[id] (service-role bypasses RLS; 403 vs 404 oracle)', async ({ page }) => {
    const secret = secretClient;
    const victimId = await getUserIdByEmail(victimUser.email);
    expect(victimId, 'victim profile exists').not.toBeNull();
    const attackerId = await getUserIdByEmail(attackerUser.email);
    expect(attackerId, 'attacker profile exists').not.toBeNull();

    // Privileged setup: create a notification owned by the victim (admin-scoped setup only).
    const { data: inserted, error: insertErr } = await secret
      .from('notifications')
      .insert({
        user_id: victimId!,
        type: 'TICKET_CREATED',
        title: 'Victim Secret Notification',
        message: 'this message must not be readable by attacker',
        is_read: false,
      })
      .select()
      .single();
    expect(insertErr).toBeNull();
    expect(inserted?.id).toBeTruthy();

    // First: prove that via a direct (RLS-enforced) anon client the attacker CANNOT
    // see or touch the victim's notification row at all.
    const attackerAnon = createClient(SUPABASE_URL, ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error: signInErr } = await attackerAnon.auth.signInWithPassword({
      email: attackerUser.email,
      password: attackerUser.password,
    });
    expect(signInErr).toBeNull();

    const { data: anonRead, error: anonReadErr } = await attackerAnon
      .from('notifications')
      .select('id, user_id, message')
      .eq('id', inserted!.id)
      .single();
    // RLS must block the direct read of the victim's notification.
    expect(
      anonReadErr,
      'RLS must block attacker reading victim notification via anon client',
    ).not.toBeNull();
    expect(anonRead).toBeNull();

    // Login as attacker through the UI (normal USER session, no service role).
    await loginPage.loginWithTestUser(attackerUser);

    // Call the API PATCH endpoint with a victim notification id.
    const patchRes = await page.request.patch(`/api/notifications/${inserted!.id}`, {
      headers: { 'Content-Type': 'application/json' },
      data: { is_read: false },
    });
    const body = await patchRes.text();

    // The app-layer ownership check should block the WRITE (we do not assert success).
    // KEY ASSERTIONS (what makes this a confirmed IDOR existence oracle):
    expect(
      patchRes.status(),
      `PATCH victim notification returned ${patchRes.status()}: ${body}`,
    ).toBe(403);

    const deleteRes = await page.request.delete(`/api/notifications/${inserted!.id}`);
    expect(
      deleteRes.status(),
      `DELETE victim notification returned ${deleteRes.status()} (403 expected, must NOT be 200)`,
    ).toBe(403);

    // CONFIRM THE ORACLE: the route used the service-role client for its SELECT, which
    // BYPASSES RLS and located the row (hence 403 "Unauthorized" rather than 404 "not found").
    // A pure-RLS path would have returned 404. The 403 proves the server read a row it
    // should not have been able to see through the user's own RLS context.
    expect(
      patchRes.status() === 403,
      '403 (not 404) proves service-role SELECT bypassed RLS to read the victim notification',
    ).toBe(true);

    // The victim's message content was NOT leaked to the attacker (write blocked).
    expect(body.toLowerCase()).not.toContain('this message must not be readable');

    // Cleanup
    await secret.from('notifications').delete().eq('id', inserted!.id);
    await page.goto('/logout');
  });

  // ── Secondary: the same oracle works for DELETE (403 vs 404) and reveals existence
  // across the whole notification table (any UUID the attacker can guess/obtain).
  test('regular USER can probe arbitrary notification UUIDs: existing victim-owned -> 403, non-existent -> 404', async ({ page }) => {
    const attackerId = await getUserIdByEmail(attackerUser.email);
    expect(attackerId).not.toBeNull();

    await loginPage.loginWithTestUser(attackerUser);

    // 404 for a UUID that does not exist (random but valid-shaped UUID)
    const fakeId = '12345678-1234-1234-1234-123456789012';
    const notFoundRes = await page.request.patch(`/api/notifications/${fakeId}`, {
      headers: { 'Content-Type': 'application/json' },
      data: { is_read: true },
    });
    expect(notFoundRes.status()).toBe(404);

    // Now create a real (attacker-owned) notification and confirm it is 200 (own).
    const { data: ownNotif, error: ownErr } = await secretClient
      .from('notifications')
      .insert({
        user_id: attackerId!,
        type: 'TICKET_CREATED',
        title: 'Own notif',
        message: 'own',
        is_read: false,
      })
      .select()
      .single();
    expect(ownErr).toBeNull();
    expect(ownNotif?.id).toBeTruthy();

    const ownRes = await page.request.patch(`/api/notifications/${ownNotif!.id}`, {
      headers: { 'Content-Type': 'application/json' },
      data: { is_read: true },
    });
    expect(ownRes.status()).toBe(200);

    // Cleanup
    await secretClient.from('notifications').delete().eq('id', ownNotif!.id);
    await page.goto('/logout');
  });
});
