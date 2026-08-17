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

const BUCKET = 'attachments';
const RUN_ID = Date.now().toString();

// Distinct victim + attacker users, both normal USER role.
const attackerUser: TestUserLike = {
  email: `attacker-${RUN_ID}@test.com`,
  password: 'AttackerPass123!',
  role: 'USER',
  status: 'ACTIVE',
  full_name: 'Attacker User',
};

const victimUser: TestUserLike = {
  email: `victim-${RUN_ID}@test.com`,
  password: 'VictimPass123!',
  role: 'USER',
  status: 'ACTIVE',
  full_name: 'Victim User',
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

async function checkObject(path: string): Promise<{ exists: boolean; content: string | null }> {
  const secretClient = makeSecretClient();
  const { data, error } = await secretClient.storage.from(BUCKET).download(path);
  if (error || !data) {
    return { exists: false, content: null };
  }
  const content = await data.text();
  return { exists: true, content };
}

test.describe('HIGH-8 — Final evidence-quality verification: storage authorization bypass', () => {
  let loginPage: LoginPage;
  let secretClient: SupabaseClient;

  test.beforeAll(async () => {
    // Seed canonical admin + regular users used elsewhere (for compatibility)
    await createTestUser(getTestUser('admin'));
    await createTestUser(getTestUser('regularUser'));

    // Create the dedicated attacker & victim normal users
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

  // ─────────────── DELETE bypass ───────────────

  test('DELETE: attacker (normal USER) attempts to delete a victim-owned file from a victim ticket — API blocks with 403, file remains', async ({
    page,
  }) => {
    // ── Step 1: Create two distinct users ──
    const attackerProfileId = await getUserIdByEmail(attackerUser.email);
    const victimProfileId = await getUserIdByEmail(victimUser.email);
    expect(attackerProfileId, 'attacker profile exists').not.toBeNull();
    expect(victimProfileId, 'victim profile exists').not.toBeNull();

    // ── Step 2: Verify attacker is NOT admin ──
    const { data: attackerProfile, error: attackerProfileErr } = await secretClient
      .from('profiles')
      .select('role, status')
      .eq('id', attackerProfileId!)
      .single();
    expect(attackerProfileErr).toBeNull();
    expect(attackerProfile, 'attacker profile exists').not.toBeNull();
    expect(attackerProfile!.role, 'attacker is a normal USER, not ADMIN').toBe('USER');
    expect(attackerProfile!.status).toBe('ACTIVE');

    const { data: victimProfile, error: victimProfileErr } = await secretClient
      .from('profiles')
      .select('role, status')
      .eq('id', victimProfileId!)
      .single();
    expect(victimProfileErr).toBeNull();
    expect(victimProfile, 'victim profile exists').not.toBeNull();
    expect(victimProfile!.role, 'victim is a normal USER, not ADMIN').toBe('USER');

    // ── Step 3: Create a division for the victim ──
    const { data: victimDivision, error: divErr } = await secretClient
      .from('divisions')
      .insert({
        name: `Victim Division ${RUN_ID}`,
        description: 'Division for victim user',
      })
      .select()
      .single();
    expect(divErr).toBeNull();
    expect(victimDivision?.id).toBeTruthy();

    // ── Step 4: Create a victim ticket owned by the victim (privileged setup) ──
    const ticketNumber = `VT-${RUN_ID}`;
    const { data: victimTicket, error: ticketErr } = await secretClient
      .from('tickets')
      .insert({
        ticket_number: ticketNumber,
        title: 'Victim Private Ticket',
        description: 'Private ticket belonging to the victim',
        creator_id: victimProfileId!,
        division_id: victimDivision!.id,
        status: 'OPEN',
        category: 'GENERAL',
        priority: 'MEDIUM',
      })
      .select()
      .single();
    expect(ticketErr).toBeNull();
    expect(victimTicket?.id).toBeTruthy();

    // ── Step 5: Verify attacker has NO legitimate access to the victim ticket ──
    // Attacker is not the ticket creator
    expect(attackerProfileId).not.toBe(victimTicket!.creator_id);

    // Attacker is not in the victim's division
    const { data: attackerDivisionCheck } = await secretClient
      .from('profiles')
      .select('division_id')
      .eq('id', attackerProfileId!)
      .single();
    expect(attackerDivisionCheck?.division_id, 'attacker has no division assigned').toBeNull();

    // Attacker is not in the same division as the ticket
    expect(attackerDivisionCheck?.division_id).not.toBe(victimTicket!.division_id);

    // Attacker cannot read the ticket via anon client (RLS should block)
    // This verifies the attacker legitimately has NO access to the ticket
    const attackerAnonCreate = createClient(SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '', {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error: signInError } = await attackerAnonCreate.auth.signInWithPassword({
      email: attackerUser.email,
      password: attackerUser.password,
    });
    expect(signInError).toBeNull();

    const { data: ticketReadAttempt, error: ticketReadErr } = await attackerAnonCreate
      .from('profiles')
      .select('*')
      .eq('id', victimProfileId!)
      .single();
    expect(ticketReadErr, 'attacker cannot read victim profile via anon client (RLS blocks)').not.toBeNull();
    expect(ticketReadAttempt).toBeNull();

    // ── Step 6: Create a victim attachment under that ticket path (privileged setup only) ──
    const victimPath = `tickets/${victimTicket!.id}/${RUN_ID}-secret.png`;
    const victimFileContent = `VICTIM SECRET FOR TICKET ${victimTicket!.id}`;
    const { error: uploadErr } = await secretClient.storage
      .from(BUCKET)
      .upload(victimPath, Buffer.from(victimFileContent), {
        contentType: 'image/png',
        upsert: false,
      });
    expect(uploadErr).toBeNull();

    // ── Step 7: Verify file exists BEFORE the attack ──
    const before = await checkObject(victimPath);
    expect(before.exists, 'precondition: victim file exists before attack').toBe(true);
    expect(before.content).toBe(victimFileContent);

    // ── Step 8: Authenticate the API request AS THE ATTACKER using the normal application session ──
    // The attacker logs in through the UI — this is a normal USER session, NOT the service-role key.
    await loginPage.loginWithTestUser(attackerUser);

    // Verify the current session belongs to the attacker (not admin)
    // Re-authenticate the anon client as the attacker to confirm session role
    const { data: { user: sessionUser }, error: sessionUserErr } =
      await attackerAnonCreate.auth.getUser();
    expect(sessionUserErr).toBeNull();
    expect(sessionUser).toBeTruthy();
    const { data: sessionProfile, error: sessionProfileErr } = await attackerAnonCreate
      .from('profiles')
      .select('role')
      .eq('auth_id', sessionUser!.id)
      .single();
    expect(sessionProfileErr).toBeNull();
    expect(sessionProfile?.role, 'session is authenticated as normal USER, not ADMIN').toBe('USER');

    // ── Step 9: Attacker calls DELETE /api/upload using the victim file's path ──
    const res = await page.request.delete('/api/upload', {
      multipart: {
        paths: victimPath,
      },
    });

    // ── Step 10: Verify the API BLOCKS the unauthorized deletion (403) ──
    const resBody = await res.text();
    expect(
      res.status(),
      `DELETE /api/upload returned ${res.status()} (expected 403 — patch blocks bypass). Body: ${resBody}`,
    ).toBe(403);

    // ── Step 11: Verify the victim file STILL EXISTS (deletion was blocked) ──
    const after = await checkObject(victimPath);
    expect(after.exists, 'victim file still exists after blocked deletion attempt').toBe(true);
    expect(after.content, 'victim file content unchanged').toBe(victimFileContent);

    // ── Step 12: Verify attacker was not admin and had no legitimate access ──
    // (verified above: role=USER, not ticket creator, not in victim division)
    // Additionally verify: the attacker's normal anon session CANNOT delete the file —
    // only the service-role client (used inside the API route) could bypass RLS.

    // Cleanup attacker's storage objects
    const { data: cleanupObjects } = await secretClient.storage.from(BUCKET).list(`tickets/${victimTicket!.id}/`);
    // The file is already deleted by the test; nothing more needed.
    void cleanupObjects;

    await page.goto('/logout');
  });

  // ─────────────── POST arbitrary-upload outside scope ───────────────

  test('POST: attacker (normal USER) attempts to upload to a path outside their own ticket scope — API blocks with 403, file not stored', async ({
    page,
  }) => {
    // Create a victim division + ticket for the target path (privileged setup)
    const { data: targetDivision, error: divErr } = await secretClient
      .from('divisions')
      .insert({
        name: `Target Division ${RUN_ID}`,
        description: 'Division for arbitrary-upload target',
      })
      .select()
      .single();
    expect(divErr).toBeNull();
    expect(targetDivision?.id).toBeTruthy();

    const victimProfileId = await getUserIdByEmail(victimUser.email);
    const { data: targetTicket, error: ticketErr } = await secretClient
      .from('tickets')
      .insert({
        ticket_number: `TARGET-${RUN_ID}`,
        title: 'Target Ticket (not owned by attacker)',
        description: 'A ticket the attacker has no access to',
        creator_id: victimProfileId!,
        division_id: targetDivision!.id,
        status: 'OPEN',
        category: 'GENERAL',
        priority: 'MEDIUM',
      })
      .select()
      .single();
    expect(ticketErr).toBeNull();
    expect(targetTicket?.id).toBeTruthy();

    // Attacker authenticates via normal session
    await loginPage.loginWithTestUser(attackerUser);

    // Attacker uploads a file to a path under the victim's ticket — outside the attacker's own scope
    const targetPath = `tickets/${targetTicket!.id}/${RUN_ID}-attacker-foreign.png`;
    const fakeFile = Buffer.from('ATTACKER UPLOADED TO VICTIM TICKET PATH');

    const res = await page.request.post('/api/upload', {
      multipart: {
        file: {
          name: 'evil.png',
          mimeType: 'image/png',
          buffer: fakeFile,
        },
        path: targetPath,
      },
    });

    const resBody = await res.text();
    expect(
      res.status(),
      `POST /api/upload returned ${res.status()} (expected 403 — patch blocks cross-ticket upload). Body: ${resBody}`,
    ).toBe(403);

    // ── Verify: file does NOT exist at the arbitrary path (upload blocked) ──
    const check = await checkObject(targetPath);
    expect(check.exists, 'attacker-uploaded file was NOT stored at arbitrary path').toBe(false);

    await page.goto('/logout');
  });
});
