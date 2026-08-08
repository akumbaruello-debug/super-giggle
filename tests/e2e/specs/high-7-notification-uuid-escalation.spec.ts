import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { LoginPage } from '../page-objects/login.page';
import { testUsers, getTestUser } from '../fixtures/test-users';
import { createTestUser, deleteTestUsersByEmails, getUserIdByEmail } from '../helpers/database.helper';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const GUARD_PATH = '/api/test-notification-guard';

test.describe('HIGH-7 — Notification UUID Error (undefined reaching a UUID field)', () => {
  let loginPage: LoginPage;

  test.beforeAll(async () => {
    await createTestUser(getTestUser('regularUser'));
    await createTestUser(getTestUser('admin'));
  });

  test.afterAll(async () => {
    await deleteTestUsersByEmails(Object.values(testUsers).map((u) => u.email));
  });

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
  });

  test('regular user is denied the guard route (admin-only instrumentation)', async ({ page }) => {
    const regularUser = getTestUser('regularUser');
    await loginPage.loginWithTestUser(regularUser);

    const res = await page.request.post(GUARD_PATH, {
      headers: { 'Content-Type': 'application/json' },
      data: {
        mode: 'createNotification',
        user_id: undefined,
        ticket_id: undefined,
        type: 'TICKET_CREATED',
        title: 't',
        message: 'm',
      },
    });
    expect(res.status()).toBe(403);
  });

  test('admin createNotification rejects user_id=null/undefined BEFORE the DB layer (no 23502)', async ({ page }) => {
    // BEFORE the fix: the JS client serialized undefined -> NULL, producing:
    //   "null value in column \"user_id\" of relation \"notifications\" violates not-null constraint" (23502)
    // which surfaced as a generic 500 / "undefined reaching a UUID field" to callers.
    // AFTER the fix: is 400 with a clear "user_id is required" message.
    const adminUser = getTestUser('admin');
    await loginPage.loginWithTestUser(adminUser);

    const cases = [undefined, null, ''];
    for (const bad of cases) {
      const res = await page.request.post(GUARD_PATH, {
        headers: { 'Content-Type': 'application/json' },
        data: {
          mode: 'createNotification',
          user_id: bad,
          ticket_id: undefined,
          type: 'TICKET_CREATED',
          title: 't',
          message: 'm',
        },
      });
      expect(res.status(), `user_id=${String(bad)} should be 400`).toBe(400);
      const body = await res.json();
      expect(body.error, `user_id=${String(bad)} error message`).toMatch(/user_id is required/);
    }
  });

  test('admin createNotification with a valid user_id still succeeds (regression check)', async ({ page }) => {
    const adminUser = getTestUser('admin');
    await loginPage.loginWithTestUser(adminUser);

    const adminId = await getUserIdByEmail(adminUser.email);
    expect(adminId).not.toBeNull();

    const res = await page.request.post(GUARD_PATH, {
      headers: { 'Content-Type': 'application/json' },
      data: {
        mode: 'createNotification',
        user_id: adminId,
        ticket_id: undefined,
        type: 'TICKET_CREATED',
        title: 'OK Title',
        message: 'OK message',
      },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.data?.user_id).toBe(adminId);

    // Cleanup: delete the inserted row so tests stay idempotent.
    if (body.data?.id) {
      const secret = process.env.SUPABASE_SECRET_KEY || '';
      const sup = createClient(SUPABASE_URL, secret, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      await sup.from('notifications').delete().eq('id', body.data.id);
    }
  });

  test('admin createNotificationIfNotExists propagates the validation error (no silent NULL insert)', async ({ page }) => {
    const adminUser = getTestUser('admin');
    await loginPage.loginWithTestUser(adminUser);

    const res = await page.request.post(GUARD_PATH, {
      headers: { 'Content-Type': 'application/json' },
      data: {
        mode: 'createNotificationIfNotExists',
        user_id: undefined,
        ticket_id: undefined,
        type: 'TICKET_CREATED',
        title: 't',
        message: 'm',
        metadata: {},
      },
    });
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/user_id is required/);
  });

  test('DB trigger notify_ticket_status_change still works end-to-end (live path unaffected)', async ({ page }) => {
    // The trigger uses NEW.creator_id (NOT NULL column) and only fires when status changes.
    // This test confirms the live trigger path does not regress after the service-layer fix.
    const adminUser = getTestUser('admin');
    await loginPage.loginWithTestUser(adminUser);

    const secret = process.env.SUPABASE_SECRET_KEY || '';
    const sup = createClient(SUPABASE_URL, secret, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const adminId = await getUserIdByEmail(adminUser.email);
    expect(adminId).not.toBeNull();

    const { data: div } = await sup
      .from('divisions')
      .insert({ name: `HIGH-7 Div ${Date.now()}`, description: 'probe' })
      .select()
      .single();
    expect(div?.id).toBeTruthy();

    const ticketNumber = `IT-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`;
    const { data: ticket, error: terr } = await sup
      .from('tickets')
      .insert({
        ticket_number: ticketNumber,
        title: 'HIGH-7 trigger probe',
        description: 'desc',
        creator_id: adminId,
        division_id: div!.id,
        category: 'GENERAL',
        priority: 'MEDIUM',
        status: 'OPEN',
      })
      .select()
      .single();
    expect(terr).toBeNull();
    expect(ticket?.id).toBeTruthy();

    const updateRes = await page.request.patch(`/api/tickets/${ticket!.id}`, {
      headers: { 'Content-Type': 'application/json' },
      data: { status: 'PROCESS' },
    });
    expect(updateRes.ok()).toBeTruthy();

    const { data: notifs } = await sup
      .from('notifications')
      .select('id, user_id, ticket_id, type')
      .eq('ticket_id', ticket!.id)
      .eq('type', 'STATUS_UPDATED');
    expect(notifs?.length).toBeGreaterThanOrEqual(1);
    expect(notifs![0].user_id).toBe(adminId);

    await sup.from('notifications').delete().eq('ticket_id', ticket!.id);
    await sup.from('tickets').delete().eq('id', ticket!.id);
    await sup.from('divisions').delete().eq('id', div!.id);
  });
});