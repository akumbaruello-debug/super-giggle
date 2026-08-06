import { createClient } from '@supabase/supabase-js';
import type { TestUser } from '../fixtures/test-users';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing Supabase environment variables for testing');
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

export async function createTestUser(userData: TestUser): Promise<string> {
  const existingAuthId = await getAuthUserIdByEmail(userData.email);

  if (existingAuthId) {
    let { data: profile } = await supabaseAdmin
      .from('profiles')
      .select()
      .eq('auth_id', existingAuthId)
      .single();

    if (!profile) {
      ({ data: profile } = await supabaseAdmin
        .from('profiles')
        .insert({
          auth_id: existingAuthId,
          email: userData.email,
          role: userData.role || 'USER',
          status: ['ACTIVE', 'BANNED', 'PENDING_INVITATION'].includes(userData.status ?? '')
            ? userData.status as string
            : 'PENDING_INVITATION',
          full_name: userData.full_name || 'Test User',
          division_id: userData.division_id || null,
        })
        .select()
        .single());
    }

    if (!profile) {
      throw new Error(`Failed to find or create profile for ${userData.email}`);
    }

    return profile.id;
  }

  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email: userData.email,
    password: userData.password,
    email_confirm: true,
    user_metadata: {
      role: userData.role || 'USER',
    },
  });

  if (authError || !authData.user) {
    throw new Error(`Failed to create auth user: ${authError?.message}`);
  }

  let { data: profile, error: profileError } = await supabaseAdmin
    .from('profiles')
    .select()
    .eq('auth_id', authData.user.id)
    .single();

  if (!profile) {
    ({ data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert({
        auth_id: authData.user.id,
        email: userData.email,
        role: userData.role || 'USER',
        status: ['ACTIVE', 'BANNED', 'PENDING_INVITATION'].includes(userData.status ?? '')
          ? userData.status as string
          : 'PENDING_INVITATION',
        full_name: userData.full_name || 'Test User',
        division_id: userData.division_id || null,
      })
      .select()
      .single());
  }

  if (profileError || !profile) {
    await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
    throw new Error(`Failed to create or get profile: ${profileError?.message}`);
  }

  return profile.id;
}

export async function getAuthUserIdByEmail(email: string): Promise<string | null> {
  const { data: authUsers } = await supabaseAdmin.auth.admin.listUsers();
  const user = authUsers?.users?.find(u => u.email === email);
  return user?.id || null;
}

export async function deleteTestUserByEmail(email: string): Promise<void> {
  const { data: authUsers } = await supabaseAdmin.auth.admin.listUsers();
  const user = authUsers?.users?.find(u => u.email === email);
  
  if (user) {
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('auth_id', user.id)
      .single();

    if (profile) {
      await supabaseAdmin.from('profiles').delete().eq('id', profile.id);
    }

    await supabaseAdmin.auth.admin.deleteUser(user.id);
  }
}

export async function deleteTestUsersByEmails(emails: string[]): Promise<void> {
  await Promise.all(emails.map(email => deleteTestUserByEmail(email)));
}

export async function getUserIdByEmail(email: string): Promise<string | null> {
  const { data: authUsers } = await supabaseAdmin.auth.admin.listUsers();
  const user = authUsers?.users?.find(u => u.email === email);
  
  if (!user) return null;

  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('id')
    .eq('auth_id', user.id)
    .single();

  return profile?.id || null;
}

export async function updateUserStatus(email: string, status: string): Promise<void> {
  const { data: authUsers } = await supabaseAdmin.auth.admin.listUsers();
  const user = authUsers?.users?.find(u => u.email === email);
  
  if (user) {
    await supabaseAdmin
      .from('profiles')
      .update({ status })
      .eq('auth_id', user.id);
  }
}

export async function getAllDivisions(): Promise<Array<{ id: string; name: string }>> {
  const { data } = await supabaseAdmin
    .from('divisions')
    .select('id, name')
    .order('name');
  
  return data || [];
}