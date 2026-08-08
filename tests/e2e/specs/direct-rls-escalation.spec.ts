import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { testUsers, getTestUser } from '../fixtures/test-users';
import {
  createTestUser,
  deleteTestUsersByEmails,
  getUserIdByEmail,
} from '../helpers/database.helper';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

test.describe('Direct DB Privilege Escalation (RLS Verification)', () => {
  test.beforeAll(async () => {
    await deleteTestUsersByEmails([testUsers.regularUser.email]);
    await createTestUser(testUsers.regularUser);
  });

  test('authenticated USER CANNOT directly UPDATE profiles.role to ADMIN via Supabase anon client', async () => {
    const regularUser = getTestUser('regularUser');
    const userId = await getUserIdByEmail(regularUser.email);
    expect(userId).not.toBeNull();

    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { error: signInErr } = await userClient.auth.signInWithPassword({
      email: regularUser.email,
      password: regularUser.password,
    });
    expect(signInErr).toBeNull();

    const { data: before } = await userClient
      .from('profiles')
      .select('role')
      .eq('id', userId!)
      .single();
    expect(before?.role).toBe('USER');

    const { data: updated, error: updateErr } = await userClient
      .from('profiles')
      .update({ role: 'ADMIN' })
      .eq('id', userId!)
      .select();

    // DB must reject the role change for non-admins
    expect(updateErr).not.toBeNull();
    expect(updated).toBeNull();

    const { data: after } = await userClient
      .from('profiles')
      .select('role')
      .eq('id', userId!)
      .single();
    expect(after?.role).toBe('USER');
  });
});
