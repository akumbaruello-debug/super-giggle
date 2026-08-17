import { supabaseServerClient } from '@/lib/supabase/server';
import type { UserRole } from '../services/userService';

const PROFILE_SELECT = `
  id,
  auth_id,
  role,
  status,
  full_name,
  email,
  division_id,
  created_at,
  updated_at
`;

export async function getProfileById(id: string) {
  const { data, error } = await supabaseServerClient
    .from('profiles')
    .select(PROFILE_SELECT)
    .eq('id', id)
    .single();

  if (error) return null;
  return data;
}

export async function getProfileByAuthId(authId: string) {
  const { data, error } = await supabaseServerClient
    .from('profiles')
    .select(PROFILE_SELECT)
    .eq('auth_id', authId)
    .single();

  if (error) return null;
  return data;
}

export async function getProfileByEmail(email: string) {
  const { data, error } = await supabaseServerClient
    .from('profiles')
    .select(PROFILE_SELECT)
    .eq('email', email)
    .single();

  if (error) return null;
  return data;
}

export async function getAdminProfiles() {
  const { data, error } = await supabaseServerClient
    .from('profiles')
    .select(PROFILE_SELECT)
    .eq('role', 'ADMIN')
    .eq('status', 'ACTIVE');

  if (error) return [];
  return data ?? [];
}

export async function getProfileRole(userId: string): Promise<UserRole | null> {
  const { data, error } = await supabaseServerClient
    .from('profiles')
    .select('role')
    .eq('auth_id', userId)
    .single();

  if (error || !data) return null;
  return data.role as UserRole;
}