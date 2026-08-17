import { NextRequest } from 'next/server';
import { successResponse, errorResponse, handleApiError } from '@/lib/api/responses';
import { withRole } from '@/lib/middleware/auth';
import { supabase } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  return withRole(request, 'ADMIN', async () => {
    try {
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

      const { count: openTickets, error: openError } = await supabase
        .from('tickets')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'OPEN');

      const { count: inProgressTickets, error: progressError } = await supabase
        .from('tickets')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'PROCESS');

      const { count: closedTickets, error: closedError } = await supabase
        .from('tickets')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'DONE');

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
