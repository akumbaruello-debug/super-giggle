import { NextRequest, NextResponse } from 'next/server';
import { withAuthorization } from '@/lib/middleware/auth';
import { createUserScopedClient } from '@/lib/supabase/server';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuthorization(request, async (user, req) => {
    const { id } = await params;
    const body = await request.json();
    const { status } = body;

    const client = await createUserScopedClient(req);

    const { data: ticket, error: fetchError } = await client
      .from('tickets')
      .select('creator_id, division_id')
      .eq('id', id)
      .single();

    if (fetchError || !ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    const { data: updatedTicket, error } = await client
      .from('tickets')
      .update({ status })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    return NextResponse.json({ ticket: updatedTicket });
  });
}
