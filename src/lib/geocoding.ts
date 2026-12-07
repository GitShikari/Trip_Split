import { TRAVEL_MODE_META, type TravelMode } from '../types/trip';
import { lookupOfflineCoords } from './destinations';

const EARTH_RADIUS_KM = 6371;
const NOMINATIM_TIMEOUT_MS = 2500;
const OSRM_TIMEOUT_MS = 2000;
const NOMINATIM_USER_AGENT = 'TripSplit-GDG-App/1.0';

const OSRM_MODES = new Set<TravelMode>(['car', 'bus', 'bike', 'walk']);

const OSRM_PROFILE_BY_MODE: Partial<Record<TravelMode, 'driving' | 'cycling' | 'walking'>> = {
  car: 'driving',
  bus: 'driving',
  bike: 'cycling',
  walk: 'walking',
};

export interface PlaceCoordInput {
  name: string;
  lat?: number | null;
  lng?: number | null;
}

export interface GeocodeResult {
  lat: number;
  lng: number;
  source: 'curated' | 'nominatim';
}

export interface LegMetricsEstimate {
  distanceKm: number;
  durationMinutes: number;
  source: 'osrm' | 'haversine';
}

function extractValidCoords(lat: unknown, lng: unknown): { lat: number; lng: number } | null {
  if (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  ) {
    return { lat, lng };
  }
  return null;
}

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

function getDetourFactor(mode: TravelMode): number {
  return mode === 'flight' || mode === 'ferry' ? 1.0 : 1.22;
}

function getBufferMinutes(mode: TravelMode, distanceKm: number): number {
  if (distanceKm <= 0) return 0;
  switch (mode) {
    case 'flight':
      return 90;
    case 'train':
    case 'ferry':
      return 20;
    case 'bus':
      return distanceKm > 30 ? 15 : 5;
    case 'metro':
      return 10;
    default:
      return 0;
  }
}

/**
 * Computes great-circle distance in kilometers between two WGS84 coordinates.
 */
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  if (lat1 === lat2 && lng1 === lng2) return 0;

  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const clampedA = Math.min(1, Math.max(0, a));
  const c = 2 * Math.atan2(Math.sqrt(clampedA), Math.sqrt(1 - clampedA));
  return EARTH_RADIUS_KM * c;
}

/**
 * Geocodes a place name using our instant 0ms curated offline dictionary first,
 * falling back to OpenStreetMap Nominatim with a 2.5s timeout. Never throws.
 */
export async function geocodePlace(placeName: string): Promise<GeocodeResult | null> {
  if (!placeName || typeof placeName !== 'string') return null;
  const trimmed = placeName.trim();
  if (!trimmed) return null;

  const offline = lookupOfflineCoords(trimmed);
  const validOffline = offline ? extractValidCoords(offline.lat, offline.lng) : null;
  if (validOffline) {
    return {
      lat: validOffline.lat,
      lng: validOffline.lng,
      source: 'curated',
    };
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(trimmed)}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': NOMINATIM_USER_AGENT,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(NOMINATIM_TIMEOUT_MS),
    });

    if (!response.ok) return null;

    const data: unknown = await response.json();
    if (!Array.isArray(data) || data.length === 0) return null;

    const first = data[0] as { lat?: unknown; lon?: unknown };
    const valid = extractValidCoords(Number(first?.lat), Number(first?.lon));
    if (!valid) return null;

    return {
      lat: valid.lat,
      lng: valid.lng,
      source: 'nominatim',
    };
  } catch {
    return null;
  }
}

async function resolvePlaceCoords(place: PlaceCoordInput): Promise<{ lat: number; lng: number } | null> {
  const direct = extractValidCoords(place.lat, place.lng);
  if (direct) return direct;

  const offline = lookupOfflineCoords(place.name);
  const validOffline = offline ? extractValidCoords(offline.lat, offline.lng) : null;
  if (validOffline) return validOffline;

  const geocoded = await geocodePlace(place.name);
  const validGeocoded = geocoded ? extractValidCoords(geocoded.lat, geocoded.lng) : null;
  if (validGeocoded) return validGeocoded;

  return null;
}

async function queryOsrmRoute(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
  mode: TravelMode
): Promise<{ distanceKm: number; durationSec: number } | null> {
  const profile = OSRM_PROFILE_BY_MODE[mode];
  if (!profile) return null;

  try {
    const url = `https://router.project-osrm.org/route/v1/${profile}/${from.lng},${from.lat};${to.lng},${to.lat}?overview=false`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(OSRM_TIMEOUT_MS),
    });

    if (!response.ok) return null;

    const data = (await response.json()) as {
      code?: string;
      routes?: Array<{ distance?: unknown; duration?: unknown }>;
    };

    if (!data || !Array.isArray(data.routes) || data.routes.length === 0) {
      return null;
    }

    const primary = data.routes[0];
    const distanceMeters = Number(primary?.distance);
    const durationSec = Number(primary?.duration);

    if (!Number.isFinite(distanceMeters) || distanceMeters <= 0) {
      return null;
    }

    return {
      distanceKm: roundToOneDecimal(distanceMeters / 1000),
      durationSec: Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 0,
    };
  } catch {
    return null;
  }
}

/**
 * Estimates travel leg distance (km) and duration (minutes) between two stops.
 * Resolves missing coordinates via offline curated data / Nominatim, attempts OSRM
 * for ground road modes (`car`, `bus`, `bike`, `walk`), and cleanly falls back to
 * Haversine + detour factor + mode average speeds and realistic buffers.
 */
export async function estimateLegMetrics(
  from: PlaceCoordInput,
  to: PlaceCoordInput,
  mode: TravelMode
): Promise<LegMetricsEstimate | null> {
  const [fromCoords, toCoords] = await Promise.all([resolvePlaceCoords(from), resolvePlaceCoords(to)]);

  if (!fromCoords || !toCoords) {
    return null;
  }

  const straightKm = haversineKm(fromCoords.lat, fromCoords.lng, toCoords.lat, toCoords.lng);
  if (straightKm < 0.05) {
    return {
      distanceKm: 0,
      durationMinutes: 0,
      source: 'haversine',
    };
  }

  const meta = TRAVEL_MODE_META[mode];

  // Skip guaranteed-impossible OSRM requests (e.g. >5000km intercontinental or >150km walking)
  const shouldTryOsrm =
    OSRM_MODES.has(mode) &&
    straightKm <= 5000 &&
    !(mode === 'walk' && straightKm > 150);

  if (shouldTryOsrm) {
    const osrm = await queryOsrmRoute(fromCoords, toCoords, mode);
    if (osrm) {
      const speedBasedMin = (osrm.distanceKm / meta.avgSpeedKmh) * 60;
      const bufferMin = getBufferMinutes(mode, osrm.distanceKm);
      const rawMinutes =
        (mode === 'car' || mode === 'walk') && osrm.distanceKm < 25 && osrm.durationSec > 0
          ? Math.max(osrm.durationSec / 60, speedBasedMin)
          : speedBasedMin + bufferMin;

      return {
        distanceKm: osrm.distanceKm,
        durationMinutes: Math.max(1, Math.round(rawMinutes)),
        source: 'osrm',
      };
    }
  }

  const detourFactor = getDetourFactor(mode);
  const distanceKm = roundToOneDecimal(straightKm * detourFactor);
  const bufferMin = getBufferMinutes(mode, distanceKm);
  const durationMinutes = Math.max(1, Math.round((distanceKm / meta.avgSpeedKmh) * 60 + bufferMin));

  return {
    distanceKm,
    durationMinutes,
    source: 'haversine',
  };
}
