import { NextRequest, NextResponse } from 'next/server';
import { withAuthorization } from '@/lib/middleware/auth';
import { supabaseServerClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  return withAuthorization(request, async (user) => {
    let body: { email?: string } = {};
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const submittedEmail = (body.email ?? '').toString().trim().toLowerCase();
    const sessionEmail = (user.email ?? '').toLowerCase();
    if (!submittedEmail || submittedEmail !== sessionEmail) {
      return NextResponse.json(
        { error: 'Email does not match your account.' },
        { status: 400 }
      );
    }

    const { data: admins, error: adminError } = await supabaseServerClient
      .from('profiles')
      .select('id')
      .eq('role', 'ADMIN')
      .eq('status', 'ACTIVE');

    if (adminError) {
      console.error('Failed to fetch admins for password reset request:', adminError);
      return NextResponse.json(
        { error: 'Could not submit password reset request.' },
        { status: 500 }
      );
    }

    if (!admins || admins.length === 0) {
      return NextResponse.json(
        { error: 'No active administrators are available to receive the request.' },
        { status: 503 }
      );
    }

    const title = 'Password reset requested';
    const message = `${user.full_name || user.email} has requested a password reset.`;

    const inserts = admins.map((admin) => ({
      user_id: admin.id,
      type: 'PASSWORD_RESET',
      title,
      message,
      metadata: {
        requested_by: user.id,
        requested_by_email: user.email,
      },
    }));

    const { error: insertError } = await supabaseServerClient
      .from('notifications')
      .insert(inserts);

    if (insertError) {
      console.error('Failed to create password reset notifications:', insertError);
      return NextResponse.json(
        { error: 'Could not submit password reset request.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  });
}