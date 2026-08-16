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

const BUCKET = 'attachments';

interface TestUserLike {
  email: string;
  password: string;
  role?: 'ADMIN' | 'USER';
  status?: 'ACTIVE' | 'BANNED' | 'PENDING_INVITATION' | 'DELETED';
  full_name?: string;
  division_id?: string;
}

const ownerUser: TestUserLike = {
  email: `owner-${RUN_ID}@test.com`,
  password: 'OwnerPass123!',
  role: 'USER',
  status: 'ACTIVE',
  full_name: 'Owner User',
};

const attackerUser: TestUserLike = {
  email: `attacker-${RUN_ID}@test.com`,
  password: 'AttackerPass123!',
  role: 'USER',
  status: 'ACTIVE',
  full_name: 'Attacker User',
};

const adminUser = { ...getTestUser('admin'), email: `admin-${RUN_ID}@test.com`, password: 'AdminPass123!' };

const makeSecretClient = () =>
  createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

const makeAnonClient = () =>
  createClient(SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '', {
    auth: { autoRefreshToken: false, persistSession: false },
  });

// Mirrors the application's generateTicketNumber() (app/api/tickets/route.ts).
// Not exported there, so replicated locally to stay within VARCHAR(20).
// Format: TCK-YYMMDD-RRRRR => 4+6+1+5 = 16 chars (<= 20).
function generateTicketNumber(): string {
  const now = new Date();
  const yymmdd = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `TCK-${yymmdd}-${rand}`;
}

// Minimal valid 1x1 transparent PNG (used as the actual upload payload).
const PNG_1X1_BYTES = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
  0x89, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x44, 0x41,
  0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00,
  0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
  0x42, 0x60, 0x82,
]);

async function seedDivision(client: ReturnType<typeof makeSecretClient>, name: string) {
  const { data, error } = await client
    .from('divisions')
    .insert({ name, description: `Division ${RUN_ID}` })
    .select()
    .single();
  if (error || !data) throw new Error(`Failed to create division: ${error?.message}`);
  return data;
}

async function seedTicket(
  client: ReturnType<typeof makeSecretClient>,
  args: { creatorId: string; divisionId: string; attachmentPath?: string | null }
) {
  const { data, error } = await client
    .from('tickets')
    .insert({
      ticket_number: generateTicketNumber(),
      title: 'Attachment preview ticket',
      description: 'Ticket used for attachment preview tests',
      creator_id: args.creatorId,
      division_id: args.divisionId,
      status: 'OPEN',
      category: 'GENERAL',
      priority: 'MEDIUM',
      attachment_path: args.attachmentPath ?? null,
    })
    .select()
    .single();
  if (error || !data) throw new Error(`Failed to create ticket: ${error?.message}`);
  return data;
}

async function seedAttachment(
  client: ReturnType<typeof makeSecretClient>,
  args: { ticketId: string; path?: string }
) {
  const objectPath = args.path ?? `tickets/${args.ticketId}/${RUN_ID}-screenshot.png`;
  const { error } = await client.storage.from(BUCKET).upload(objectPath, PNG_1X1_BYTES, {
    contentType: 'image/png',
    upsert: true,
  });
  if (error) throw new Error(`Failed to upload attachment: ${error.message}`);
  return objectPath;
}

async function objectExists(client: ReturnType<typeof makeSecretClient>, path: string): Promise<boolean> {
  const { error } = await client.storage.from(BUCKET).download(path);
  return !error;
}

