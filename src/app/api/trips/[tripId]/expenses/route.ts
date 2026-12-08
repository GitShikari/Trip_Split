import { NextRequest, NextResponse } from 'next/server';
import { createExpense } from '@/lib/repository';
import {
  ensureTripOpenForExpenses,
  handleApiError,
  readJsonBody,
  resolveAuthorizedTripActor,
} from '../../../_utils';

export const dynamic = 'force-dynamic';

type TripRouteContext = {
  params: Promise<{ tripId: string }>;
};

/**
 * POST /api/trips/[tripId]/expenses
 * Validates trip open state, member eligibility, and exact/equal/shares splits,
 * then logs a new expense and returns the updated hydrated trip payload.
 */
export async function POST(
  req: NextRequest,
  context: TripRouteContext
): Promise<NextResponse> {
  try {
    const { tripId } = await context.params;
    const body = await readJsonBody(req);
    await ensureTripOpenForExpenses(
      tripId,
      'Trip is closed; reopen it to add expenses'
    );

    const actorMemberId = await resolveAuthorizedTripActor(req, tripId, body);
    const payload = { ...body, actorMemberId };
    const updated = await createExpense(
      tripId,
      payload as unknown as Parameters<typeof createExpense>[1]
    );
    return NextResponse.json(updated, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
