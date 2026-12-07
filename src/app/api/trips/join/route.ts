import { NextRequest, NextResponse } from 'next/server';
import { joinTrip } from '@/lib/repository';
import { handleApiError, readJsonBody } from '../../_utils';

export const dynamic = 'force-dynamic';

/**
 * POST /api/trips/join
 * Joins an existing trip via invite code or reclaims an existing member profile.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body = await readJsonBody(req);
    const inputPayload: Record<string, unknown> =
      typeof body.reclaimMemberId === 'string' &&
      body.reclaimMemberId.trim().length > 0 &&
      body.name === undefined
        ? { ...body, name: 'Member' }
        : body;

    const result = await joinTrip(
      inputPayload as unknown as Parameters<typeof joinTrip>[0]
    );

    return NextResponse.json(
      {
        ...result.trip,
        joinedMember: result.member,
        alreadyMember: result.alreadyMember,
      },
      { status: 200 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
