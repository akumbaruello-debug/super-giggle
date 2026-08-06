import { NextRequest, NextResponse } from 'next/server';
import { withPermission } from '@/lib/middleware/auth';
import { supabase } from '@/lib/supabase/server';
import { AuditLogService } from '@/lib/services/auditService';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withPermission(request, 'user:restore', async (admin) => {
    const { id } = await params;

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ status: 'ACTIVE' })
      .eq('id', id);

    if (updateError) {
      throw new Error(`Failed to unban user: ${updateError.message}`);
    }

    await supabase.auth.admin.updateUserById(
      id,
      { email_confirm: true }
    );

    try {
      await AuditLogService.logUserUnbanned(id, admin.id);
    } catch (auditError: unknown) {
      const message = auditError instanceof Error ? auditError.message : 'Unknown error';
      console.error('Failed to create audit log:', message);
    }

    return NextResponse.json({ success: true });
  });
}