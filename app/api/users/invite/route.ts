import { NextRequest, NextResponse } from 'next/server';
import { withPermission } from '@/lib/middleware/auth';
import { inviteUser, sendInviteEmail } from '@/lib/services/userService';
import { AuditLogService } from '@/lib/services/auditService';

export async function POST(request: NextRequest) {
  return withPermission(request, 'user:invite', async (admin) => {
    const body = await request.json();
    const { email, role, division_id } = body;

    if (!email || !role) {
      return NextResponse.json({ error: 'Email and role are required' }, { status: 400 });
    }

    if (!['ADMIN', 'USER'].includes(role)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
    }

    const newUser = await inviteUser(email, role as 'ADMIN' | 'USER', division_id || null);

    if (newUser) {
      try {
        await sendInviteEmail(email, newUser.id);
        await AuditLogService.logUserInvited(newUser.id, role as string, admin.id);
      } catch (emailError: unknown) {
        console.error('Failed to send invite email:', emailError);
      }
    }

    return NextResponse.json({ user: newUser }, { status: 201 });
  });
}