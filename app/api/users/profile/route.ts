import { NextRequest, NextResponse } from 'next/server';
import { withAuthorization } from '@/lib/middleware/auth';
import { supabase } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  return withAuthorization(request, async (user) => {
    const { data: profile, error } = await supabase
      .from('profiles')
      .select(`
        id,
        auth_id,
        role,
        status,
        full_name,
        email,
        division_id,
        created_at,
        updated_at,
        divisions(name)
      `)
      .eq('id', user.id)
      .single();

    if (error || !profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    return NextResponse.json({ profile });
  });
}

export async function PATCH(request: NextRequest) {
  return withAuthorization(request, async (user) => {
    const body = await request.json();
    const allowedFields = ['full_name', 'division_id'] as const;
    const updates: Record<string, unknown> = {};

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updates[field] = body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 });
    }

    updates.updated_at = new Date().toISOString();

    const { data: profile, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id)
      .select(`
        id,
        auth_id,
        role,
        status,
        full_name,
        email,
        division_id,
        created_at,
        updated_at,
        divisions(name)
      `)
      .single();

    if (error) {
      console.error('Error updating profile:', error);
      return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
    }

    return NextResponse.json({ profile });
  });
}