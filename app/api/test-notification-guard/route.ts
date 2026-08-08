import { NextRequest, NextResponse } from 'next/server';
import { withPermission } from '@/lib/middleware/auth';
import { createNotification, createNotificationIfNotExists } from '@/lib/services/notificationService';

export async function POST(request: NextRequest) {
  return withPermission(request, 'admin:check', async () => {
    const body = await request.json();
    const { mode } = body;

    try {
      if (mode === 'createNotification') {
        const data = await createNotification({
          user_id: body.user_id,
          ticket_id: body.ticket_id,
          type: body.type,
          title: body.title,
          message: body.message,
          metadata: body.metadata,
        });
        return NextResponse.json({ ok: true, data });
      }
      if (mode === 'createNotificationIfNotExists') {
        const data = await createNotificationIfNotExists(
          body.user_id,
          body.ticket_id,
          body.type,
          body.title,
          body.message,
          body.metadata
        );
        return NextResponse.json({ ok: true, data });
      }
      return NextResponse.json({ error: 'unknown mode' }, { status: 400 });
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Unknown error';
      return NextResponse.json({ error: message }, { status: 400 });
    }
  });
}