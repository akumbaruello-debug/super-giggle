import { NextRequest } from 'next/server';
import { successResponse, handleApiError } from '@/lib/api/responses';
import { withRole } from '@/lib/middleware/auth';
import { supabase } from '@/lib/supabase/server';

const PAGE_SIZE = 10;

export async function GET(request: NextRequest) {
  return withRole(request, 'ADMIN', async () => {
    try {
      const [latestTickets, latestUsers, latestAuditLogs] = await Promise.all([
        supabase.from('tickets').select('*, profiles(*)').order('updated_at', { ascending: false }).limit(PAGE_SIZE),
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
  });
}
