import { NextRequest, NextResponse } from 'next/server';
import { createTrip, listTripSummaries } from '@/lib/repository';
import { buildDemoTripsData } from '@/lib/seed';
import { handleApiError, readJsonBody } from '../_utils';

export const dynamic = 'force-dynamic';

/**
 * GET /api/trips
 * Lists summary cards for all available trips (auto-seeding demos if needed).
 */
export async function GET(): Promise<NextResponse> {
  try {
    const trips = await listTripSummaries();
    return NextResponse.json({ trips }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}

/**
 * POST /api/trips
 * Creates a brand-new trip or clones an editable copy from a demo slug.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body = await readJsonBody(req);
    let inputPayload: Record<string, unknown> = body;

    if (typeof body.cloneDemoSlug === 'string' && body.cloneDemoSlug.trim().length > 0) {
      const slug = body.cloneDemoSlug.trim();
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
        creatorName: body.creatorName ?? adminMember?.name ?? 'Host',
        initialTravelMode: body.initialTravelMode ?? 'car',
        ...body,
        cloneDemoSlug: slug,
      };
    }

    const hydrated = await createTrip(
      inputPayload as unknown as Parameters<typeof createTrip>[0]
    );
    return NextResponse.json(hydrated, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
