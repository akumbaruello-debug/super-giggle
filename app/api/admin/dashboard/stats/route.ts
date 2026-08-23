import { NextRequest } from 'next/server';
import { successResponse, errorResponse, handleApiError } from '@/lib/api/responses';
import { withRole } from '@/lib/middleware/auth';
import { supabase } from '@/lib/supabase/server';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function parseDateParam(value: string | null): Date | null {
  if (!value || !DATE_PATTERN.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return isNaN(parsed.getTime()) ? null : parsed;
}

export async function GET(request: NextRequest) {
  return withRole(request, 'ADMIN', async () => {
    try {
      const { searchParams } = new URL(request.url);
      const allTime = searchParams.get('all') === '1';
      const dateFrom = searchParams.get('date_from');
      const dateTo = searchParams.get('date_to');

      let ticketRangeStart: string | null = null;
      let ticketRangeEnd: string | null = null;

      if (!allTime) {
        const from = parseDateParam(dateFrom);
        const to = parseDateParam(dateTo);
        if (from && to && from <= to) {
          ticketRangeStart = from.toISOString();
          ticketRangeEnd = new Date(to.getTime() + 86399999).toISOString();
        }
      }

      const { count: totalUsers, error: usersError } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      const { count: activeUsers, error: activeError } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'ACTIVE');

      const { count: bannedUsers, error: bannedError } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'BANNED');

      const buildTicketCountQuery = () => {
        let query = supabase
          .from('tickets')
          .select('*', { count: 'exact', head: true });
        if (ticketRangeStart) {
          query = query.gte('created_at', ticketRangeStart);
        }
        if (ticketRangeEnd) {
          query = query.lte('created_at', ticketRangeEnd);
        }
        return query;
      };

      const { count: openTickets, error: openError } = await buildTicketCountQuery().eq(
        'status',
        'OPEN'
      );

      const { count: inProgressTickets, error: progressError } =
        await buildTicketCountQuery().eq('status', 'PROCESS');

      const { count: closedTickets, error: closedError } =
        await buildTicketCountQuery().eq('status', 'DONE');

      if ([usersError, activeError, bannedError, openError, progressError, closedError].some(e => e)) {
        return errorResponse('Failed to fetch dashboard stats', 500);
      }

      const stats = {
        totalUsers: totalUsers ?? 0,
        activeUsers: activeUsers ?? 0,
        bannedUsers: bannedUsers ?? 0,
        openTickets: openTickets ?? 0,
        inProgressTickets: inProgressTickets ?? 0,
        closedTickets: closedTickets ?? 0,
      };

      return successResponse(stats);
    } catch (error) {
      return handleApiError(error, 'GET /api/admin/dashboard/stats');
    }
  });
}
