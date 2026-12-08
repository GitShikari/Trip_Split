import { NextRequest, NextResponse } from 'next/server';
import {
  AppError,
  getTripHydrated,
  updateTripSettings,
} from '@/lib/repository';
import {
  handleApiError,
  readJsonBody,
  resolveAuthorizedTripActor,
} from '../../_utils';

export const dynamic = 'force-dynamic';

type TripRouteContext = {
  params: Promise<{ tripId: string }>;
};

/**
 * GET /api/trips/[tripId]
 * Returns the full hydrated trip payload (trip, expenses, activities, analytics).
 */
export async function GET(
  _req: NextRequest,
  context: TripRouteContext
): Promise<NextResponse> {
  try {
    const { tripId } = await context.params;
    const payload = await getTripHydrated(tripId);
    if (!payload) {
      throw new AppError('Trip not found', 404);
    }
    return NextResponse.json(payload, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}

/**
 * PATCH /api/trips/[tripId]
 * Admin-only trip settings mutation (name, dates, close/reopen status).
 */
export async function PATCH(
  req: NextRequest,
  context: TripRouteContext
): Promise<NextResponse> {
  try {
    const { tripId } = await context.params;
    const body = await readJsonBody(req);
    const actorMemberId = await resolveAuthorizedTripActor(req, tripId, body);
    const payload = { ...body, actorMemberId };

    const updated = await updateTripSettings(
      tripId,
      payload as unknown as Parameters<typeof updateTripSettings>[1]
    );
    return NextResponse.json(updated, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
