import { NextRequest, NextResponse } from 'next/server';
import { AppError, getTripHydrated, joinTrip } from '@/lib/repository';
import {
  getOptionalAuthUser,
  handleApiError,
  readJsonBody,
  requireAuthUser,
} from '../../_utils';

export const dynamic = 'force-dynamic';

/**
 * POST /api/trips/join
 * Joins an existing trip via invite code. Non-demo trips require authentication (`401`).
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body = await readJsonBody(req);
    const joinCode = typeof body.joinCode === 'string' ? body.joinCode.trim() : '';
    if (!joinCode) {
      throw new AppError('joinCode is required', 400);
    }

    const target = await getTripHydrated(joinCode);
    if (!target) {
      throw new AppError(`No trip found with join code "${joinCode.toUpperCase()}"`, 404);
    }

    const user = target.trip.isDemo
      ? await getOptionalAuthUser(req)
      : await requireAuthUser(req);

    const inputPayload: Record<string, unknown> =
      typeof body.reclaimMemberId === 'string' &&
      body.reclaimMemberId.trim().length > 0 &&
      body.name === undefined
        ? { ...body, name: user?.fullName ?? 'Member' }
        : body;

    const result = await joinTrip(
      inputPayload as unknown as Parameters<typeof joinTrip>[0],
      user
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
