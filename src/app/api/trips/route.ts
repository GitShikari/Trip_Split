import { NextRequest, NextResponse } from 'next/server';
import { createTrip, listTripSummaries } from '@/lib/repository';
import { buildDemoTripsData } from '@/lib/seed';
import {
  getOptionalAuthUser,
  handleApiError,
  readJsonBody,
  requireAuthUser,
} from '../_utils';

export const dynamic = 'force-dynamic';

/**
 * GET /api/trips
 * Lists summary cards for demo trips plus any trips the authenticated user belongs to.
 */
export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const user = await getOptionalAuthUser(req);
    const trips = await listTripSummaries(user?.userId ?? null);
    return NextResponse.json({ trips }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}

/**
 * POST /api/trips
 * Creates a brand-new trip (requires authentication) or clones an editable copy from a demo slug.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body = await readJsonBody(req);
    let inputPayload: Record<string, unknown> = body;
    const isClone =
      typeof body.cloneDemoSlug === 'string' && body.cloneDemoSlug.trim().length > 0;

    const user = isClone ? await getOptionalAuthUser(req) : await requireAuthUser(req);

    if (isClone) {
      const slug = String(body.cloneDemoSlug).trim();
      const demoTrip = buildDemoTripsData().trips.find((t) => t.demoSlug === slug);
      const adminMember =
        demoTrip?.members.find((m) => m.role === 'admin') ?? demoTrip?.members[0];

      inputPayload = {
        name:
          body.name ??
          (demoTrip ? `${demoTrip.name} (Copy)` : `Trip Copy (${slug})`),
        origin: body.origin ?? demoTrip?.origin ?? 'Origin',
        destination: body.destination ?? demoTrip?.destination ?? 'Destination',
        startDate: body.startDate ?? demoTrip?.startDate ?? '2026-12-01',
        endDate: body.endDate ?? demoTrip?.endDate ?? '2026-12-05',
        baseCurrency: body.baseCurrency ?? demoTrip?.baseCurrency ?? 'INR',
        creatorName: body.creatorName ?? user?.fullName ?? adminMember?.name ?? 'Host',
        initialTravelMode: body.initialTravelMode ?? 'car',
        ...body,
        cloneDemoSlug: slug,
      };
    }

    const hydrated = await createTrip(
      inputPayload as unknown as Parameters<typeof createTrip>[0],
      user
    );
    return NextResponse.json(hydrated, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
