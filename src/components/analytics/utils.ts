import type { TripHydratedPayload } from '@/types/trip';

/**
 * Extracts a TripHydratedPayload from direct or enveloped API JSON responses.
 */
export function extractTripPayload(json: unknown): TripHydratedPayload | null {
  if (!json || typeof json !== 'object') return null;
  const record = json as Record<string, unknown>;

  if (record.trip && record.analytics) {
    return json as TripHydratedPayload;
  }
  if (record.payload && typeof record.payload === 'object') {
    const inner = record.payload as Record<string, unknown>;
    if (inner.trip && inner.analytics) return inner as unknown as TripHydratedPayload;
  }
  if (record.data && typeof record.data === 'object') {
    const inner = record.data as Record<string, unknown>;
    if (inner.trip && inner.analytics) return inner as unknown as TripHydratedPayload;
  }
  return null;
}

/**
 * Extracts a human-readable error message from a failed API response body.
 */
export async function readApiError(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as Record<string, unknown>;
    if (typeof data?.error === 'string' && data.error.trim()) return data.error;
    if (typeof data?.message === 'string' && data.message.trim()) return data.message;
  } catch {
    // Ignore non-JSON error body
  }
  return fallback;
}
