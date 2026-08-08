import { NextRequest, NextResponse } from 'next/server';
import { withAuthorization } from '@/lib/middleware/auth';
import { supabase } from '@/lib/supabase/server';
import { canAccessFile as canAccessTicket } from '@/lib/permissions';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuthorization(request, async (user) => {
    const { id } = await params;
    const body = await request.json();
    const { status } = body;

    const { data: ticket, error: fetchError } = await supabase
      .from('tickets')
      .select('creator_id')
      .eq('id', id)
      .single();

    if (fetchError || !ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    if (!canAccessTicket(user, ticket.creator_id)) {
      return NextResponse.json(
        { error: 'Forbidden: only owner or admin can update ticket' },
        { status: 403 }
      );
    }

    const { data: updatedTicket, error } = await supabase
      .from('tickets')
      .update({ status })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return NextResponse.json({ ticket: updatedTicket });
  });
}