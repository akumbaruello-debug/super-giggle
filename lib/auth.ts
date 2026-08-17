import type { NextRequest } from 'next/server';
import type { UserRole } from './shared';
import type { AuthUser } from '@/lib/permissions';
import { createRequestSupabaseClient, supabaseServerClient } from '@/lib/supabase/server';

const extractBearerToken = (request: NextRequest): string | null => {
  const authHeader = request.headers.get('authorization') || request.headers.get('Authorization');
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
};

export const auth = async (request?: NextRequest) => {
  const bearerToken = request ? extractBearerToken(request) : null;
  const supabaseAuth = bearerToken
    ? supabaseServerClient
    : await createRequestSupabaseClient();

  if (bearerToken) {
    const { data, error } = await supabaseAuth.auth.getUser(bearerToken);
    if (error || !data.user) {
      return null;
    }
    return { user: data.user, accessToken: bearerToken };
  }

  const { data, error } = await supabaseAuth.auth.getUser();
  if (error || !data.user) {
    return null;
  }
  return { user: data.user };
};

export const getCurrentUser = async (): Promise<AuthUser | null> => {
  const supabase = await createRequestSupabaseClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, role, status, email, full_name')
    .eq('auth_id', user.id)
    .single();

  if (profileError || !profile) {
    return null;
  }

  return {
    id: profile.id,
    auth_id: user.id,
    role: profile.role as UserRole,
    status: profile.status,
    email: profile.email,
    full_name: profile.full_name,
  };
};
