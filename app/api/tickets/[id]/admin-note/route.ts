import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server-admin';
import { supabase } from '@/lib/supabase/server';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();

    const { note } = await request.json();

    if (!note || typeof note !== 'string' || note.trim().length === 0) {
      return NextResponse.json({ error: 'Note is required' }, { status: 400 });
    }

    const { id } = await params;

    const { data: ticket, error: fetchError } = await supabase
      .from('tickets')
      .select('id, admin_notes')
      .eq('id', id)
      .single();

    if (fetchError || !ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    const updatedAdminNotes = note;

    const { error: updateError } = await supabase
      .from('tickets')
      .update({ admin_notes: updatedAdminNotes })
      .eq('id', id);

    if (updateError) {
      throw new Error(`Failed to update ticket: ${updateError.message}`);
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    console.error('Error in admin-note API:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
