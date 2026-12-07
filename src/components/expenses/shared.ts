import type { TripHydratedPayload } from '@/types/trip';

export interface TripDayShortcut {
  date: string;
  dayNumber: number;
  label: string;
  shortDate: string;
}

/**
 * Generates inclusive trip day shortcuts (`Day 1`, `Day 2`, ...) between
 * `startDate` and `endDate` using UTC midnight arithmetic to avoid timezone shifts.
 */
export function generateTripDays(startDate: string, endDate: string, maxDays = 31): TripDayShortcut[] {
  const cleanStart = startDate.slice(0, 10);
  const cleanEnd = endDate.slice(0, 10);

  const [y1, m1, d1] = cleanStart.split('-').map(Number);
  const [y2, m2, d2] = cleanEnd.split('-').map(Number);

  const startUtc = Date.UTC(y1, m1 - 1, d1);
  const endUtc = Date.UTC(y2, m2 - 1, d2);

  if (Number.isNaN(startUtc) || Number.isNaN(endUtc) || endUtc < startUtc) {
    return [];
  }

  const totalDays = Math.min(
    Math.floor((endUtc - startUtc) / 86_400_000) + 1,
    maxDays
  );

  const days: TripDayShortcut[] = [];
  for (let i = 0; i < totalDays; i++) {
    const utc = startUtc + i * 86_400_000;
    const dt = new Date(utc);
    const iso = dt.toISOString().slice(0, 10);
    const shortDate = dt.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });
    days.push({
      date: iso,
      dayNumber: i + 1,
      label: `Day ${i + 1}`,
      shortDate,
    });
  }

  return days;
}

/**
 * Extracts crisp 1-2 character uppercase initials for member avatar circles.
 */
export function getMemberInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Formats an ISO timestamp into a clean human-readable date & time string.
 */
export function formatIsoTimestamp(iso: string): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Parses a hydrated trip response from TripSplit API endpoints and throws a
 * descriptive Error when the server responds with a non-2xx status.
 */
export async function readHydratedResponse(
  response: Response,
  fallbackError: string
): Promise<TripHydratedPayload> {
  const body = (await response.json().catch(() => null)) as
    | (Partial<TripHydratedPayload> & {
        error?: string;
        message?: string;
        data?: TripHydratedPayload;
      })
    | null;

  if (!response.ok) {
    const msg = body?.error || body?.message || fallbackError;
    throw new Error(msg);
  }

  if (body && 'trip' in body && body.trip && 'analytics' in body && body.analytics) {
    return body as TripHydratedPayload;
  }

  if (body?.data && body.data.trip && body.data.analytics) {
    return body.data;
  }

  throw new Error('Unexpected server response format.');
}

/**
 * Copies text using the Clipboard API with a DOM textarea fallback for
 * restricted environments.
 */
export async function copyTextSafely(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
