import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/server-admin';
import { AuditLogService } from '@/lib/services/auditService';
import { getClientIp, getUserAgent } from '@/lib/auditHelpers';

export async function POST(request: NextRequest) {
  try {
    const adminUser = await getAdminSession();

    if (!adminUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { userId, ipAddress, userAgent } = body;

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    await AuditLogService.logUserLoggedOut(userId, ipAddress || getClientIp(request), userAgent || getUserAgent(request));

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    console.error('Error logging user logout:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
