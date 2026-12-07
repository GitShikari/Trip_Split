import { NextRequest, NextResponse } from 'next/server';
import { AppError, getTripHydrated, getTripSyncState } from '@/lib/repository';
import { getSearchParams, handleApiError } from '../../../_utils';

export const dynamic = 'force-dynamic';

type TripRouteContext = {
  params: Promise<{ tripId: string }>;
};

/**
 * GET /api/trips/[tripId]/sync
 * Lightweight revision polling endpoint for live multi-device synchronization.
 */
export async function GET(
  req: NextRequest,
  context: TripRouteContext
): Promise<NextResponse> {
  try {
    const { tripId } = await context.params;
    const state = await getTripSyncState(tripId);
    if (!state) {
      throw new AppError('Trip not found', 404);
    }

    const rawSinceRev = getSearchParams(req).get('sinceRev');
    const parsedSinceRev =
      rawSinceRev !== null && rawSinceRev.trim() !== ''
        ? Number(rawSinceRev.trim())
        : Number.NaN;

    if (Number.isFinite(parsedSinceRev) && parsedSinceRev === state.revision) {
      return NextResponse.json(
        {
          changed: false,
          revision: state.revision,
          status: state.status,
          updatedAt: state.updatedAt,
        },
        { status: 200 }
      );
    }

    const payload = await getTripHydrated(tripId);
    if (!payload) {
      throw new AppError('Trip not found', 404);
    }

    return NextResponse.json(
      {
        changed: true,
        revision: state.revision,
        status: state.status,
        updatedAt: state.updatedAt,
        payload,
      },
      { status: 200 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
