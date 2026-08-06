import { NextRequest, NextResponse } from 'next/server';
import { withPermission } from '@/lib/middleware/auth';
import { supabase } from '@/lib/supabase/server';
import { sendPasswordResetEmail } from '@/lib/services/userService';
import { AuditLogService } from '@/lib/services/auditService';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withPermission(request, 'user:password:reset', async (admin) => {
    try {
      const { id } = await params;

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, email, full_name')
        .eq('id', id)
        .single();

      if (profileError || !profile) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
      }

      await sendPasswordResetEmail(profile.email);

      try {
        await AuditLogService.logUserPasswordReset(id, admin.id);
      } catch (auditError: unknown) {
        const message = auditError instanceof Error ? auditError.message : 'Unknown error';
        console.error('Failed to create audit log:', message);
      }

      return NextResponse.json({ success: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to send reset email';
      console.error('POST /api/users/[id]/reset-password:', message);
      return NextResponse.json({ error: message }, { status: 500 });
    }
  });
}