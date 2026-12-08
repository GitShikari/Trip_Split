import { NextRequest, NextResponse } from 'next/server';
import { applySessionCookie } from '@/lib/auth';
import { loginDemoUser } from '@/lib/repository';
import { handleApiError, readOptionalJsonBody } from '../../_utils';

export const dynamic = 'force-dynamic';

/**
 * POST /api/auth/demo
 * One-click evaluator login for pre-seeded demo accounts (aman, riya, karan, neha).
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body = await readOptionalJsonBody(req);
    const requested =
      typeof body.username === 'string' && body.username.trim().length > 0
        ? body.username.trim().toLowerCase()
        : 'aman';
    const user = await loginDemoUser(requested);
    const res = NextResponse.json({ user }, { status: 200 });
    return applySessionCookie(res, user);
  } catch (err) {
    return handleApiError(err);
  }
}
