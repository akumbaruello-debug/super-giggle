import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError, AuthError } from '@/lib/middleware/auth';
import { createUserScopedClient } from '@/lib/supabase/server';
import { canModifyUser } from '@/lib/permissions';
import { AuditLogService } from '@/lib/services/auditService';
import { successResponse, errorResponse, handleApiError } from '@/lib/api/responses';
import { getUserById } from '@/lib/services/userService';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(request);
    const { id } = await params;

    const user = await getUserById(id);

    if (!user) {
      return errorResponse('User not found', 404);
    }

    return NextResponse.json(user);
  } catch (error: unknown) {
    if (error instanceof AuthError) return handleAuthError(error);
    return handleApiError(error, 'GET /api/users/[id]');
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAuth(request);
    const { id } = await params;

    if (!canModifyUser(admin, id)) {
      return errorResponse('Forbidden', 403);
    }

    const body = await request.json();
    const { status, division_id, full_name, role } = body;

    if (role !== undefined) {
      if (admin.role !== 'ADMIN') {
        return errorResponse('Role cannot be modified by non-admin users', 403);
      }
    }

    if (division_id !== undefined) {
      if (admin.role !== 'ADMIN') {
        return errorResponse('Division cannot be modified by non-admin users', 403);
      }
    }

    const updates: { role?: string; status?: string; division_id?: string | null; full_name?: string } = {};
    if (status) updates.status = status;
    if (role) updates.role = role;
    if (full_name) updates.full_name = full_name;
    if (division_id !== undefined) updates.division_id = division_id === '' ? null : division_id;

    const { data: updatedUser, error } = await (await createUserScopedClient(request))
      .from('profiles')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    await AuditLogService.logUserUpdated(id, updates, admin.id);

    return successResponse({ user: updatedUser });
  } catch (error: unknown) {
    if (error instanceof AuthError) return handleAuthError(error);
    return handleApiError(error, 'PATCH /api/users/[id]');
  }
}