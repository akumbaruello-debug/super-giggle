import { NextRequest, NextResponse } from 'next/server';
import { withPermission } from '@/lib/middleware/auth';
import { updateUserDivision } from '@/lib/services/userService';
import { AuditLogService } from '@/lib/services/auditService';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withPermission(request, 'user:division:change', async (admin) => {
    const { id } = await params;
    const { division_id } = await request.json();

    const updatedUser = await updateUserDivision(id, division_id === '' ? null : division_id);

    try {
      await AuditLogService.logUserDivisionChanged(id, updatedUser?.division_id || null, division_id === '' ? null : division_id, admin.id);
    } catch (auditError: unknown) {
      const message = auditError instanceof Error ? auditError.message : 'Unknown error';
      console.error('Failed to create audit log:', message);
    }

    return NextResponse.json({ user: updatedUser });
  });
}
