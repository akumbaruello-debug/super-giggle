import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/server-admin';
import { supabase } from '@/lib/supabase/server';
import { successResponse, errorResponse, handleApiError } from '@/lib/api/responses';
import { AuditLogService } from '@/lib/services/auditService';

async function requireAdminApi(request: NextRequest) {
  const admin = await getAdminSession(request);
  if (!admin) {
    return { admin: null, error: errorResponse('Forbidden', 403) };
  }
  return { admin, error: null };
}

async function getDivisionUsage(divisionId: string): Promise<{ user_count: number; ticket_count: number }> {
  const { count: userCount, error: userErr } = await supabase
    .from('profiles')
    .select('*', { count: 'exact', head: true })
    .eq('division_id', divisionId);

  const { count: ticketCount, error: ticketErr } = await supabase
    .from('tickets')
    .select('*', { count: 'exact', head: true })
    .eq('division_id', divisionId);

  if (userErr) throw new Error('Failed to count users in division.');
  if (ticketErr) throw new Error('Failed to count tickets in division.');

  return { user_count: userCount || 0, ticket_count: ticketCount || 0 };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error: authErr } = await requireAdminApi(request);
    if (authErr) return authErr;
    const { id } = await params;

    const { data: division, error } = await supabase
      .from('divisions')
      .select('id, name, description, created_at, updated_at')
      .eq('id', id)
      .single();

    if (error) throw error;
    if (!division) return errorResponse('Division not found', 404);

    return successResponse(division);
  } catch (error: unknown) {
    return handleApiError(error, 'GET /api/divisions/[id]');
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { admin, error: authErr } = await requireAdminApi(request);
    if (authErr) return authErr;
    const { id } = await params;

    const body = await request.json();
    const { name } = body;

    if (name !== undefined && (!name || typeof name !== 'string')) {
      return errorResponse('Name is required', 400);
    }

    const trimmedName = name !== undefined ? name.trim() : undefined;

    if (trimmedName !== undefined && trimmedName.length === 0) {
      return errorResponse('Name cannot be empty', 400);
    }

    if (trimmedName !== undefined && trimmedName.length > 100) {
      return errorResponse('Name must be 100 characters or fewer', 400);
    }

    const updates: Record<string, unknown> = {};
    if (trimmedName !== undefined) updates.name = trimmedName;

    const { data: updatedDivision, error } = await supabase
      .from('divisions')
      .update(updates)
      .eq('id', id)
      .select('id, name, description, created_at, updated_at')
      .single();

    if (error) {
      if (error.code === '23505') {
        return errorResponse('A division with this name already exists', 409);
      }
      throw error;
    }

    if (!updatedDivision) return errorResponse('Division not found', 404);

    try {
      const changes: Record<string, unknown> = {};
      if (trimmedName !== undefined) changes.name = trimmedName;
      await AuditLogService.logDivisionUpdated(id, changes, admin.id);
    } catch (auditError) {
      console.error('Failed to create division update audit log:', auditError);
    }

    return successResponse(updatedDivision);
  } catch (error: unknown) {
    return handleApiError(error, 'PATCH /api/divisions/[id]');
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { admin, error: authErr } = await requireAdminApi(request);
    if (authErr) return authErr;
    const { id } = await params;

    const { data: division, error: fetchErr } = await supabase
      .from('divisions')
      .select('id, name')
      .eq('id', id)
      .single();

    if (fetchErr || !division) return errorResponse('Division not found', 404);

    const usage = await getDivisionUsage(id);

    if (usage.user_count > 0 || usage.ticket_count > 0) {
      return NextResponse.json(
        {
          data: null,
          error: 'Division cannot be deleted because it is currently referenced by users or tickets',
          code: 'FOREIGN_KEY_VIOLATION',
          details: {
            user_count: usage.user_count,
            ticket_count: usage.ticket_count,
          },
        },
        { status: 409 }
      );
    }

    const { error } = await supabase.from('divisions').delete().eq('id', id);
    if (error) throw error;

    try {
      await AuditLogService.logDivisionDeleted(id, division.name, admin.id);
    } catch (auditError) {
      console.error('Failed to create division delete audit log:', auditError);
    }

    return successResponse({ id, name: division.name });
  } catch (error: unknown) {
    return handleApiError(error, 'DELETE /api/divisions/[id]');
  }
}
