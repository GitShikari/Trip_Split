import { TripMember } from '../types/trip';

const MEMBER_ID_PREFIX = 'tripsplit_member_';
const RECENT_TRIPS_KEY = 'tripsplit_recent_trips';
const DEMO_TOUR_SEEN_KEY = 'tripsplit_demo_tour_v1_seen';

/**
 * Browser-safe localStorage helper to get stored member ID for a trip.
 */
export function getStoredMemberId(tripId: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(`${MEMBER_ID_PREFIX}${tripId}`);
  } catch {
    return null;
  }
}

/**
 * Browser-safe localStorage helper to set stored member ID for a trip.
 */
export function setStoredMemberId(tripId: string, memberId: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${MEMBER_ID_PREFIX}${tripId}`, memberId);
  } catch {
    // Ignore storage errors (e.g. quota exceeded or private mode)
  }
}

/**
 * Browser-safe localStorage helper to clear stored member ID for a trip.
 */
export function clearStoredMemberId(tripId: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(`${MEMBER_ID_PREFIX}${tripId}`);
  } catch {
    // Ignore
  }
}

/**
 * Browser-safe localStorage helper to get recent trip IDs.
 */
export function getRecentTripIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_TRIPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Browser-safe localStorage helper to remember a recent trip ID (deduplicated, max 10).
 */
export function rememberRecentTrip(tripId: string): void {
  if (typeof window === 'undefined' || !tripId) return;
  try {
    const current = getRecentTripIds();
    const updated = [tripId, ...current.filter((id) => id !== tripId)].slice(0, 10);
    localStorage.setItem(RECENT_TRIPS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
}

/**
 * Resolves the active member given a list of trip members and a preferred ID.
 * Returns:
 * 1. The member matching preferredId if valid and active/exists.
 * 2. Otherwise, the first active admin member.
 * 3. Otherwise, the first active member.
 * 4. Otherwise, the very first member in the list, or null if empty.
 */
export function resolveActiveMember(members: TripMember[], preferredId: string | null): TripMember | null {
  if (!members || members.length === 0) return null;

  if (preferredId) {
    const found = members.find((m) => m.memberId === preferredId);
    if (found) return found;
  }

  // First active admin
  const activeAdmin = members.find((m) => m.isActive && m.role === 'admin');
  if (activeAdmin) return activeAdmin;

  // First active member
  const activeMember = members.find((m) => m.isActive);
  if (activeMember) return activeMember;

  // Fallback to absolute first member
  return members[0];
}

/**
 * Returns true if the visitor has already completed or skipped the Demo Room tour on this device.
 */
export function hasSeenDemoTour(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(DEMO_TOUR_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Marks the Demo Room tour as completed/skipped for this device.
 */
export function markDemoTourSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(DEMO_TOUR_SEEN_KEY, '1');
  } catch {
    // Ignore storage errors (e.g. private browsing / quota)
  }
}
