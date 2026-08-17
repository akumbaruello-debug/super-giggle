import { NextRequest, NextResponse } from 'next/server';
import { withPermission } from '@/lib/middleware/auth';
import { inviteUser, InviteUserError } from '@/lib/services/userService';
import { AuditLogService } from '@/lib/services/auditService';

const RATE_LIMIT_MESSAGE = 'Invitation email rate limit reached. Please try again later.';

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

    try {
      const newUser = await inviteUser(email, role as 'ADMIN' | 'USER', division_id || null);

      if (!newUser) {
        return NextResponse.json({ error: 'Failed to invite user.' }, { status: 500 });
      }

      await AuditLogService.logUserInvited(newUser.id, role as string, admin.id);

      return NextResponse.json({ user: newUser }, { status: 201 });
    } catch (error: unknown) {
      if (error instanceof InviteUserError) {
        console.error('POST /api/users/invite:', error.message, { code: error.code, status: error.status });
        if (error.code === 'over_email_send_rate_limit') {
          return NextResponse.json(
            { error: RATE_LIMIT_MESSAGE, code: 'over_email_send_rate_limit' },
            { status: 429 }
          );
        }
        return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
      }
      const message = error instanceof Error ? error.message : 'Failed to invite user.';
      console.error('POST /api/users/invite:', message);
      const status = message.toLowerCase().includes('already exist') ? 409 : 500;
      return NextResponse.json({ error: message }, { status });
    }
  });
}
