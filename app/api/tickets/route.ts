import { NextRequest, NextResponse } from 'next/server';
import { withAuthorization, withPermission } from '@/lib/middleware/auth';
import { createUserScopedClient, supabase } from '@/lib/supabase/server';
import { VALID_PRIORITIES } from '@/lib/ticketTypes';
import { successResponse, errorResponse, handleApiError } from '@/lib/api/responses';

export async function GET(request: NextRequest) {
  return withPermission(request, 'ticket:read:any', async () => {
    const { searchParams } = new URL(request.url);
    const divisionId = searchParams.get('division_id');

    let query = supabase
      .from('tickets')
      .select(`
        id,
        ticket_number,
        title,
        description,
        status,
        priority,
        division_id,
        creator_id,
        created_at,
        updated_at,
        last_update_at,
        last_update_message,
        last_update_by,
        last_update_by_email,
        profiles!tickets_creator_id_fkey (
          email,
          full_name
        ),
        divisions!tickets_division_id_fkey (
          name
        )
      `)
      .order('created_at', { ascending: false });

    if (divisionId) {
      query = query.eq('division_id', divisionId);
    }

    const { data: tickets, error } = await query;

    if (error) {
      throw error;
    }

    return NextResponse.json({ tickets });
  });
}

function generateTicketNumber(): string {
  const now = new Date();
  const yymmdd = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `TCK-${yymmdd}-${rand}`;
}

export async function POST(request: NextRequest) {
  try {
    return await withAuthorization(request, async (user) => {
      if (user.status === 'BANNED') {
        return errorResponse('Account is banned', 403);
      }

      let body: Record<string, unknown>;
      try {
        body = await request.json();
      } catch {
        return errorResponse('Invalid JSON body', 400);
      }

      const subject = typeof body.subject === 'string'
        ? body.subject.trim()
        : typeof body.title === 'string'
          ? body.title.trim()
          : '';
      const description = typeof body.description === 'string' ? body.description.trim() : '';
      const priority = typeof body.priority === 'string' ? body.priority : '';

      const errors: Record<string, string> = {};
      if (!subject) errors.subject = 'Subject is required';
      else if (subject.length > 255) errors.subject = 'Subject must be 255 characters or fewer';
      if (!description) errors.description = 'Description is required';
      if (!priority || !VALID_PRIORITIES.includes(priority as (typeof VALID_PRIORITIES)[number])) {
        errors.priority = 'Priority is required';
      }

      if (Object.keys(errors).length > 0) {
        return NextResponse.json(
          { data: null, error: 'Validation failed', details: errors },
          { status: 400 }
        );
      }

      // Use the user-scoped client so RLS auth.uid() resolves to the authenticated
      // user's JWT (carried via cookies OR the Authorization bearer header).
      // creator_id / division_id are never trusted from the browser — both are
      // derived server-side from the profile looked up under the user's own JWT.
      const sb = await createUserScopedClient(request);

      const { data: profile, error: profileError } = await sb
        .from('profiles')
        .select('id, division_id')
        .eq('auth_id', user.auth_id)
        .single();

      if (profileError || !profile || !profile.division_id) {
        return errorResponse('Profile or division not found', 404);
      }

      const insertPayload = {
        title: subject,
        description,
        priority,
        category: 'IT',
        creator_id: profile.id,
        division_id: profile.division_id,
        status: 'OPEN',
        ticket_number: generateTicketNumber(),
      };

      const { data: ticket, error: insertError } = await sb
        .from('tickets')
        .insert(insertPayload)
        .select()
        .single();

      if (insertError || !ticket) {
        console.error('Error creating ticket:', insertError);
        return errorResponse(insertError?.message ?? 'Failed to create ticket', 500);
      }

      return successResponse(ticket, { status: 201 });
    });
  } catch (error) {
    return handleApiError(error, 'POST /api/tickets');
  }
}
