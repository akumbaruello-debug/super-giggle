import { test, expect } from '@playwright/test';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { LoginPage } from '../page-objects/login.page';
import { getTestUser } from '../fixtures/test-users';
import {
  createTestUser,
  deleteTestUsersByEmails,
  getUserIdByEmail,
} from '../helpers/database.helper';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY || '';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

const BUCKET = 'attachments';
const RUN_ID = Date.now().toString().slice(-3);

const makeSecretClient = (): SupabaseClient =>
  createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

async function createUserClient(email: string, password: string): Promise<SupabaseClient> {
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  expect(error).toBeNull();
  expect(data.session).toBeTruthy();
  return client;
}

function generateTicketNumber(): string {
  const now = new Date();
  const yymmdd = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `H8T-${yymmdd}-${rand}`;
}

async function checkObject(path: string): Promise<{ exists: boolean; content: string | null }> {
  const secretClient = makeSecretClient();
  const { data, error } = await secretClient.storage.from(BUCKET).download(path);
  if (error || !data) {
    return { exists: false, content: null };
  }
  const content = await data.text();
  return { exists: true, content };
}

async function createTicket(
  secretClient: SupabaseClient,
  ownerId: string,
  divisionId: string | null,
  suffix: string
): Promise<string> {
  const finalDivisionId = divisionId || (await getSharedDivision(secretClient));

  const { data: ticket, error } = await secretClient
    .from('tickets')
    .insert({
      ticket_number: generateTicketNumber(),
      title: `HIGH-8 Ticket ${suffix}`,
      description: `Ticket for HIGH-8 ${suffix}`,
      creator_id: ownerId,
      division_id: finalDivisionId,
      status: 'OPEN',
      category: 'GENERAL',
      priority: 'MEDIUM',
    })
    .select('id')
    .single();

  expect(error).toBeNull();
  expect(ticket?.id).toBeTruthy();
  return ticket!.id;
}

async function getSharedDivision(secretClient: SupabaseClient): Promise<string> {
  const { data: division } = await secretClient
    .from('divisions')
    .select('id')
    .eq('name', `H8-${RUN_ID}-Division`)
    .maybeSingle();

  if (division?.id) {
    return division.id;
  }

  const { data: created, error: divErr } = await secretClient
    .from('divisions')
    .insert({
      name: `H8-${RUN_ID}-Division`,
      description: 'Division for HIGH-8 tests',
    })
    .select('id')
    .single();

  expect(divErr).toBeNull();
  expect(created?.id).toBeTruthy();
  return created!.id;
}

async function ensureProfileDivision(secretClient: SupabaseClient, userId: string): Promise<string> {
  const { data: profile } = await secretClient
    .from('profiles')
    .select('division_id')
    .eq('id', userId)
    .single();

  if (profile?.division_id) {
    return profile.division_id;
  }

  const divisionId = await getSharedDivision(secretClient);
  const { error: updateError } = await secretClient
    .from('profiles')
    .update({ division_id: divisionId })
    .eq('id', userId);
  expect(updateError).toBeNull();
  return divisionId;
}

