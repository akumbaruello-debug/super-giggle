import { NextRequest, NextResponse } from 'next/server';
import { createUserScopedClient } from '@/lib/supabase/server';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const sb = await createUserScopedClient(request);

    const { data: updates, error } = await sb
      .from('ticket_updates')
      .select('*')
      .eq('ticket_id', id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching ticket updates:', error);
      return NextResponse.json({ error: 'Failed to fetch ticket updates' }, { status: 500 });
    }

    return NextResponse.json({ updates: updates || [] });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    console.error('Error in ticket updates API:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
