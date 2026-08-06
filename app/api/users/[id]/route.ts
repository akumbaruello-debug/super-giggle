import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware/auth';
import { supabase } from '@/lib/supabase/server';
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
    const { role, status, division_id, full_name } = body;

    const updates: { role?: string; status?: string; division_id?: string | null; full_name?: string } = {};
    if (role) updates.role = role;
    if (status) updates.status = status;
    if (full_name) updates.full_name = full_name;
    if (division_id !== undefined) updates.division_id = division_id === '' ? null : division_id;

    const { data: updatedUser, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    await AuditLogService.logUserUpdated(id, updates, admin.id);

    return successResponse({ user: updatedUser });
  } catch (error: unknown) {
    return handleApiError(error, 'PATCH /api/users/[id]');
  }
}