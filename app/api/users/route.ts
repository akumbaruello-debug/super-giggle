import { NextRequest, NextResponse } from 'next/server';
import { withPermission } from '@/lib/middleware/auth';
import { getUsersWithPagination } from '@/lib/services/userService';
import { successResponse, handleApiError } from '@/lib/api/responses';

export async function GET(request: NextRequest) {
  return withPermission(request, 'user:read', async (user, req) => {
    try {
      const searchParams = request.nextUrl.searchParams;
      const page = parseInt(searchParams.get('page') || '1', 10);
      const limit = parseInt(searchParams.get('limit') || '10', 10);
      const searchTerm = searchParams.get('search') || undefined;
      const role = searchParams.get('role') as 'ADMIN' | 'USER' | undefined;
      const status = searchParams.get('status') as 'ACTIVE' | 'BANNED' | 'PENDING_INVITATION' | 'DELETED' | undefined;
      const division_id = searchParams.get('division_id') || undefined;
      const sortBy = searchParams.get('sortBy') || 'created_at';
      const sortOrder = searchParams.get('sortOrder') as 'asc' | 'desc' || 'desc';

      const offset = (page - 1) * limit;

      const { data: users, count } = await getUsersWithPagination(searchTerm, {
        role,
        status,
        division_id
      }, sortBy, sortOrder, limit, offset);

      const responsePayload = {
        users: users || [],
        pagination: {
          page,
          limit,
          total: count || 0,
          totalPages: Math.ceil((count || 0) / limit)
        }
      };

      return successResponse(responsePayload);
    } catch (error) {
      return handleApiError(error, 'GET /api/users');
    }
  });
}
