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
      throw new Error('Failed to fetch dashboard stats');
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
}