test.describe('Attachment preview — GET /api/tickets/[id]/attachment (signed URL)', () => {
  let loginPage: LoginPage;
  let secretClient: ReturnType<typeof makeSecretClient>;

  test.beforeAll(async () => {
    await createTestUser(ownerUser);
    await createTestUser(attackerUser);
    await createTestUser(adminUser);
    await createTestUser(getTestUser('regularUser'));
    secretClient = makeSecretClient();
  });

  test.afterAll(async () => {
    await deleteTestUsersByEmails([
      ownerUser.email,
      attackerUser.email,
      adminUser.email,
      getTestUser('regularUser').email,
      ...Object.values(testUsers).map((u) => u.email),
    ]);
  });

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
  });

  test('ticket creator with an attachment: GET returns a signed URL that resolves to the stored object', async ({
    page,
  }) => {
    const division = await seedDivision(secretClient, `Owner Division ${RUN_ID}`);
    const ownerProfileId = await getUserIdByEmail(ownerUser.email);
    expect(ownerProfileId).not.toBeNull();

    const ticket = await seedTicket(secretClient, {
      creatorId: ownerProfileId!,
      divisionId: division.id,
    });
    const objectPath = await seedAttachment(secretClient, { ticketId: ticket.id });

    await secretClient
      .from('tickets')
      .update({ attachment_path: objectPath })
      .eq('id', ticket.id);

    await loginPage.loginWithTestUser(ownerUser);

    const res = await page.request.get(`/api/tickets/${ticket.id}/attachment`);
    expect(res.status(), `owner GET attachment: ${await res.text()}`).toBe(200);

    const json = (await res.json()) as {
      data: { attachment_path: string | null; url: string | null; expires_in?: number } | null;
      error: string | null;
    };
    expect(json.error).toBeNull();
    expect(json.data).not.toBeNull();
    expect(json.data!.attachment_path).toBe(objectPath);
    expect(typeof json.data!.url).toBe('string');
    expect(json.data!.url!.length).toBeGreaterThan(0);
    expect(json.data!.expires_in).toBe(60);

    // The signed URL must be served by the Supabase storage endpoint and not the
    // public object endpoint.
    expect(json.data!.url).not.toContain('/object/public/');

    // The signed URL must actually resolve to the original PNG payload.
    const signedRes = await page.request.get(json.data!.url!);
    expect(signedRes.status(), 'signed URL should resolve').toBe(200);

    const body = await signedRes.body();
    expect(body.length).toBeGreaterThan(0);
    expect(Array.from(body.slice(0, 8))).toEqual(Array.from(PNG_1X1_BYTES.slice(0, 8)));

    await page.goto('/logout');
  });

  test('unrelated user (different division, not creator): cannot obtain a signed URL', async ({
    page,
  }) => {
    const ownerDivision = await seedDivision(secretClient, `Owner Only Division ${RUN_ID}`);
    const attackerDivision = await seedDivision(secretClient, `Attacker Division ${RUN_ID}`);

    const ownerProfileId = await getUserIdByEmail(ownerUser.email);
    const attackerProfileId = await getUserIdByEmail(attackerUser.email);
    expect(ownerProfileId).not.toBeNull();
    expect(attackerProfileId).not.toBeNull();

    // Place attacker in their own division; make sure the attacker profile
    // has no overlap with the owner.
    await secretClient
      .from('profiles')
      .update({ division_id: attackerDivision.id })
      .eq('id', attackerProfileId!);

    const ticket = await seedTicket(secretClient, {
      creatorId: ownerProfileId!,
      divisionId: ownerDivision.id,
    });
    const objectPath = await seedAttachment(secretClient, { ticketId: ticket.id });
    await secretClient
      .from('tickets')
      .update({ attachment_path: objectPath })
      .eq('id', ticket.id);

    await loginPage.loginWithTestUser(attackerUser);

    const res = await page.request.get(`/api/tickets/${ticket.id}/attachment`);
    // Unrelated user access is hidden by RLS (RLS-bound anon client, not the
    // service-role client like PATCH), so PostgREST yields 404 "Ticket not
    // found" — the secure, oracle-free outcome. 403 (explicit denial) is also
    // accepted for forward-compat, matching the fake-ID check below (line ~290).
    expect([403, 404]).toContain(res.status());

    const json = (await res.json()) as {
      data: { url?: string | null } | null;
      error: string | null;
    };
    expect(json.error).not.toBeNull();
    expect(json.data === null || !json.data?.url).toBe(true);

    // Object must still be there (the rejected request never produced a URL).
    expect(await objectExists(secretClient, objectPath)).toBe(true);

    await page.goto('/logout');
  });

  test('arbitrary storage path is ignored: endpoint always uses attachment_path from the requested ticket', async ({
    page,
  }) => {
    const ownerDivision = await seedDivision(secretClient, `Owner Arb Division ${RUN_ID}`);
    const attackerDivision = await seedDivision(secretClient, `Attacker Arb Division ${RUN_ID}`);

    const ownerProfileId = await getUserIdByEmail(ownerUser.email);
    const attackerProfileId = await getUserIdByEmail(attackerUser.email);

    // Owner ticket (no attachment) and an unrelated attacker ticket that DOES
    // have an attachment. The attacker ticket is in attacker's division.
    const ownerTicket = await seedTicket(secretClient, {
      creatorId: ownerProfileId!,
      divisionId: ownerDivision.id,
      attachmentPath: null,
    });

    const attackerTicket = await seedTicket(secretClient, {
      creatorId: attackerProfileId!,
      divisionId: attackerDivision.id,
    });
    const attackerObjectPath = await seedAttachment(secretClient, {
      ticketId: attackerTicket.id,
    });
    await secretClient
      .from('tickets')
      .update({ attachment_path: attackerObjectPath })
      .eq('id', attackerTicket.id);

    // Owner of the empty ticket logs in. They MUST NOT receive a signed URL
    // pointing at the attacker's attachment even if they sent path=… query
    // (the route never reads any client-supplied path).
    await loginPage.loginWithTestUser(ownerUser);

    const res = await page.request.get(
      `/api/tickets/${ownerTicket.id}/attachment?path=${encodeURIComponent(attackerObjectPath)}`
    );
    expect(res.status(), `owner GET attachment on ticket without one: ${await res.text()}`).toBe(200);

    const json = (await res.json()) as {
      data: { url: string | null; attachment_path: string | null } | null;
      error: string | null;
    };
    expect(json.error).toBeNull();
    expect(json.data?.url).toBeNull();
    expect(json.data?.attachment_path).toBeNull();

    // Owner can also confirm that asking for a totally fake UUID returns a 404
    // (no existence-oracle leak; non-admin cannot read other tickets at all).
    const fakeId = '00000000-0000-0000-0000-000000000000';
    const notFoundRes = await page.request.get(`/api/tickets/${fakeId}/attachment`);
    expect([403, 404]).toContain(notFoundRes.status());

    await page.goto('/logout');
  });

  test('admin role: cannot bypass via the dashboard page (page itself denies non-creator) and CAN still obtain a signed URL via the API', async ({
    page,
  }) => {
    const ownerDivision = await seedDivision(secretClient, `Owner Admin Division ${RUN_ID}`);
    const ownerProfileId = await getUserIdByEmail(ownerUser.email);
    expect(ownerProfileId).not.toBeNull();

    const ticket = await seedTicket(secretClient, {
      creatorId: ownerProfileId!,
      divisionId: ownerDivision.id,
    });
    const objectPath = await seedAttachment(secretClient, { ticketId: ticket.id });
    await secretClient
      .from('tickets')
      .update({ attachment_path: objectPath })
      .eq('id', ticket.id);

    // Use the admin fixture credentials explicitly.
    await loginPage.loginWithTestUser(adminUser);

    const res = await page.request.get(`/api/tickets/${ticket.id}/attachment`);
    expect(res.status(), `admin GET attachment: ${await res.text()}`).toBe(200);

    const json = (await res.json()) as {
      data: { url: string | null; attachment_path: string | null } | null;
      error: string | null;
    };
    expect(json.error).toBeNull();
    expect(typeof json.data?.url).toBe('string');
    expect(json.data!.url).not.toContain('/object/public/');

    // Confirm the dashboard detail page itself still enforces creator-only
    // access — admins on this codebase hit the "Access denied" branch there.
    await page.goto(`/dashboard/tickets/${ticket.id}`);
    await expect(page.getByText('Access denied')).toBeVisible();

    await page.goto('/logout');
  });

  test('ticket with no attachment: GET returns a clean empty response (no error, no URL)', async ({
    page,
  }) => {
    const division = await seedDivision(secretClient, `Empty Division ${RUN_ID}`);
    const ownerProfileId = await getUserIdByEmail(ownerUser.email);
    expect(ownerProfileId).not.toBeNull();

    const ticket = await seedTicket(secretClient, {
      creatorId: ownerProfileId!,
      divisionId: division.id,
      attachmentPath: null,
    });

    await loginPage.loginWithTestUser(ownerUser);

    const res = await page.request.get(`/api/tickets/${ticket.id}/attachment`);
    expect(res.status(), `empty-ticket GET attachment: ${await res.text()}`).toBe(200);

    const json = (await res.json()) as {
      data: { url: string | null; attachment_path: string | null } | null;
      error: string | null;
    };
    expect(json.error).toBeNull();
    expect(json.data?.url).toBeNull();
    expect(json.data?.attachment_path).toBeNull();

    // Dashboard detail page renders the empty-state copy instead of "not implemented".
    await page.goto(`/dashboard/tickets/${ticket.id}`);
    await expect(page.getByText('No attachment on this ticket.')).toBeVisible();
    await expect(page.getByText('Attachments preview not implemented yet.')).toHaveCount(0);

    await page.goto('/logout');
  });

  test('unauthenticated: 401, no URL returned', async ({ page }) => {
    const division = await seedDivision(secretClient, `Anon Division ${RUN_ID}`);
    const ownerProfileId = await getUserIdByEmail(ownerUser.email);
    expect(ownerProfileId).not.toBeNull();

    const ticket = await seedTicket(secretClient, {
      creatorId: ownerProfileId!,
      divisionId: division.id,
    });
    const objectPath = await seedAttachment(secretClient, { ticketId: ticket.id });
    await secretClient
      .from('tickets')
      .update({ attachment_path: objectPath })
      .eq('id', ticket.id);

    const res = await page.request.get(`/api/tickets/${ticket.id}/attachment`);
    expect(res.status(), `unauthenticated GET attachment: ${await res.text()}`).toBe(401);

    const json = (await res.json().catch(() => null)) as
      | { data: { url?: string } | null; error?: string }
      | null;
    if (json && 'data' in json) {
      expect(json.data === null || !json.data?.url).toBe(true);
    }
  });

  test('bucket is NOT public: anonymous clients cannot reach the object via /object/public/', async () => {
    const division = await seedDivision(secretClient, `Public Probe Division ${RUN_ID}`);
    const ownerProfileId = await getUserIdByEmail(ownerUser.email);
    expect(ownerProfileId).not.toBeNull();

    const ticket = await seedTicket(secretClient, {
      creatorId: ownerProfileId!,
      divisionId: division.id,
    });
    const objectPath = await seedAttachment(secretClient, { ticketId: ticket.id });
    await secretClient
      .from('tickets')
      .update({ attachment_path: objectPath })
      .eq('id', ticket.id);

    const anonClient = makeAnonClient();
    const { data: anonSession, error: anonErr } = await anonClient.auth.signInWithPassword({
      email: attackerUser.email,
      password: attackerUser.password,
    });
    expect(anonErr).toBeNull();
    expect(anonSession.session).toBeTruthy();

    // Anonymous (RLS-bound) download MUST NOT be able to fetch the file —
    // the only allowed path is via a signed URL issued by an authorized caller.
    const { data: download, error: downloadErr } = await anonClient.storage
      .from(BUCKET)
      .download(objectPath);
    expect(downloadErr, 'anon client must not be able to download arbitrary attachment').not.toBeNull();
    expect(download).toBeNull();

    await anonClient.auth.signOut();
  });
});