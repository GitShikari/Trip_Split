import { NextRequest, NextResponse } from 'next/server';
import { reorderStops } from '@/lib/repository';
import {
  handleApiError,
  readJsonBody,
  resolveAuthorizedTripActor,
} from '../../../../_utils';

export const dynamic = 'force-dynamic';

type TripRouteContext = {
  params: Promise<{ tripId: string }>;
};

/**
 * POST /api/trips/[tripId]/stops/reorder
 * Reorders trip route stops and recomputes stop types and inter-stop leg estimates.
 */
export async function POST(
  req: NextRequest,
  context: TripRouteContext
): Promise<NextResponse> {
  try {
    const { tripId } = await context.params;
    const body = await readJsonBody(req);
    const actorMemberId = await resolveAuthorizedTripActor(req, tripId, body);
    const payload = { ...body, actorMemberId };

    const updated = await reorderStops(
      tripId,
      payload as unknown as Parameters<typeof reorderStops>[1]
    );
    return NextResponse.json(updated, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
