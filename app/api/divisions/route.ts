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

export async function GET(request: NextRequest) {
  try {
    const { error } = await requireAdminApi(request);
    if (error) return error;

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const includeCounts = searchParams.get('counts') === 'true';

    let query = supabase
      .from('divisions')
      .select('id, name, description, created_at, updated_at', { count: 'exact' })
      .order('name');

    if (search) {
      const term = search.trim();
      if (term) {
        query = query.ilike('name', `%${term}%`);
      }
    }

    const { data: divisions, error: queryError, count } = await query;

    if (queryError) throw queryError;

    if (includeCounts && divisions) {
      const enriched = await Promise.all(
        divisions.map(async (division) => {
          const [userRes, ticketRes, openTicketRes] = await Promise.all([
            supabase
              .from('profiles')
              .select('id', { count: 'exact', head: true })
              .eq('division_id', division.id),
            supabase
              .from('tickets')
              .select('id', { count: 'exact', head: true })
              .eq('division_id', division.id),
            supabase
              .from('tickets')
              .select('id', { count: 'exact', head: true })
              .eq('division_id', division.id)
              .eq('status', 'OPEN'),
          ]);

          return {
            ...division,
            user_count: userRes.count || 0,
            ticket_count: ticketRes.count || 0,
            open_ticket_count: openTicketRes.count || 0,
          };
        })
      );

      return NextResponse.json({ data: enriched, count: enriched.length });
    }

    return NextResponse.json({ data: divisions, count });
  } catch (error: unknown) {
    return handleApiError(error, 'GET /api/divisions');
  }
}

export async function POST(request: NextRequest) {
  try {
    const { admin, error } = await requireAdminApi(request);
    if (error) return error;

    const body = await request.json();
    const { name, description } = body;

    if (!name || typeof name !== 'string') {
      return errorResponse('Name is required', 400);
    }

    const trimmedName = name.trim();
    if (trimmedName.length === 0) {
      return errorResponse('Name cannot be empty', 400);
    }

    if (trimmedName.length > 100) {
      return errorResponse('Name must be 100 characters or fewer', 400);
    }

    const { data: division, error: insertError } = await supabase
      .from('divisions')
      .insert({
        name: trimmedName,
        description: description || null,
      })
      .select('id, name, description, created_at, updated_at')
      .single();

    if (insertError) {
      if (insertError.code === '23505') {
        return errorResponse('A division with this name already exists', 409);
      }
      throw insertError;
    }

    try {
      await AuditLogService.logDivisionCreated(division.id, trimmedName, admin.id);
    } catch {
    }

    return successResponse(division);
  } catch (error: unknown) {
    return handleApiError(error, 'POST /api/divisions');
  }
}
