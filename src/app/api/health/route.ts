import { NextResponse } from 'next/server';
import { getDbStatus } from '@/lib/db';
import { handleApiError } from '../_utils';

export const dynamic = 'force-dynamic';

/**
 * GET /api/health
 * Reports active persistence backend (`mongodb` or `local-fallback`) and readiness.
 */
export async function GET(): Promise<NextResponse> {
  try {
    const status = await getDbStatus();
    const httpStatus = status.connected ? 200 : 503;

    return NextResponse.json(
      {
        ok: status.connected,
        database: status.mode,
        connected: status.connected,
        message: status.message,
        timestamp: new Date().toISOString(),
      },
      { status: httpStatus }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
