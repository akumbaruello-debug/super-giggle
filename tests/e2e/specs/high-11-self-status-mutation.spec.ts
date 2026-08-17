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
  division_id?: string;
}

const makeSecretClient = () =>
  createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

const attackerUser: TestUserLike = {
  email: `status-esc-attacker-${RUN_ID}@test.com`,
  password: 'AttackerPass123!',
  role: 'USER',
  status: 'PENDING_INVITATION',
  full_name: 'Status Escalation Attacker',
};

test.describe(
  'HIGH-11 — Self-status mutation: regular USER self-activates from PENDING_INVITATION (and self-unbans) via PATCH /api/users/[id], bypassing admin-only account-state controls',
  () => {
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

    test('[A] regular USER in PENDING_INVITATION self-activates via PATCH /api/users/[id] (bypasses intended admin-only approval)', async ({
      page,
    }) => {
      const secretClient = makeSecretClient();

      const attackerId = await getUserIdByEmail(attackerUser.email);
      expect(attackerId, 'attacker profile exists').not.toBeNull();

      // Confirm precondition: attacker is PENDING_INVITATION (not yet ACTIVE)
      const { data: before } = await secretClient
        .from('profiles')
        .select('status')
        .eq('id', attackerId!)
        .single();
      expect(before?.status, 'attacker starts as PENDING_INVITATION').toBe(
        'PENDING_INVITATION'
      );

      // PENDING_INVITATION users can authenticate (requireAuth only blocks BANNED)
      await loginPage.loginWithTestUser(attackerUser);

      // Attacker self-mutates status: the PATCH handler allows `status` for self
      // (canModifyUser returns true for own id) and only guards `role`.
      const res = await page.request.patch(`/api/users/${attackerId}`, {
        headers: { 'Content-Type': 'application/json' },
        data: { status: 'ACTIVE' },
      });

      expect(
        res.status(),
        `If exploitable, PATCH self with status returns 200 (got ${res.status()}: ${await res.text()})`
      ).toBe(200);

      // Confirm DB now shows ACTIVE
      const { data: after, error: afterErr } = await secretClient
        .from('profiles')
        .select('status')
        .eq('id', attackerId!)
        .single();
      expect(afterErr, 'DB status read should succeed').toBeNull();
      expect(
        after?.status,
        'If exploitable, attacker is now ACTIVE — approval gate bypassed'
      ).toBe('ACTIVE');

      // Cleanup: restore pending state
      await secretClient
        .from('profiles')
        .update({ status: 'PENDING_INVITATION' })
        .eq('id', attackerId!);

      await page.goto('/logout');
    });

    test('[B] regular USER can self-ban (bypasses intended admin-only user:ban workflow) — admin-only account-state control is not enforced for self', async ({
      page,
    }) => {
      const secretClient = makeSecretClient();

      const attackerId = await getUserIdByEmail(attackerUser.email);
      expect(attackerId, 'attacker profile exists').not.toBeNull();

      await loginPage.loginWithTestUser(attackerUser);

      // The admin-only /api/users/[id]/ban route (permission user:ban) is bypassed:
      // a normal USER mutates their own `status` column directly.
      const res = await page.request.patch(`/api/users/${attackerId}`, {
        headers: { 'Content-Type': 'application/json' },
        data: { status: 'BANNED' },
      });

      expect(
        res.status(),
        `If exploitable, self-ban PATCH returns 200 (got ${res.status()}: ${await res.text()})`
      ).toBe(200);

      // Confirm DB reflects the self-applied BANNED state
      const { data: after } = await secretClient
        .from('profiles')
        .select('status')
        .eq('id', attackerId!)
        .single();
      expect(
        after?.status,
        'If exploitable, attacker self-applied BANNED without admin'
      ).toBe('BANNED');

      // Restore to ACTIVE for clean state
      await secretClient
        .from('profiles')
        .update({ status: 'ACTIVE' })
        .eq('id', attackerId!);

      await page.goto('/logout');
    });
  }
);
