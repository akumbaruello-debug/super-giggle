import { NextRequest, NextResponse } from 'next/server';
import { withPermission } from '@/lib/middleware/auth';
import { restoreUser } from '@/lib/services/userService';
import { AuditLogService } from '@/lib/services/auditService';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withPermission(request, 'user:restore', async (admin) => {
    const { id } = await params;

    await restoreUser(id);

    try {
      await AuditLogService.logUserRestored(id, admin.id);
    } catch (auditError: unknown) {
      const message = auditError instanceof Error ? auditError.message : 'Unknown error';
      console.error('Failed to create audit log:', message);
    }

    return NextResponse.json({ success: true });
  });
}