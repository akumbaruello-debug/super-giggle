import { NextRequest, NextResponse } from 'next/server';
import { withAuthorization } from '@/lib/middleware/auth';
import { supabase } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  return withAuthorization(request, async (user, req) => {
    const { action } = await req.json();

    if (action === 'markAllRead') {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id);

      if (error) {
        console.error('Error marking all as read:', error);
        return NextResponse.json({ error: 'Failed to mark all as read' }, { status: 500 });
      }
      return NextResponse.json({ success: true });
    }

    if (action === 'deleteAll') {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('user_id', user.id);

      if (error) {
        console.error('Error deleting all notifications:', error);
        return NextResponse.json({ error: 'Failed to delete notifications' }, { status: 500 });
      }
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  });
}

export async function GET(request: NextRequest) {
  return withAuthorization(request, async (user) => {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get('limit') || '50', 10), 100);
    const offset = Math.max(parseInt(searchParams.get('offset') || '0', 10), 0);
    const unreadOnly = searchParams.get('unreadOnly') === 'true';

    let query = supabase
      .from('notifications')
      .select(`
        id,
        user_id,
        ticket_id,
        type,
        title,
        message,
        is_read,
        metadata,
        created_at,
        profiles!notifications_user_id_fkey(full_name, email, role)
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (unreadOnly) {
      query = query.eq('is_read', false);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching notifications:', error);
      return NextResponse.json({ error: 'Failed to fetch notifications' }, { status: 500 });
    }

    return NextResponse.json({ notifications: data ?? [] });
  });
}
