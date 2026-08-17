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

const attackerUser: TestUserLike = {
  email: `ticket-oracle-attacker-${RUN_ID}@test.com`,
  password: 'AttackerPass123!',
  role: 'USER',
  status: 'ACTIVE',
  full_name: 'Ticket Oracle Attacker',
};

const victimUser: TestUserLike = {
  email: `ticket-oracle-victim-${RUN_ID}@test.com`,
  password: 'VictimPass123!',
  role: 'USER',
  status: 'ACTIVE',
  full_name: 'Ticket Oracle Victim',
};

interface TestUserLike {
  email: string;
  password: string;
  role?: 'ADMIN' | 'USER';
  status?: 'ACTIVE' | 'BANNED' | 'PENDING_INVITATION' | 'DELETED';
  full_name?: string;
  division_id?: string;
}

const makeSecretClient = () =>
  createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

test.describe('MED-13 — Ticket existence oracle: service-role SELECT on PATCH /api/tickets/[id] bypasses RLS and canAccessTicket only checks creator_id (not division), producing 403 vs 404', () => {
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

  test('regular USER cannot confirm existence of a victim-owned ticket via PATCH (user-scoped client enforces RLS; both victim and nonexistent tickets return 404)', async ({ page }) => {
    const victimId = await getUserIdByEmail(victimUser.email);
    expect(victimId, 'victim profile exists').not.toBeNull();
    const attackerId = await getUserIdByEmail(attackerUser.email);
    expect(attackerId, 'attacker profile exists').not.toBeNull();

    const { data: victimDivision, error: divErr } = await secretClient
      .from('divisions')
      .insert({
        name: `Victim Division ${RUN_ID}`,
        description: 'Division attacker has no legitimate access to',
      })
      .select()
      .single();
    expect(divErr).toBeNull();
    expect(victimDivision?.id).toBeTruthy();

    const { data: victimTicket, error: ticketErr } = await secretClient
      .from('tickets')
      .insert({
        ticket_number: `TKT-${RUN_ID}`,
        title: 'Victim Private Ticket',
        description: 'Private ticket belonging to the victim',
        creator_id: victimId!,
        division_id: victimDivision!.id,
        status: 'OPEN',
        category: 'GENERAL',
        priority: 'MEDIUM',
      })
      .select()
      .single();
    expect(ticketErr).toBeNull();
    expect(victimTicket?.id).toBeTruthy();

    const attackerAnon = createClient(SUPABASE_URL, ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error: signInError } = await attackerAnon.auth.signInWithPassword({
      email: attackerUser.email,
      password: attackerUser.password,
    });
    expect(signInError).toBeNull();

    const { data: anonRead, error: anonReadErr } = await attackerAnon
      .from('tickets')
      .select('id, title, creator_id, division_id')
      .eq('id', victimTicket!.id)
      .single();
    expect(
      anonReadErr,
      'RLS must block attacker reading victim ticket via anon client (different division, not creator)'
    ).not.toBeNull();
    expect(anonRead).toBeNull();

    await loginPage.loginWithTestUser(attackerUser);

    const patchRes = await page.request.patch(`/api/tickets/${victimTicket!.id}`, {
      headers: { 'Content-Type': 'application/json' },
      data: { status: 'PROCESS' },
    });
    const body = await patchRes.text();

    expect(
      patchRes.status(),
      `PATCH victim ticket should return 404 to collapse existence oracle, got: ${body}`
    ).toBe(404);

    expect(body.toLowerCase()).not.toContain('victim private ticket');

    await secretClient.from('tickets').delete().eq('id', victimTicket!.id);
    await secretClient.from('divisions').delete().eq('id', victimDivision!.id);
    await page.goto('/logout');
  });

  test('regular USER can probe arbitrary ticket UUIDs: existing victim-owned -> 404, non-existent -> 404, own ticket -> 200', async ({ page }) => {
    await loginPage.loginWithTestUser(attackerUser);

    const fakeId = '12345678-1234-1234-1234-123456789012';
    const notFoundRes = await page.request.patch(`/api/tickets/${fakeId}`, {
      headers: { 'Content-Type': 'application/json' },
      data: { status: 'PROCESS' },
    });
    expect(notFoundRes.status()).toBe(404);

    const attackerId = await getUserIdByEmail(attackerUser.email);
    const { data: ownDivision } = await secretClient
      .from('divisions')
      .insert({
        name: `Attacker Div ${RUN_ID}`,
        description: 'Attacker own division',
      })
      .select()
      .single();
    expect(ownDivision?.id).toBeTruthy();

    const { error: assignErr } = await secretClient
      .from('profiles')
      .update({ division_id: ownDivision!.id })
      .eq('id', attackerId!);
    expect(assignErr).toBeNull();

    const { data: ownTicket, error: ownErr } = await secretClient
      .from('tickets')
      .insert({
        ticket_number: `OWN-${RUN_ID}`,
        title: 'Own ticket',
        description: 'desc',
        creator_id: attackerId!,
        division_id: ownDivision!.id,
        status: 'OPEN',
        category: 'GENERAL',
        priority: 'MEDIUM',
      })
      .select()
      .single();
    expect(ownErr).toBeNull();
    expect(ownTicket?.id).toBeTruthy();

    const ownRes = await page.request.patch(`/api/tickets/${ownTicket!.id}`, {
      headers: { 'Content-Type': 'application/json' },
      data: { status: 'PROCESS' },
    });
    expect(ownRes.status()).toBe(200);

    await secretClient.from('profiles').update({ division_id: null }).eq('id', attackerId!);
    await secretClient.from('tickets').delete().eq('id', ownTicket!.id);
    await secretClient.from('divisions').delete().eq('id', ownDivision!.id);
    await page.goto('/logout');
  });
});
