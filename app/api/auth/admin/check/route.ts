import { NextRequest, NextResponse } from 'next/server';
import { withAuthorization } from '@/lib/middleware/auth';

export async function GET(request: NextRequest) {
  return withAuthorization(request, async (authUser) => {
    if (authUser.role !== 'ADMIN') {
      return NextResponse.json({ admin: false }, { status: 403 });
    }

    return NextResponse.json({
      admin: true,
      user: { id: authUser.id, role: authUser.role },
    });
  });
}
