import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/middleware/auth';
import { AuditLogService } from '@/lib/services/auditService';
import { getClientIp, getUserAgent } from '@/lib/auditHelpers';

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const ipAddress = getClientIp(request) ?? undefined;
    const userAgent = getUserAgent(request) ?? undefined;

    await AuditLogService.logUserLoggedOut(user.id, ipAddress, userAgent);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    console.error('Error logging user logout:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
