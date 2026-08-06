import { NextRequest, NextResponse } from 'next/server';
import { withPermission } from '@/lib/middleware/auth';
import { supabase } from '@/lib/supabase/server';
import { canBanUser } from '@/lib/permissions';
import { safeCreateAuditLogWithActor } from '@/lib/services/auditService';
import { successResponse, errorResponse, handleApiError } from '@/lib/api/responses';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withPermission(request, 'user:ban', async (admin) => {
    try {
      const { id } = await params;

      const { data: targetUser, error: fetchError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', id)
        .single();

      if (fetchError || !targetUser) {
        return errorResponse('User not found', 404);
      }

      const banCheck = canBanUser(admin, id, targetUser.role as 'ADMIN' | 'USER');
      if (!banCheck.allowed) {
        return errorResponse(banCheck.reason ?? 'Forbidden', 403);
      }

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ status: 'BANNED' })
        .eq('id', id);

      if (updateError) {
        throw new Error(`Failed to ban user: ${updateError.message}`);
      }

      await supabase.auth.admin.updateUserById(
        id,
        { email_confirm: false }
      );

      await safeCreateAuditLogWithActor({
        action: 'USER_BANNED',
        actorId: admin.id,
        targetUserId: id,
      });

      return successResponse({ success: true });
    } catch (error) {
      return handleApiError(error, 'PUT /api/users/[id]/ban');
    }
  });
}