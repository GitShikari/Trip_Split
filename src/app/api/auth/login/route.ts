import { NextRequest, NextResponse } from 'next/server';
import { applySessionCookie } from '@/lib/auth';
import { authenticateUser } from '@/lib/repository';
import { handleApiError, readJsonBody } from '../../_utils';

export const dynamic = 'force-dynamic';

/**
 * POST /api/auth/login
 * Authenticates username + password and sets an HttpOnly signed session cookie.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body = await readJsonBody(req);
    const user = await authenticateUser(
      body as unknown as Parameters<typeof authenticateUser>[0]
    );
    const res = NextResponse.json({ user }, { status: 200 });
    return applySessionCookie(res, user);
  } catch (err) {
    return handleApiError(err);
  }
}
