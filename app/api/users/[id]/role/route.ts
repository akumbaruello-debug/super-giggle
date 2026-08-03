import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server-admin';
import { supabase } from '@/lib/supabase/server';
import { checkLastAdmin } from '@/lib/services/userService';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const admin = await requireAdmin();

    const { role } = await request.json();

    if (!role || !['ADMIN', 'USER'].includes(role)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
    }

    if (admin.id === id) {
      return NextResponse.json({ error: 'Cannot modify your own role' }, { status: 403 });
    }

    const { data: user, error: fetchError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', id)
      .single();

    if (fetchError || !user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const isLastAdmin = await checkLastAdmin(id, role);

    if (isLastAdmin && role === 'USER') {
      return NextResponse.json({ error: 'Cannot remove the last admin account' }, { status: 403 });
    }

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ role })
      .eq('id', id);

    if (updateError) {
      throw new Error(`Failed to update role: ${updateError.message}`);
    }

    await supabase.auth.admin.updateUserById(
      id,
      { user_metadata: { role } }
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error in PUT /api/users/[id]/role:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
