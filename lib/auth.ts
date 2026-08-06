import type { NextRequest } from 'next/server';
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
