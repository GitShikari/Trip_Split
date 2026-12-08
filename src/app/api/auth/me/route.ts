import { NextRequest, NextResponse } from 'next/server';
import { applySessionCookie } from '@/lib/auth';
import { updateUserProfile } from '@/lib/repository';
import {
  getOptionalAuthUser,
  handleApiError,
  readJsonBody,
  requireAuthUser,
} from '../../_utils';

export const dynamic = 'force-dynamic';

/**
 * GET /api/auth/me
 * Returns the currently signed-in user or `{ user: null }`.
 */
export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const user = await getOptionalAuthUser(req);
    return NextResponse.json({ user: user ?? null }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}

/**
 * PATCH /api/auth/me
 * Updates the signed-in user's profile (UPI ID / full name) and refreshes the session cookie.
 */
export async function PATCH(req: NextRequest): Promise<NextResponse> {
  try {
    const user = await requireAuthUser(req);
    const body = await readJsonBody(req);
    const updatedUser = await updateUserProfile(
      user.userId,
      body as unknown as Parameters<typeof updateUserProfile>[1]
    );
    const res = NextResponse.json({ user: updatedUser }, { status: 200 });
    return applySessionCookie(res, updatedUser);
  } catch (err) {
    return handleApiError(err);
  }
}
