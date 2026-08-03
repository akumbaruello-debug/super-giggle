import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server-admin';
import { supabase } from '@/lib/supabase/server';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    await requireAdmin();

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ status: 'ACTIVE' })
      .eq('id', id);

    if (updateError) {
      throw new Error(`Failed to unban user: ${updateError.message}`);
    }

    await supabase.auth.admin.updateUserById(
      id,
      { email_confirm: true }
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error in PUT /api/users/[id]/unban:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
