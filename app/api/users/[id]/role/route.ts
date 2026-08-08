import { NextRequest } from 'next/server';
import { withPermission } from '@/lib/middleware/auth';
import { createUserScopedClient } from '@/lib/supabase/server';
import { checkLastAdmin, updateUserRole, getUserById } from '@/lib/services/userService';
import { successResponse, errorResponse, handleApiError } from '@/lib/api/responses';
import { isValidRole } from '@/lib/api/validation';
import { canChangeRole } from '@/lib/permissions';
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

      const roleCheck = canChangeRole(
        admin,
        id,
        user.role as 'ADMIN' | 'USER'
      );
      if (!roleCheck.allowed) {
        return errorResponse(roleCheck.reason ?? 'Forbidden', 403);
      }

      const isLastAdmin = await checkLastAdmin(id, role);

      if (isLastAdmin && role === 'USER') {
        return errorResponse('Cannot remove the last admin account', 403);
      }

      // Propagate the admin's JWT so the DB-level role-change guard
      // trigger can resolve auth.uid() / is_admin() correctly.
      const adminClient = await createUserScopedClient(request);
      await updateUserRole(id, role, admin.id, adminClient);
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