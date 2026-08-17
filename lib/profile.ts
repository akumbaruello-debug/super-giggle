import 'server-only';
import { createRequestSupabaseClient } from '@/lib/supabase/server';

export type CurrentProfile = {
  id: string;
  auth_id: string;
  role: 'ADMIN' | 'USER';
  status: 'ACTIVE' | 'BANNED' | 'PENDING_INVITATION' | 'DELETED';
  full_name: string;
  email: string;
  division_id: string | null;
  division_name: string | null;
  created_at: string;
  updated_at: string;
};

export async function getCurrentProfile(): Promise<CurrentProfile | null> {
  const supabase = await createRequestSupabaseClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return null;

  const { data: profile, error } = await supabase
    .from('profiles')
    .select(`
      id,
      auth_id,
      role,
      status,
      full_name,
      email,
      division_id,
      created_at,
      updated_at,
      divisions(name)
    `)
    .eq('auth_id', user.id)
    .single();

  if (error || !profile) return null;

  const divisions = (profile as { divisions?: { name: string } | { name: string }[] | null }).divisions;
  const divisionName = Array.isArray(divisions)
    ? divisions[0]?.name ?? null
    : divisions?.name ?? null;

  return {
    id: profile.id,
    auth_id: profile.auth_id,
    role: profile.role,
    status: profile.status,
    full_name: profile.full_name,
    email: profile.email,
    division_id: profile.division_id,
    division_name: divisionName,
    created_at: profile.created_at,
    updated_at: profile.updated_at,
  };
}