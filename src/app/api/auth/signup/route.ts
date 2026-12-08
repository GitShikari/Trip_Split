import { NextRequest, NextResponse } from 'next/server';
import { applySessionCookie } from '@/lib/auth';
import { registerUser } from '@/lib/repository';
import { handleApiError, readJsonBody } from '../../_utils';

export const dynamic = 'force-dynamic';

/**
 * POST /api/auth/signup
 * Registers a new user with fullName, username, password, and optional upiId,
 * then sets an HttpOnly signed session cookie.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body = await readJsonBody(req);
    const user = await registerUser(
      body as unknown as Parameters<typeof registerUser>[0]
    );
    const res = NextResponse.json({ user }, { status: 201 });
    return applySessionCookie(res, user);
  } catch (err) {
    return handleApiError(err);
  }
}
