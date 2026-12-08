import { NextRequest, NextResponse } from 'next/server';
import { deleteExpense, updateExpense } from '@/lib/repository';
import {
  ensureTripOpenForExpenses,
  handleApiError,
  readJsonBody,
  readOptionalJsonBody,
  resolveAuthorizedTripActor,
} from '../../../../_utils';

export const dynamic = 'force-dynamic';

type ExpenseRouteContext = {
  params: Promise<{ tripId: string; expenseId: string }>;
};

/**
 * PATCH /api/trips/[tripId]/expenses/[expenseId]
 * Edits an existing expense when the trip is open and actor is creator or admin.
 */
export async function PATCH(
  req: NextRequest,
  context: ExpenseRouteContext
): Promise<NextResponse> {
  try {
    const { tripId, expenseId } = await context.params;
    const body = await readJsonBody(req);
    await ensureTripOpenForExpenses(
      tripId,
      'Trip is closed; reopen it to edit expenses'
    );

    const actorMemberId = await resolveAuthorizedTripActor(req, tripId, body);
    const payload = { ...body, actorMemberId };
    const updated = await updateExpense(
      tripId,
      expenseId,
      payload as unknown as Parameters<typeof updateExpense>[2]
    );
    return NextResponse.json(updated, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}

/**
 * DELETE /api/trips/[tripId]/expenses/[expenseId]
 * Deletes an expense when the trip is open and actor is creator or admin.
 */
export async function DELETE(
  req: NextRequest,
  context: ExpenseRouteContext
): Promise<NextResponse> {
  try {
    const { tripId, expenseId } = await context.params;
    const body = await readOptionalJsonBody(req);
    await ensureTripOpenForExpenses(
      tripId,
      'Trip is closed; reopen it to delete expenses'
    );

    const actorMemberId = await resolveAuthorizedTripActor(req, tripId, body);
    const updated = await deleteExpense(tripId, expenseId, actorMemberId);
    return NextResponse.json(updated, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
