import { NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/server-admin';
import { successResponse, handleApiError } from '@/lib/api/responses';

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();

    const { supabase } = await import('@/lib/supabase/server');
    const { data: divisions, error } = await supabase
      .from('divisions')
      .select('id, name')
      .order('name');

    if (error) throw error;

    return successResponse(divisions);
  } catch (error: unknown) {
    return handleApiError(error, 'GET /api/divisions');
  }
}
