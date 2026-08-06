import { NextRequest, NextResponse } from 'next/server';
import { withPermission } from '@/lib/middleware/auth';
import { supabase } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  return withPermission(request, 'ticket:read:any', async () => {
    const { data: tickets, error } = await supabase
      .from('tickets')
      .select(`
        id,
        title,
        description,
        status,
        priority,
        division,
        created_by,
        created_at,
        updated_at,
        profiles!tickets_created_by_fkey (
          email,
          full_name
        )
      `)
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    return NextResponse.json({ tickets });
  });
}
