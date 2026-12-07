import { NextRequest, NextResponse } from 'next/server';
import { getStopSuggestions } from '@/lib/ai-suggestions';
import { AppError, getTripHydrated } from '@/lib/repository';
import type { RouteStop } from '@/types/trip';
import { getSearchParams, handleApiError } from '../../../_utils';

export const dynamic = 'force-dynamic';

type TripRouteContext = {
  params: Promise<{ tripId: string }>;
};

/**
 * GET /api/trips/[tripId]/suggestions
 * Returns AI/curated stop intelligence and deterministic leg estimates
 * from the preceding route stop via `?stopId=...` or `?stopName=...`.
 */
export async function GET(
  req: NextRequest,
  context: TripRouteContext
): Promise<NextResponse> {
  try {
    const { tripId } = await context.params;
    const searchParams = getSearchParams(req);
    const stopId = searchParams.get('stopId')?.trim() ?? '';
    const stopNameQuery = searchParams.get('stopName')?.trim() ?? '';

    if (!stopId && !stopNameQuery) {
      throw new AppError('stopId or stopName query parameter is required', 400);
    }

    const hydrated = await getTripHydrated(tripId);
    if (!hydrated) {
      throw new AppError('Trip not found', 404);
    }

    const stops = hydrated.trip.stops;
    let targetStop: RouteStop | null = null;
    let prevStop: RouteStop | null = null;

    if (stopId) {
      const idx = stops.findIndex((s) => s.stopId === stopId);
      if (idx === -1) {
        throw new AppError('Stop not found in this trip', 404);
      }
      targetStop = stops[idx];
      prevStop = idx > 0 ? stops[idx - 1] : null;
    } else {
      const normalizedQuery = stopNameQuery.toLowerCase();
      const idx = stops.findIndex(
        (s) => s.name.trim().toLowerCase() === normalizedQuery
      );
      if (idx >= 0) {
        targetStop = stops[idx];
        prevStop = idx > 0 ? stops[idx - 1] : null;
      }
    }

    const suggestion = targetStop
      ? await getStopSuggestions({
          stopName: targetStop.name,
          prevStopName: prevStop ? prevStop.name : null,
          travelModeFromPrev: prevStop
            ? (targetStop.travelModeFromPrev ?? 'car')
            : null,
          prevCoords: prevStop
            ? { lat: prevStop.lat, lng: prevStop.lng }
            : null,
          stopCoords: { lat: targetStop.lat, lng: targetStop.lng },
        })
      : await getStopSuggestions({
          stopName: stopNameQuery,
        });

    return NextResponse.json(suggestion, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
