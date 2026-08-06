import { NextRequest, NextResponse } from 'next/server';
import { withPermission } from '@/lib/middleware/auth';
import { canDeleteUser } from '@/lib/permissions';
import { softDeleteUser } from '@/lib/services/userService';
import { AuditLogService } from '@/lib/services/auditService';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withPermission(request, 'user:delete', async (admin) => {
    const { id } = await params;

    const deleteCheck = await canDeleteUser(admin, id);
    if (!deleteCheck.allowed) {
      return NextResponse.json({ error: deleteCheck.reason }, { status: 403 });
    }

    await softDeleteUser(id);

    try {
      await AuditLogService.logUserSoftDeleted(id, admin.id);
    } catch (auditError: unknown) {
      const message = auditError instanceof Error ? auditError.message : 'Unknown error';
      console.error('Failed to create audit log:', message);
    }

    return NextResponse.json({ success: true });
  });
}