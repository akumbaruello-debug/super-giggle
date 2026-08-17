import type { UserRole } from '@/lib/shared';
import type { AuthUser, Permission } from '@/lib/permissions';
import { hasPermission } from '@/lib/permissions';
import { createRequestSupabaseClient, supabaseServerClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export class AuthError extends Error {
  constructor(message: string, public statusCode: number = 401) {
    super(message);
    this.name = 'AuthError';
  }
}

const extractBearerToken = (request: NextRequest): string | null => {
  const authHeader = request.headers.get('authorization') || request.headers.get('Authorization');
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
};

const resolveAuthUserId = async (
  request: NextRequest
): Promise<{ authId: string } | null> => {
  const bearerToken = extractBearerToken(request);

  if (bearerToken) {
    const { data, error } = await supabaseServerClient.auth.getUser(bearerToken);
    if (error || !data.user) return null;
    return { authId: data.user.id };
  }

  const supabase = await createRequestSupabaseClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return { authId: data.user.id };
};

export const getAuthenticatedUser = async (
  request: NextRequest
): Promise<AuthUser | null> => {
  const resolved = await resolveAuthUserId(request);
  if (!resolved) return null;

  const { data: profile, error: profileError } = await supabaseServerClient
    .from('profiles')
    .select('id, role, status, email, full_name')
    .eq('auth_id', resolved.authId)
    .single();

  if (profileError || !profile) {
    return null;
  }

  return {
    id: profile.id,
    auth_id: resolved.authId,
    role: profile.role as UserRole,
    status: profile.status,
    email: profile.email,
    full_name: profile.full_name,
  };
};

export const requireAuth = async (request: NextRequest): Promise<AuthUser> => {
  const user = await getAuthenticatedUser(request);

  if (!user) {
    throw new AuthError('Unauthorized', 401);
  }

  if (user.status === 'BANNED') {
    throw new AuthError('Account banned', 403);
  }

  return user;
};

export const requireRole = async (
  request: NextRequest,
  role: UserRole
): Promise<AuthUser> => {
  const user = await requireAuth(request);
  if (user.role !== role) {
    throw new AuthError(`Forbidden — requires ${role} role`, 403);
  }
  return user;
};

export const requirePermission = async (
  request: NextRequest,
  permission: Permission
): Promise<AuthUser> => {
  const user = await requireAuth(request);

  if (!hasPermission(user, permission)) {
    throw new AuthError('Forbidden', 403);
  }

  return user;
};

export const handleAuthError = (error: unknown): NextResponse => {
  if (error instanceof AuthError) {
    return NextResponse.json({ error: error.message }, { status: error.statusCode });
  }
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
};

export const withPermission = async (
  request: NextRequest,
  permission: Permission,
  handler: (user: AuthUser, request: NextRequest) => Promise<NextResponse>
): Promise<NextResponse> => {
  try {
    const user = await requirePermission(request, permission);
    return await handler(user, request);
  } catch (error) {
    return handleAuthError(error);
  }
};

export const withRole = async (
  request: NextRequest,
  role: UserRole,
  handler: (user: AuthUser, request: NextRequest) => Promise<NextResponse>
): Promise<NextResponse> => {
  try {
    const user = await requireRole(request, role);
    return await handler(user, request);
  } catch (error) {
    return handleAuthError(error);
  }
};

export const withAuthorization = async (
  request: NextRequest,
  handler: (user: AuthUser, request: NextRequest) => Promise<NextResponse>
): Promise<NextResponse> => {
  try {
    const user = await requireAuth(request);
    return await handler(user, request);
  } catch (error) {
    return handleAuthError(error);
  }
};
