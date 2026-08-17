import { NextRequest, NextResponse } from 'next/server';
import { withPermission } from '@/lib/middleware/auth';
import { supabase } from '@/lib/supabase/server';
import { updateUserDivision, getUserById } from '@/lib/services/userService';
import { AuditLogService } from '@/lib/services/auditService';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withPermission(request, 'user:division:change', async (admin) => {
    const { id } = await params;

    let body: { division_id?: string | null };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body', data: null }, { status: 400 });
    }

    const { division_id } = body;
    const newDivisionId: string | null =
      division_id === '' || division_id === undefined ? null : division_id;

    if (newDivisionId !== null && typeof newDivisionId !== 'string') {
      return NextResponse.json(
        { error: 'division_id must be a string or null', data: null },
        { status: 400 }
      );
    }

    if (newDivisionId) {
      const { error: divError } = await supabase
        .from('divisions')
        .select('id')
        .eq('id', newDivisionId)
        .single();
      if (divError) {
        return NextResponse.json({ error: 'Division not found', data: null }, { status: 404 });
      }
    }

    let oldDivisionId: string | null = null;
    try {
      const existingUser = await getUserById(id);
      oldDivisionId = existingUser?.division_id ?? null;
    } catch {
      return NextResponse.json({ error: 'User not found', data: null }, { status: 404 });
    }

    const updatedUser = await updateUserDivision(id, newDivisionId);

    try {
      await AuditLogService.logUserDivisionChanged(id, oldDivisionId, newDivisionId, admin.id);
    } catch (auditError: unknown) {
      const message = auditError instanceof Error ? auditError.message : 'Unknown error';
      console.error('Failed to create audit log:', message);
    }

    return NextResponse.json({ user: updatedUser });
  });
}
