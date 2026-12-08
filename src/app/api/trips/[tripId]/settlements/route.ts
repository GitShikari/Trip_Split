import { NextRequest, NextResponse } from 'next/server';
import { toggleSettlement } from '@/lib/repository';
import {
  handleApiError,
  readJsonBody,
  resolveAuthorizedTripActor,
} from '../../../_utils';

export const dynamic = 'force-dynamic';

type TripRouteContext = {
  params: Promise<{ tripId: string }>;
};

/**
 * POST /api/trips/[tripId]/settlements
 * Toggles a simplified settlement transfer between paid and pending.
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

    const updated = await toggleSettlement(
      tripId,
      payload as unknown as Parameters<typeof toggleSettlement>[1]
    );
    return NextResponse.json(updated, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
