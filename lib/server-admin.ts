import { redirect } from 'next/navigation';
import type { NextRequest } from 'next/server';
import type { User } from './shared';
import { supabaseServerClient, createRequestSupabaseClient } from './supabase/server';

const extractBearerToken = (request: NextRequest): string | null => {
  const authHeader = request.headers.get('authorization') || request.headers.get('Authorization');
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
};

export const getAdminSession = async (request?: NextRequest): Promise<User | null> => {
  const bearerToken = request ? extractBearerToken(request) : null;
  const supabase = bearerToken ? supabaseServerClient : await createRequestSupabaseClient();

  let userId: string | undefined;

  if (bearerToken) {
    const { data, error } = await supabase.auth.getUser(bearerToken);
    if (error || !data.user) return null;
    userId = data.user.id;
  } else {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    userId = data.user.id;
  }

  const { data: profile, error: profileError } = await supabaseServerClient
    .from('profiles')
    .select('id, role, full_name, email, division_id, status')
    .eq('auth_id', userId)
    .single();

  if (profileError || !profile) {
    return null;
  }

  if (profile.role !== 'ADMIN') {
    return null;
  }

  return {
    id: profile.id,
    role: profile.role,
    full_name: profile.full_name,
    email: profile.email,
    division_id: profile.division_id,
    status: profile.status,
  };
};

export const requireAdmin = async (request?: NextRequest): Promise<User> => {
  const user = await getAdminSession(request);
  if (!user) {
    redirect('/dashboard/tickets');
  }
  return user;
};

export const isAdmin = async (request?: NextRequest): Promise<boolean> => {
  const user = await getAdminSession(request);
  return user !== null;
};
