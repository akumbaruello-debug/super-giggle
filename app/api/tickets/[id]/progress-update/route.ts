import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server-admin';
import { createUserScopedClient } from '@/lib/supabase/server';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(request);

    const { id } = await params;
    const body = await request.json();
    const { message, previous_status, new_status } = body;

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return NextResponse.json({ error: 'Update message is required' }, { status: 400 });
    }

    if (!new_status || typeof new_status !== 'string' || !['OPEN', 'PROCESS', 'DONE', 'REJECTED'].includes(new_status)) {
      return NextResponse.json({ error: 'Valid new status is required' }, { status: 400 });
    }

    const sb = await createUserScopedClient(request);

    // Get ticket info first
    const { data: ticket, error: ticketError } = await sb
      .from('tickets')
      .select('id, status, creator_id, division_id')
      .eq('id', id)
      .single();

    if (ticketError || !ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    const adminName = admin.full_name || 'Unknown Admin';
    const adminEmail = admin.email || 'unknown@example.com';

    // Insert the ticket update into history (triggers notification + last_update fields)
    const { data: ticketUpdate, error: insertError } = await sb
      .from('ticket_updates')
      .insert({
        ticket_id: id,
        admin_id: admin.id,
        message: message.trim(),
        previous_status: previous_status || ticket.status,
        new_status: new_status,
        updated_by_name: adminName,
        updated_by_email: adminEmail,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error creating ticket update:', insertError);
      return NextResponse.json({ error: 'Failed to create ticket update' }, { status: 500 });
    }

    // Update the ticket's status if new_status differs
    if (new_status !== ticket.status) {
      const { error: statusError } = await sb
        .from('tickets')
        .update({ status: new_status })
        .eq('id', id);

      if (statusError) {
        console.error('Error updating ticket status:', statusError);
        console.error('Warning: Status update failed but ticket update was recorded');
      }
    }

    // Refresh updated_at on the ticket
    await sb
      .from('tickets')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', id);

    // Notification is handled by the RLS trigger (notify_ticket_update_on_insert)
    // which creates a notification for the ticket creator after the update is saved.

    return NextResponse.json({
      success: true,
      ticketUpdate,
      message: 'Ticket update saved successfully'
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    console.error('Error in ticket progress update API:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
