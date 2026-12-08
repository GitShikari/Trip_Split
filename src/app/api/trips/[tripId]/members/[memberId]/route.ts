import { NextRequest, NextResponse } from 'next/server';
import { updateMember } from '@/lib/repository';
import {
  handleApiError,
  readJsonBody,
  resolveAuthorizedTripActor,
} from '../../../../_utils';

export const dynamic = 'force-dynamic';

type MemberRouteContext = {
  params: Promise<{ tripId: string; memberId: string }>;
};

/**
 * PATCH /api/trips/[tripId]/members/[memberId]
 * Admin-only mutation for member role, effective join/leave dates, or active status.
 */
export async function PATCH(
  req: NextRequest,
  context: MemberRouteContext
): Promise<NextResponse> {
  try {
    const { tripId, memberId } = await context.params;
    const body = await readJsonBody(req);
    const actorMemberId = await resolveAuthorizedTripActor(req, tripId, body);
    const payload = { ...body, actorMemberId };

    const updated = await updateMember(
      tripId,
      memberId,
      payload as unknown as Parameters<typeof updateMember>[2]
    );
    return NextResponse.json(updated, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
