import { cookies } from 'next/headers';
import { supabase } from '@/lib/supabase/server';
import { successResponse, errorResponse, handleApiError } from '@/lib/api/responses';
import { getProfileRole } from '@/lib/repositories/profileRepository';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_session')?.value;

    if (!token) {
      return errorResponse('Unauthorized', 401);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return errorResponse('Unauthorized', 401);
    }

    const role = await getProfileRole(user.id);
    if (role !== 'ADMIN') {
      return errorResponse('Forbidden', 403);
    }

    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

    const { data: tickets, error: ticketsError } = await supabase
      .from('tickets')
      .select('status, category, division_id, created_at')
      .gte('created_at', oneYearAgo.toISOString());

    if (ticketsError) throw ticketsError;

    const ticketsByStatus = groupBy(tickets || [], 'status');
    const ticketsByCategory = groupBy(tickets || [], 'category');
    const ticketsByDivision = groupBy(tickets || [], 'division_id');
    const monthlyTrend = groupByMonth(tickets || []);

    return successResponse({
      ticketsByStatus,
      ticketsByCategory,
      ticketsByDivision,
      monthlyTrend,
    });
  } catch (error) {
    return handleApiError(error, 'GET /api/admin/dashboard/charts');
  }
}

function groupBy(
  data: Array<Record<string, string | undefined>>,
  key: string
): Array<{ label: string; count: number }> {
  const grouped: Record<string, number> = {};
  for (const item of data) {
    const value = item[key] || 'Unknown';
    grouped[value] = (grouped[value] || 0) + 1;
  }
  return Object.entries(grouped).map(([label, count]) => ({ label, count }));
}

function groupByMonth(
  data: Array<{ created_at?: string }>
): Array<{ month: string; count: number }> {
  const months: Record<string, number> = {};
  for (const item of data) {
    const date = new Date(item.created_at || '');
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    months[monthKey] = (months[monthKey] || 0) + 1;
  }
  return Object.entries(months)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, count]) => ({ month, count }));
}