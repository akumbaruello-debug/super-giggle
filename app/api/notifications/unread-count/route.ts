import { NextRequest, NextResponse } from 'next/server';
import { withAuthorization } from '@/lib/middleware/auth';
import { supabase } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  return withAuthorization(request, async (user) => {
    const { count, error } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('is_read', false);

    if (error) {
      console.error('Error fetching unread count:', error);
      return NextResponse.json({ error: 'Failed to fetch unread count' }, { status: 500 });
    }

    return NextResponse.json({ count: count ?? 0 });
  });
}