test.describe('HIGH-8 — Storage authorization is enforced: ticket ownership checks', () => {
  let loginPage: LoginPage;
  let secretClient: SupabaseClient;

  const victimUser = getTestUser('regularUser');
  const sameDivUser = {
    email: `same-div-${RUN_ID}@test.com`,
    password: 'SameDivPass123!',
    role: 'USER' as const,
    status: 'ACTIVE' as const,
    full_name: 'Test Same Division User',
  };
  const diffDivUser = {
    email: `diff-div-${RUN_ID}@test.com`,
    password: 'DiffDivPass123!',
    role: 'USER' as const,
    status: 'ACTIVE' as const,
    full_name: 'Test Different Division User',
  };
  const adminUser = getTestUser('admin');

  test.beforeAll(async () => {
    await createTestUser(adminUser);
    await createTestUser(victimUser);
    await createTestUser(sameDivUser);
    await createTestUser(diffDivUser);
    secretClient = makeSecretClient();

    const victimId = await getUserIdByEmail(victimUser.email);
    const sameDivUserId = await getUserIdByEmail(sameDivUser.email);
    const diffDivUserId = await getUserIdByEmail(diffDivUser.email);

    expect(victimId).not.toBeNull();
    expect(sameDivUserId).not.toBeNull();
    expect(diffDivUserId).not.toBeNull();

    const sharedDivId = await ensureProfileDivision(secretClient, victimId!);
    const { error: err1 } = await secretClient
      .from('profiles')
      .update({ division_id: sharedDivId })
      .eq('id', sameDivUserId);
    expect(err1).toBeNull();

    const diffDivId = await secretClient
      .from('divisions')
      .insert({
        name: `H8-Diff-${RUN_ID}-Division`,
        description: 'Different division for HIGH-8 tests',
      })
      .select('id')
      .single();
    expect(diffDivId.error).toBeNull();
    const { error: err2 } = await secretClient
      .from('profiles')
      .update({ division_id: diffDivId.data!.id })
      .eq('id', diffDivUserId);
    expect(err2).toBeNull();
  });

  test.afterAll(async () => {
    await deleteTestUsersByEmails([
      adminUser.email,
      victimUser.email,
      sameDivUser.email,
      diffDivUser.email,
    ]);
    await secretClient.from('divisions').delete().like('name', `H8-%`);
    await secretClient.from('tickets').delete().like('ticket_number', `H8T-${RUN_ID}-%`);
  });

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
  });

  test('POST: creator can upload to their own ticket path — API returns 200, file stored', async ({
    page,
  }) => {
    const creatorId = await getUserIdByEmail(victimUser.email);
    const ticketId = await createTicket(secretClient, creatorId!, null, 'creator');

    await loginPage.loginWithTestUser(victimUser);

    const targetPath = `tickets/${ticketId}/${RUN_ID}-creator-file.png`;
    const fileContent = 'MY OWN ATTACHMENT';

    const res = await page.request.post('/api/upload', {
      multipart: {
        file: {
          name: 'my-file.png',
          mimeType: 'image/png',
          buffer: Buffer.from(fileContent),
        },
        path: targetPath,
      },
    });

    expect(res.status(), `upload should succeed (got ${res.status()})`).toBe(200);

    const check = await checkObject(targetPath);
    expect(check.exists).toBe(true);
    expect(check.content).toBe(fileContent);

    await secretClient.storage.from(BUCKET).remove([targetPath]);
    await page.goto('/logout');
  });

  test('POST: same-division non-creator cannot upload to ticket path — API returns 403, file not stored', async ({
    page,
  }) => {
    const creatorId = await getUserIdByEmail(victimUser.email);
    const ticketId = await createTicket(secretClient, creatorId!, null, 'same-div');

    await loginPage.loginWithTestUser(sameDivUser);

    const targetPath = `tickets/${ticketId}/${RUN_ID}-same-div-file.png`;
    const res = await page.request.post('/api/upload', {
      multipart: {
        file: {
          name: 'evil.png',
          mimeType: 'image/png',
          buffer: Buffer.from('unauthorized same div'),
        },
        path: targetPath,
      },
    });

    expect(res.status()).toBe(403);
    const check = await checkObject(targetPath);
    expect(check.exists).toBe(false);

    await page.goto('/logout');
  });

  test('POST: different-division user cannot upload to ticket path — API returns 403, file not stored', async ({
    page,
  }) => {
    const creatorId = await getUserIdByEmail(victimUser.email);
    const ticketId = await createTicket(secretClient, creatorId!, null, 'diff-div');

    await loginPage.loginWithTestUser(diffDivUser);

    const targetPath = `tickets/${ticketId}/${RUN_ID}-diff-div-file.png`;
    const res = await page.request.post('/api/upload', {
      multipart: {
        file: {
          name: 'evil.png',
          mimeType: 'image/png',
          buffer: Buffer.from('unauthorized diff div'),
        },
        path: targetPath,
      },
    });

    expect(res.status()).toBe(403);
    const check = await checkObject(targetPath);
    expect(check.exists).toBe(false);

    await page.goto('/logout');
  });

  test('POST: admin can upload to any ticket path — API returns 200, file stored', async ({
    page,
  }) => {
    const creatorId = await getUserIdByEmail(victimUser.email);
    const ticketId = await createTicket(secretClient, creatorId!, null, 'admin-upload');

    await loginPage.loginWithTestUser(adminUser);

    const targetPath = `tickets/${ticketId}/${RUN_ID}-admin-file.png`;
    const fileContent = 'ADMIN ATTACHMENT';

    const res = await page.request.post('/api/upload', {
      multipart: {
        file: {
          name: 'admin.png',
          mimeType: 'image/png',
          buffer: Buffer.from(fileContent),
        },
        path: targetPath,
      },
    });

    expect(res.status()).toBe(200);
    const check = await checkObject(targetPath);
    expect(check.exists).toBe(true);

    await secretClient.storage.from(BUCKET).remove([targetPath]);
    await page.goto('/logout');
  });

  test('POST: unauthenticated user cannot upload — API returns 401', async ({
    page,
  }) => {
    const creatorId = await getUserIdByEmail(victimUser.email);
    const ticketId = await createTicket(secretClient, creatorId!, null, 'unauthenticated');
    const targetPath = `tickets/${ticketId}/${RUN_ID}-unauth-file.png`;

    const res = await page.request.post('/api/upload', {
      multipart: {
        file: {
          name: 'evil.png',
          mimeType: 'image/png',
          buffer: Buffer.from('unauthenticated'),
        },
        path: targetPath,
      },
    });

    expect(res.status()).toBe(401);
    const check = await checkObject(targetPath);
    expect(check.exists).toBe(false);
  });

  test('POST: malformed path is rejected with 400', async ({ page }) => {
    await loginPage.loginWithTestUser(getTestUser('regularUser'));

    const res = await page.request.post('/api/upload', {
      multipart: {
        file: {
          name: 'evil.png',
          mimeType: 'image/png',
          buffer: Buffer.from('evil'),
        },
        path: 'notickets/deadbeef-0000-0000-0000-123456789012/evil.png',
      },
    });

    expect(res.status()).toBe(400);

    await page.goto('/logout');
  });

  test('DELETE: malformed path is rejected with 400', async ({ page }) => {
    await loginPage.loginWithTestUser(getTestUser('regularUser'));

    const res = await page.request.delete('/api/upload', {
      multipart: {
        paths: 'notickets/deadbeef-0000-0000-0000-123456789012/evil.png',
      },
    });

    expect(res.status()).toBe(400);

    await page.goto('/logout');
  });

  test('DELETE: multi-path request is rejected before any deletion if one path is unauthorized', async ({ page }) => {
    const attacker = getTestUser('regularUser');
    const victim = getTestUser('admin');

    const attackerId = await getUserIdByEmail(attacker.email);
    const victimId = await getUserIdByEmail(victim.email);
    expect(attackerId, 'attacker profile exists').not.toBeNull();
    expect(victimId, 'victim profile exists').not.toBeNull();

    await ensureProfileDivision(secretClient, attackerId!);
    await ensureProfileDivision(secretClient, victimId!);

    const attackerTicketId = await createTicket(secretClient, attackerId!, null, 'multi-auth');
    const victimTicketId = await createTicket(secretClient, victimId!, null, 'multi-victim');

    const authorizedPath = `tickets/${attackerTicketId}/${RUN_ID}-authorized.png`;
    const unauthorizedPath = `tickets/${victimTicketId}/${RUN_ID}-unauthorized.png`;
    const authorizedContent = 'AUTHORIZED FILE CONTENT';
    const unauthorizedContent = 'VICTIM SECRET DATA';

    const { error: authUploadErr } = await secretClient.storage
      .from(BUCKET)
      .upload(authorizedPath, Buffer.from(authorizedContent), {
        contentType: 'image/png',
        upsert: false,
      });
    expect(authUploadErr).toBeNull();

    const { error: unauthUploadErr } = await secretClient.storage
      .from(BUCKET)
      .upload(unauthorizedPath, Buffer.from(unauthorizedContent), {
        contentType: 'image/png',
        upsert: false,
      });
    expect(unauthUploadErr).toBeNull();

    const authBefore = await checkObject(authorizedPath);
    const unauthBefore = await checkObject(unauthorizedPath);
    expect(authBefore.exists, 'precondition: authorized file exists').toBe(true);
    expect(unauthBefore.exists, 'precondition: unauthorized file exists').toBe(true);

    await loginPage.loginWithTestUser(attacker);

    const res = await page.request.delete('/api/upload', {
      multipart: {
        paths: `${authorizedPath},${unauthorizedPath}`,
      },
    });

    expect(
      res.status(),
      `multi-path DELETE returned ${res.status()} (expected 403). Body: ${await res.text()}`
    ).toBe(403);

    const authAfter = await checkObject(authorizedPath);
    const unauthAfter = await checkObject(unauthorizedPath);
    expect(authAfter.exists, 'authorized file must still exist (atomic)').toBe(true);
    expect(authAfter.content, 'authorized file content unchanged').toBe(authorizedContent);
    expect(unauthAfter.exists, 'unauthorized file must still exist').toBe(true);
    expect(unauthAfter.content, 'unauthorized file content unchanged').toBe(unauthorizedContent);

    await secretClient.storage.from(BUCKET).remove([authorizedPath, unauthorizedPath]);

    await page.goto('/logout');
  });

  test('Storage RLS blocks same-division non-creator direct access/download/delete', async ({}) => {
    const creatorId = await getUserIdByEmail(victimUser.email);
    const ticketId = await createTicket(secretClient, creatorId!, null, 'storage-rls');

    const targetPath = `tickets/${ticketId}/${RUN_ID}-storage-rls.png`;
    const targetContent = 'SECRET ATTACHMENT';

    const { error: uploadErr } = await secretClient.storage
      .from(BUCKET)
      .upload(targetPath, Buffer.from(targetContent), {
        contentType: 'image/png',
        upsert: false,
      });
    expect(uploadErr).toBeNull();

    const sameDivClient = await createUserClient(sameDivUser.email, sameDivUser.password);

    const downloadRes = await sameDivClient.storage.from(BUCKET).download(targetPath);
    expect(downloadRes.error, `expected download error, got: ${JSON.stringify({error: downloadRes.error, data: downloadRes.data})}`).toBeTruthy();

    const beforeDelete = await checkObject(targetPath);
    expect(beforeDelete.exists, 'precondition: file must exist before delete attempt').toBe(true);

    const deleteRes = await sameDivClient.storage.from(BUCKET).remove([targetPath]);
    if (deleteRes.error) {
      const afterDelete = await checkObject(targetPath);
      expect(afterDelete.exists, 'file must remain after blocked delete').toBe(true);
    } else {
      const deletedNames = deleteRes.data?.map(d => d.name) ?? [];
      expect(deletedNames).not.toContain(targetPath, 'file must not appear in delete response');
      const afterDelete = await checkObject(targetPath);
      expect(afterDelete.exists, 'file must remain after blocked delete').toBe(true);
    }

    await secretClient.storage.from(BUCKET).remove([targetPath]);
  });
});
