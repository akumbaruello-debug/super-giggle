import { cookies } from 'next/headers';
import { supabase } from '@/lib/supabase/server';
import { successResponse, errorResponse, handleApiError } from '@/lib/api/responses';
import { getProfileRole } from '@/lib/repositories/profileRepository';

const PAGE_SIZE = 10;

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

    const [latestTickets, latestUsers, latestAuditLogs] = await Promise.all([
      supabase.from('tickets').select('*, profiles(*), divisions(*)').order('created_at', { ascending: false }).limit(PAGE_SIZE),
      supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(PAGE_SIZE),
      supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(PAGE_SIZE)
    ]);

    const recentActivity = {
      latestTickets: latestTickets.data || [],
      latestUsers: latestUsers.data || [],
      latestAuditLogs: latestAuditLogs.data || []
    };

    return successResponse(recentActivity);
  } catch (error) {
    return handleApiError(error, 'GET /api/admin/dashboard/recent');
  }
}
