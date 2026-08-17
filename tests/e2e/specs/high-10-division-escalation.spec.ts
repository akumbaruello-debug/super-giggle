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
  email: `div-esc-attacker-${RUN_ID}@test.com`,
  password: 'AttackerPass123!',
  role: 'USER',
  status: 'ACTIVE',
  full_name: 'Division Escalation Attacker',
};

const victimUser: TestUserLike = {
  email: `div-esc-victim-${RUN_ID}@test.com`,
  password: 'VictimPass123!',
  role: 'USER',
  status: 'ACTIVE',
  full_name: 'Division Escalation Victim',
};

test.describe('HIGH-10 — Division escalation: regular USER cannot self-assign to arbitrary division', () => {
  let loginPage: LoginPage;

  test.beforeAll(async () => {
    await createTestUser(getTestUser('admin'));
    await createTestUser(getTestUser('regularUser'));
    await createTestUser(attackerUser);
    await createTestUser(victimUser);
  });

  test.afterAll(async () => {
    const secretClient = makeSecretClient();
    await deleteTestUsersByEmails([
      ...Object.values(testUsers).map((u) => u.email),
      attackerUser.email,
      victimUser.email,
    ]);
    await secretClient.from('divisions').delete().in('name', [
      `Target Division ${RUN_ID}`,
      `Victim Division ${RUN_ID}`,
      `Self-Prof Division ${RUN_ID}`,
      `Profile Division ${RUN_ID}`,
      `Other Division ${RUN_ID}`,
      `Dedicated Division ${RUN_ID}`,
      `Remove Division ${RUN_ID}`,
      `Block Division ${RUN_ID}`,
    ]);
  });

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
  });

  test('[A] vertical escalation blocked: regular USER cannot self-assign via PATCH /api/users/[id]', async ({ page }) => {
    const secretClient = makeSecretClient();

    // Create a foreign division the attacker has no legitimate access to
    const { data: targetDivision, error: divErr } = await secretClient
      .from('divisions')
      .insert({
        name: `Target Division ${RUN_ID}`,
        description: 'Division attacker has no legitimate access to',
      })
      .select()
      .single();
    expect(divErr).toBeNull();
    expect(targetDivision?.id).toBeTruthy();

    // Ensure victim user is in that division
    const victimId = await getUserIdByEmail(victimUser.email);
    expect(victimId, 'victim profile exists').not.toBeNull();

    await secretClient
      .from('profiles')
      .update({ division_id: targetDivision!.id })
      .eq('id', victimId!);

    // Confirm attacker starts with NO division
    const attackerId = await getUserIdByEmail(attackerUser.email);
    expect(attackerId, 'attacker profile exists').not.toBeNull();

    const { data: beforeProfile } = await secretClient
      .from('profiles')
      .select('division_id')
      .eq('id', attackerId!)
      .single();
    expect(beforeProfile?.division_id, 'attacker has no division initially').toBeNull();

    // Login as attacker (normal USER, authenticated)
    await loginPage.loginWithTestUser(attackerUser);

    // Attacker tries to exploit PATCH /api/users/[id] to self-assign to victim's division
    const patchRes = await page.request.patch(`/api/users/${attackerId}`, {
      headers: { 'Content-Type': 'application/json' },
      data: { division_id: targetDivision!.id },
    });

    // After the fix: non-admin cannot modify division_id — must return 403
    expect(
      patchRes.status(),
      `FIX VERIFIED: non-admin PATCH with division_id must return 403 (got ${patchRes.status()})`
    ).toBe(403);

    // Attacker must NOT be able to read victim's profile via division-based RLS
    const attackerAnon = createClient(SUPABASE_URL, ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { error: signInError } = await attackerAnon.auth.signInWithPassword({
      email: attackerUser.email,
      password: attackerUser.password,
    });
    expect(signInError).toBeNull();

    const { data: leakedProfile, error: rlsError } = await attackerAnon
      .from('profiles')
      .select('id, email, full_name, division_id')
      .eq('id', victimId!)
      .single();

    // After the fix: RLS should block because division_id was NOT changed
    expect(
      rlsError,
      'FIX VERIFIED: division_id was not changed, so RLS must block the read'
    ).not.toBeNull();
    expect(leakedProfile).toBeNull();

    await page.goto('/logout');
  });

  test('[B] horizontal escalation blocked: attacker cannot read another division member via PATCH self-assignment', async ({ page }) => {
    const secretClient = makeSecretClient();

    // Create a victim division + victim
    const { data: victimDivision, error: divErr } = await secretClient
      .from('divisions')
      .insert({
        name: `Victim Division ${RUN_ID}`,
        description: 'Victim division the attacker should not see',
      })
      .select()
      .single();
    expect(divErr).toBeNull();
    expect(victimDivision?.id).toBeTruthy();

    const victimId = await getUserIdByEmail(victimUser.email);
    expect(victimId, 'victim profile exists').not.toBeNull();

    await secretClient
      .from('profiles')
      .update({ division_id: victimDivision!.id })
      .eq('id', victimId!);

    // Confirm attacker has no division
    const attackerId = await getUserIdByEmail(attackerUser.email);
    expect(attackerId, 'attacker profile exists').not.toBeNull();

    const { data: attackerBefore } = await secretClient
      .from('profiles')
      .select('division_id')
      .eq('id', attackerId!)
      .single();
    expect(attackerBefore?.division_id, 'attacker has no division before attack').toBeNull();

    // Login as attacker
    await loginPage.loginWithTestUser(attackerUser);

    // Attacker PATCHes their own profile to join the victim's division
    const patchRes = await page.request.patch(`/api/users/${attackerId}`, {
      headers: { 'Content-Type': 'application/json' },
      data: { division_id: victimDivision!.id },
    });

    // After the fix: must return 403 (non-admin cannot change division_id)
    expect(
      patchRes.status(),
      `FIX VERIFIED: non-admin PATCH self-assignment to victim division must return 403 (got ${patchRes.status()})`
    ).toBe(403);

    // Verify attacker cannot read the victim user through the division-based SELECT policy
    const attackerAnon = createClient(SUPABASE_URL, ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error: signInError } = await attackerAnon.auth.signInWithPassword({
      email: attackerUser.email,
      password: attackerUser.password,
    });
    expect(signInError).toBeNull();

    const { data: leaked, error: readErr } = await attackerAnon
      .from('profiles')
      .select('id, email, full_name')
      .eq('id', victimId!)
      .single();

    // After the fix: division_id was not changed, so RLS must still block
    expect(readErr, 'FIX VERIFIED: cross-division profile visibility must remain blocked').not.toBeNull();
    expect(leaked).toBeNull();

    await page.goto('/logout');
  });

  test('[C] profile endpoint: regular USER cannot self-assign to arbitrary division via PATCH /api/users/profile', async ({ page }) => {
    const secretClient = makeSecretClient();

    // Create a foreign division the attacker has no legitimate access to
    const { data: profileDivision, error: divErr } = await secretClient
      .from('divisions')
      .insert({
        name: `Profile Division ${RUN_ID}`,
        description: 'Division attacker has no legitimate access to',
      })
      .select()
      .single();
    expect(divErr).toBeNull();
    expect(profileDivision?.id).toBeTruthy();

    const attackerId = await getUserIdByEmail(attackerUser.email);
    expect(attackerId, 'attacker profile exists').not.toBeNull();

    // Login as attacker
    await loginPage.loginWithTestUser(attackerUser);

    // Attacker tries to exploit PATCH /api/users/profile to self-assign to another division
    // After the fix: division_id is removed from allowedFields, so the body has no valid fields.
    // The endpoint must NOT apply the division_id change. It should return 400 (no valid fields)
    // or 200 with the profile unchanged — either is acceptable as long as division_id did NOT change.
    const patchRes = await page.request.patch(`/api/users/profile`, {
      headers: { 'Content-Type': 'application/json' },
      data: { division_id: profileDivision!.id },
    });

    // Accept 200 (silently ignored) or 400 (rejected as invalid field). Either is secure.
    expect(
      [200, 400],
      `FIX VERIFIED: PATCH /api/users/profile with only division_id must NOT return 200-success-with-change (got ${patchRes.status()})`
    ).toContain(patchRes.status());

    // Verify division_id was NOT changed in the database
    const { data: afterProfile } = await secretClient
      .from('profiles')
      .select('division_id')
      .eq('id', attackerId!)
      .single();
    expect(
      afterProfile?.division_id,
      'FIX VERIFIED: division_id must remain null after PATCH /api/users/profile attempt'
    ).toBeNull();

    await page.goto('/logout');
  });

  test('[D] regular USER cannot change another user division_id via PATCH /api/users/[id]', async ({ page }) => {
    const secretClient = makeSecretClient();

    // Create a target division
    const { data: otherDivision, error: divErr } = await secretClient
      .from('divisions')
      .insert({
        name: `Other Division ${RUN_ID}`,
        description: 'Division that should not be assigned to the victim',
      })
      .select()
      .single();
    expect(divErr).toBeNull();
    expect(otherDivision?.id).toBeTruthy();

    // Ensure victim starts with no division
    const victimId = await getUserIdByEmail(victimUser.email);
    expect(victimId, 'victim profile exists').not.toBeNull();

    await secretClient
      .from('profiles')
      .update({ division_id: null })
      .eq('id', victimId!);

    // Login as attacker
    await loginPage.loginWithTestUser(attackerUser);

    // Attacker tries to change the victim's division_id
    const patchRes = await page.request.patch(`/api/users/${victimId}`, {
      headers: { 'Content-Type': 'application/json' },
      data: { division_id: otherDivision!.id },
    });

    // After the fix: non-admin cannot modify any user's division_id — must return 403
    expect(
      patchRes.status(),
      `FIX VERIFIED: non-admin PATCH on another user with division_id must return 403 (got ${patchRes.status()})`
    ).toBe(403);

    // Verify victim's division_id was NOT changed
    const { data: victimProfile } = await secretClient
      .from('profiles')
      .select('division_id')
      .eq('id', victimId!)
      .single();
    expect(
      victimProfile?.division_id,
      'FIX VERIFIED: victim division_id must remain null after attack attempt'
    ).toBeNull();

    await page.goto('/logout');
  });

  test('[E] admin can still change a user division_id via PATCH /api/users/[id]', async ({ page }) => {
    const secretClient = makeSecretClient();

    // Create a target division
    const { data: adminTargetDivision, error: divErr } = await secretClient
      .from('divisions')
      .insert({
        name: `Self-Prof Division ${RUN_ID}`,
        description: 'Division for admin assignment test',
      })
      .select()
      .single();
    expect(divErr).toBeNull();
    expect(adminTargetDivision?.id).toBeTruthy();

    // Ensure victim starts with no division
    const victimId = await getUserIdByEmail(victimUser.email);
    expect(victimId, 'victim profile exists').not.toBeNull();

    await secretClient
      .from('profiles')
      .update({ division_id: null })
      .eq('id', victimId!);

    // Login as admin
    await loginPage.loginWithTestUser(getTestUser('admin'));

    // Admin changes the victim's division via PATCH /api/users/[id]
    const patchRes = await page.request.patch(`/api/users/${victimId}`, {
      headers: { 'Content-Type': 'application/json' },
      data: { division_id: adminTargetDivision!.id },
    });

    expect(
      patchRes.status(),
      `Admin should be able to change division via PATCH /api/users/[id] (got ${patchRes.status()})`
    ).toBe(200);

    // Verify victim's division_id was changed
    const { data: afterProfile } = await secretClient
      .from('profiles')
      .select('division_id')
      .eq('id', victimId!)
      .single();
    expect(afterProfile?.division_id).toBe(adminTargetDivision!.id);

    // Restore victim's division to null
    await secretClient
      .from('profiles')
      .update({ division_id: null })
      .eq('id', victimId!);

    await page.goto('/logout');
  });

  test('[F] admin can still change a user division via PUT /api/users/[id]/division and audit log is created', async ({ page }) => {
    const secretClient = makeSecretClient();

    // Create a target division
    const { data: dedicatedDivision, error: divErr } = await secretClient
      .from('divisions')
      .insert({
        name: `Dedicated Division ${RUN_ID}`,
        description: 'Division for dedicated endpoint test',
      })
      .select()
      .single();
    expect(divErr).toBeNull();
    expect(dedicatedDivision?.id).toBeTruthy();

    const victimId = await getUserIdByEmail(victimUser.email);
    expect(victimId, 'victim profile exists').not.toBeNull();

    // Ensure victim starts with no division
    await secretClient
      .from('profiles')
      .update({ division_id: null })
      .eq('id', victimId!);

    // Login as admin
    await loginPage.loginWithTestUser(getTestUser('admin'));

    // Admin changes the victim's division via the dedicated endpoint
    const putRes = await page.request.put(`/api/users/${victimId}/division`, {
      headers: { 'Content-Type': 'application/json' },
      data: { division_id: dedicatedDivision!.id },
    });

    expect(
      putRes.status(),
      `Admin should be able to change division via PUT /api/users/[id]/division (got ${putRes.status()})`
    ).toBe(200);

    // Verify victim's division_id was changed
    const { data: afterProfile } = await secretClient
      .from('profiles')
      .select('division_id')
      .eq('id', victimId!)
      .single();
    expect(afterProfile?.division_id).toBe(dedicatedDivision!.id);

    // Verify audit log was created
    const adminProfile = await getUserIdByEmail(testUsers.admin.email);
    const { data: auditLog, error: auditErr } = await secretClient
      .from('audit_logs')
      .select('*')
      .eq('target_user_id', victimId)
      .eq('action', 'USER_DIVISION_CHANGED')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    expect(auditErr).toBeNull();
    expect(auditLog).not.toBeNull();
    expect(auditLog?.actor_id).toBe(adminProfile);
    expect(auditLog?.metadata?.newDivisionId).toBe(dedicatedDivision!.id);
    expect(
      auditLog?.metadata?.oldDivisionId,
      'FIX VERIFIED: oldDivisionId must reflect pre-update division (null), not post-update'
    ).toBeNull();

    // Restore victim's division to null
    await secretClient
      .from('profiles')
      .update({ division_id: null })
      .eq('id', victimId!);

    await page.goto('/logout');
  });

  test('[G] regular USER can still update their own full_name (non-security field)', async ({ page }) => {
    const secretClient = makeSecretClient();

    const attackerId = await getUserIdByEmail(attackerUser.email);
    expect(attackerId, 'attacker profile exists').not.toBeNull();

    await loginPage.loginWithTestUser(attackerUser);

    // Regular user should still be able to update their own full_name
    const newName = `Updated Name ${RUN_ID}`;
    const patchRes = await page.request.patch(`/api/users/${attackerId}`, {
      headers: { 'Content-Type': 'application/json' },
      data: { full_name: newName },
    });

    expect(
      patchRes.status(),
      `Normal user should still be able to update full_name (got ${patchRes.status()})`
    ).toBe(200);

    const { data: afterProfile } = await secretClient
      .from('profiles')
      .select('full_name, division_id')
      .eq('id', attackerId!)
      .single();
    expect(afterProfile?.full_name).toBe(newName);
    expect(afterProfile?.division_id).toBeNull();

    // Also verify via /api/users/profile
    const profileRes = await page.request.patch(`/api/users/profile`, {
      headers: { 'Content-Type': 'application/json' },
      data: { full_name: newName },
    });
    expect(profileRes.status()).toBe(200);

    await page.goto('/logout');
  });

  test('[H] admin can remove a user from a division via PUT /api/users/[id]/division with division_id=null', async ({ page }) => {
    const secretClient = makeSecretClient();

    // Create a target division
    const { data: removeDivision, error: divErr } = await secretClient
      .from('divisions')
      .insert({
        name: `Remove Division ${RUN_ID}`,
        description: 'Division for removal test',
      })
      .select()
      .single();
    expect(divErr).toBeNull();
    expect(removeDivision?.id).toBeTruthy();

    const victimId = await getUserIdByEmail(victimUser.email);
    expect(victimId, 'victim profile exists').not.toBeNull();

    // Ensure victim starts assigned to this division
    await secretClient
      .from('profiles')
      .update({ division_id: removeDivision!.id })
      .eq('id', victimId!);

    // Login as admin
    await loginPage.loginWithTestUser(getTestUser('admin'));

    // Admin removes the victim's division via the dedicated endpoint
    const putRes = await page.request.put(`/api/users/${victimId}/division`, {
      headers: { 'Content-Type': 'application/json' },
      data: { division_id: null },
    });

    expect(
      putRes.status(),
      `Admin should be able to remove division via PUT with division_id:null (got ${putRes.status()})`
    ).toBe(200);

    // Verify victim's division_id was cleared
    const { data: afterProfile } = await secretClient
      .from('profiles')
      .select('division_id, status')
      .eq('id', victimId!)
      .single();
    expect(afterProfile?.division_id).toBeNull();
    expect(afterProfile?.status).toBe('ACTIVE');

    // Verify audit log was created with oldDivisionId = current, newDivisionId = null
    const adminProfile = await getUserIdByEmail(testUsers.admin.email);
    const { data: auditLog, error: auditErr } = await secretClient
      .from('audit_logs')
      .select('*')
      .eq('target_user_id', victimId)
      .eq('action', 'USER_DIVISION_CHANGED')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    expect(auditErr).toBeNull();
    expect(auditLog).not.toBeNull();
    expect(auditLog?.actor_id).toBe(adminProfile);
    expect(auditLog?.metadata?.oldDivisionId).toBe(removeDivision!.id);
    expect(auditLog?.metadata?.newDivisionId).toBeNull();

    await page.goto('/logout');
  });

  test('[I] regular USER cannot call PUT /api/users/[id]/division (assign or remove)', async ({ page }) => {
    const secretClient = makeSecretClient();

    const { data: blockDivision, error: divErr } = await secretClient
      .from('divisions')
      .insert({
        name: `Block Division ${RUN_ID}`,
        description: 'Division for user PUT block test',
      })
      .select()
      .single();
    expect(divErr).toBeNull();

    const attackerId = await getUserIdByEmail(attackerUser.email);
    expect(attackerId, 'attacker profile exists').not.toBeNull();

    // Login as attacker
    await loginPage.loginWithTestUser(attackerUser);

    // Attacker tries to self-assign via the dedicated endpoint
    const assignRes = await page.request.put(`/api/users/${attackerId}/division`, {
      headers: { 'Content-Type': 'application/json' },
      data: { division_id: blockDivision!.id },
    });

    expect(
      [401, 403],
      `FIX VERIFIED: regular USER PUT assign must return 401/403 (got ${assignRes.status()})`
    ).toContain(assignRes.status());

    // Attacker tries to self-remove via the dedicated endpoint
    const removeRes = await page.request.put(`/api/users/${attackerId}/division`, {
      headers: { 'Content-Type': 'application/json' },
      data: { division_id: null },
    });

    expect(
      [401, 403],
      `FIX VERIFIED: regular USER PUT remove must return 401/403 (got ${removeRes.status()})`
    ).toContain(removeRes.status());

    // Verify attacker's profile division_id was not changed
    const { data: afterProfile } = await secretClient
      .from('profiles')
      .select('division_id')
      .eq('id', attackerId!)
      .single();
    expect(afterProfile?.division_id).toBeNull();

    await secretClient.from('divisions').delete().eq('id', blockDivision!.id);

    await page.goto('/logout');
  });

  test('[J] admin PUT /api/users/[id]/division rejects invalid input (string division_id)', async ({ page }) => {
    const victimId = await getUserIdByEmail(victimUser.email);
    expect(victimId, 'victim profile exists').not.toBeNull();

    // Login as admin
    await loginPage.loginWithTestUser(getTestUser('admin'));

    // Admin sends an invalid body (string instead of uuid or null)
    const badRes = await page.request.put(`/api/users/${victimId}/division`, {
      headers: { 'Content-Type': 'application/json' },
      data: { division_id: 'not-a-uuid' },
    });

    expect(
      [400, 404],
      `Invalid division_id must return 400 or 404 (got ${badRes.status()})`
    ).toContain(badRes.status());

    // Admin sends a non-existent uuid
    const notFoundRes = await page.request.put(`/api/users/${victimId}/division`, {
      headers: { 'Content-Type': 'application/json' },
      data: { division_id: '00000000-0000-0000-0000-000000000000' },
    });

    expect(
      notFoundRes.status(),
      `Non-existent division must return 404 (got ${notFoundRes.status()})`
    ).toBe(404);

    await page.goto('/logout');
  });
});
