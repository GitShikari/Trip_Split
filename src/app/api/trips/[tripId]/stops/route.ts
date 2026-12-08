import { NextRequest, NextResponse } from 'next/server';
import { addStop, removeStop, updateStop } from '@/lib/repository';
import {
  getSearchParams,
  handleApiError,
  readJsonBody,
  readOptionalJsonBody,
  resolveAuthorizedTripActor,
} from '../../../_utils';

export const dynamic = 'force-dynamic';

type TripRouteContext = {
  params: Promise<{ tripId: string }>;
};

/**
 * POST /api/trips/[tripId]/stops
 * Adds a new stop (optionally inserted after `afterStopId`) and recomputes route metrics.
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

    const updated = await addStop(
      tripId,
      payload as unknown as Parameters<typeof addStop>[1]
    );
    return NextResponse.json(updated, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

/**
 * PATCH /api/trips/[tripId]/stops
 * Updates stop details or travel mode from the previous stop.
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

    const updated = await updateStop(
      tripId,
      payload as unknown as Parameters<typeof updateStop>[1]
    );
    return NextResponse.json(updated, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}

/**
 * DELETE /api/trips/[tripId]/stops
 * Removes a stop using `stopId` and `actorMemberId` from query params, headers, or JSON body.
 */
export async function DELETE(
  req: NextRequest,
  context: TripRouteContext
): Promise<NextResponse> {
  try {
    const { tripId } = await context.params;
    const body = await readOptionalJsonBody(req);
    const searchParams = getSearchParams(req);

    const stopIdFromBody =
      typeof body.stopId === 'string' ? body.stopId.trim() : '';
    const stopIdFromQuery = searchParams.get('stopId')?.trim() ?? '';
    const stopId = stopIdFromBody || stopIdFromQuery;
    const actorMemberId = await resolveAuthorizedTripActor(req, tripId, body);

    const updated = await removeStop(tripId, stopId, actorMemberId);
    return NextResponse.json(updated, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
