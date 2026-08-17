import { NextRequest } from 'next/server';
import { getAdminSession } from '@/lib/server-admin';
import { supabase } from '@/lib/supabase/server';
import { successResponse, errorResponse, handleApiError } from '@/lib/api/responses';

async function requireAdminApi(request: NextRequest) {
  const admin = await getAdminSession(request);
  if (!admin) {
    return { admin: null, error: errorResponse('Forbidden', 403) };
  }
  return { admin, error: null };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error: authErr } = await requireAdminApi(request);
    if (authErr) return authErr;
    const { id } = await params;

    const { searchParams } = new URL(request.url);
    const accountsLimit = Math.min(
      Math.max(parseInt(searchParams.get('accountsLimit') || '10', 10) || 10, 1),
      50
    );
    const ticketsLimit = Math.min(
      Math.max(parseInt(searchParams.get('ticketsLimit') || '5', 10) || 5, 1),
      50
    );

    const [
      divisionRes,
      totalAccountsRes,
      totalTicketsRes,
      openTicketsRes,
      inProgressTicketsRes,
      doneTicketsRes,
      rejectedTicketsRes,
      recentTicketsRes,
      accountsRes,
    ] = await Promise.all([
      supabase
        .from('divisions')
        .select('id, name, description, created_at, updated_at')
        .eq('id', id)
        .single(),
      supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('division_id', id),
      supabase
        .from('tickets')
        .select('id', { count: 'exact', head: true })
        .eq('division_id', id),
      supabase
        .from('tickets')
        .select('id', { count: 'exact', head: true })
        .eq('division_id', id)
        .eq('status', 'OPEN'),
      supabase
        .from('tickets')
        .select('id', { count: 'exact', head: true })
        .eq('division_id', id)
        .eq('status', 'PROCESS'),
      supabase
        .from('tickets')
        .select('id', { count: 'exact', head: true })
        .eq('division_id', id)
        .eq('status', 'DONE'),
      supabase
        .from('tickets')
        .select('id', { count: 'exact', head: true })
        .eq('division_id', id)
        .eq('status', 'REJECTED'),
      supabase
        .from('tickets')
        .select(
          'id, ticket_number, title, status, priority, category, updated_at, created_at, creator_id, profiles!tickets_creator_id_fkey(full_name, email)'
        )
        .eq('division_id', id)
        .order('updated_at', { ascending: false })
        .limit(ticketsLimit),
      supabase
        .from('profiles')
        .select('id, full_name, email, role, status, created_at')
        .eq('division_id', id)
        .order('created_at', { ascending: false })
        .limit(accountsLimit),
    ]);

    if (divisionRes.error) {
      if (divisionRes.error.code === 'PGRST116') {
        return errorResponse('Division not found', 404);
      }
      throw divisionRes.error;
    }
    if (!divisionRes.data) {
      return errorResponse('Division not found', 404);
    }

    return successResponse({
      division: divisionRes.data,
      stats: {
        total_accounts: totalAccountsRes.count || 0,
        total_tickets: totalTicketsRes.count || 0,
        open_tickets: openTicketsRes.count || 0,
        in_progress_tickets: inProgressTicketsRes.count || 0,
        done_tickets: doneTicketsRes.count || 0,
        rejected_tickets: rejectedTicketsRes.count || 0,
      },
      recent_tickets: recentTicketsRes.data || [],
      accounts: accountsRes.data || [],
    });
  } catch (error: unknown) {
    return handleApiError(error, 'GET /api/divisions/[id]/detail');
  }
}
