import { NextRequest } from 'next/server';
import { withPermission } from '@/lib/middleware/auth';
import { checkLastAdmin, updateUserRole, getUserById } from '@/lib/services/userService';
import { successResponse, errorResponse, handleApiError } from '@/lib/api/responses';
import { isValidRole } from '@/lib/api/validation';
import { AuditLogService } from '@/lib/services/auditService';
import { supabase } from '@/lib/supabase/server';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withPermission(request, 'user:role:change', async (admin) => {
    try {
      const { id } = await params;
      const { role } = await request.json();

      if (!isValidRole(role)) {
        return errorResponse('Invalid role', 400);
      }

      if (admin.id === id) {
        return errorResponse('Cannot modify your own role', 403);
      }

      const user = await getUserById(id);

      if (!user) {
        return errorResponse('User not found', 404);
      }

      const isLastAdmin = await checkLastAdmin(id, role);

      if (isLastAdmin && role === 'USER') {
        return errorResponse('Cannot remove the last admin account', 403);
      }

      await updateUserRole(id, role);
      await supabase.auth.admin.updateUserById(id, { user_metadata: { role } });

      try {
        await AuditLogService.logUserRoleChanged(id, user.role, role, admin.id);
      } catch {}

      return successResponse({ success: true });
    } catch (error: unknown) {
      return handleApiError(error, 'PUT /api/users/[id]/role');
    }
  });
}