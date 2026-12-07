'use client';

import React from 'react';
import {
  Bike,
  Bus,
  Car,
  Footprints,
  Plane,
  Ship,
  TrainFront,
  TramFront,
  type LucideIcon,
} from 'lucide-react';
import { getTripDayInfo, formatDisplayDate } from '@/lib/export';
import {
  type RouteStop,
  type StopSuggestionPayload,
  type TravelMode,
  type TripHydratedPayload,
} from '@/types/trip';

export const TRAVEL_MODE_ICONS: Record<TravelMode, LucideIcon> = {
  car: Car,
  bus: Bus,
  train: TrainFront,
  flight: Plane,
  bike: Bike,
  walk: Footprints,
  ferry: Ship,
  metro: TramFront,
};

export function TravelModeIcon({
  mode,
  className = 'h-4 w-4',
}: {
  mode: TravelMode;
  className?: string;
}) {
  const Icon = TRAVEL_MODE_ICONS[mode] ?? Car;
  return <Icon className={className} aria-hidden="true" />;
}

export const POPULAR_CITY_SUGGESTIONS = [
  'Delhi',
  'Jaipur',
  'Ajmer',
  'Pushkar',
  'Udaipur',
  'Jodhpur',
  'Jaisalmer',
  'Agra',
  'Goa',
  'Gokarna',
  'Mumbai',
  'Pune',
  'Bengaluru',
  'Mysuru',
  'Coorg',
  'Kochi',
  'Munnar',
  'Alleppey',
  'Manali',
  'Shimla',
  'Rishikesh',
  'Varanasi',
  'Leh',
  'Darjeeling',
  'Hampi',
  'Pondicherry',
];

export function hasValidCoords(
  stop: RouteStop
): stop is RouteStop & { lat: number; lng: number } {
  return (
    typeof stop.lat === 'number' &&
    typeof stop.lng === 'number' &&
    Number.isFinite(stop.lat) &&
    Number.isFinite(stop.lng) &&
    stop.lat >= -90 &&
    stop.lat <= 90 &&
    stop.lng >= -180 &&
    stop.lng <= 180
  );
}

export function formatDurationMinutes(minutes: number | null | undefined): string {
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    return '';
  }
  const rounded = Math.round(minutes);
  if (rounded < 60) {
    return `${rounded}m`;
  }
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

export function formatStayHours(hours: number | null | undefined): string {
  if (typeof hours !== 'number' || !Number.isFinite(hours) || hours < 0) {
    return '';
  }
  if (hours === 0) {
    return 'Quick stop';
  }
  if (hours < 1) {
    return `${Math.round(hours * 60)}m stay`;
  }
  const clean = Number.isInteger(hours) ? hours : Number(hours.toFixed(1));
  if (clean >= 24 && clean % 24 === 0) {
    return `${clean / 24}d (${clean}h) stay`;
  }
  return `${clean}h stay`;
}

export function formatStopDateTime(
  value: string | null | undefined,
  tripStartDate: string
): {
  dayLabel: string;
  dateLabel: string;
  timeLabel: string;
  combined: string;
} | null {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  const dateMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
  if (!dateMatch) {
    return {
      dayLabel: '',
      dateLabel: trimmed,
      timeLabel: '',
      combined: trimmed,
    };
  }

  const datePart = dateMatch[1];
  const dayInfo = getTripDayInfo(datePart, tripStartDate);
  const dateLabel = formatDisplayDate(datePart);

  let timeLabel = '';
  const timeMatch = trimmed.match(/T(\d{2}):(\d{2})/);
  if (timeMatch) {
    const hour24 = Number(timeMatch[1]);
    const minute = timeMatch[2];
    if (Number.isFinite(hour24)) {
      const period = hour24 >= 12 ? 'PM' : 'AM';
      const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
      timeLabel = `${hour12}:${minute} ${period}`;
    }
  }

  const parts = [dayInfo.label, dateLabel, timeLabel].filter(Boolean);
  return {
    dayLabel: dayInfo.label,
    dateLabel,
    timeLabel,
    combined: parts.join(' · '),
  };
}

export function toDateTimeLocalInput(value: string | null | undefined): string {
  if (!value || typeof value !== 'string') return '';
  const trimmed = value.trim();
  const match = trimmed.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/);
  if (match) return match[1];
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return `${trimmed}T09:00`;
  }
  return '';
}

export function fromDateTimeLocalInput(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function getStopBadgeMeta(
  index: number,
  totalStops: number
): {
  label: string;
  pillClass: string;
  dotColor: string;
} {
  if (index === 0) {
    return {
      label: 'Origin',
      pillClass: 'bg-[#1E1B4B] text-white',
      dotColor: '#1E1B4B',
    };
  }
  if (totalStops > 1 && index === totalStops - 1) {
    return {
      label: 'Destination',
      pillClass: 'bg-[#0D9488] text-white',
      dotColor: '#0D9488',
    };
  }
  return {
    label: `Stop #${index + 1}`,
    pillClass: 'bg-[#F97316] text-white',
    dotColor: '#F97316',
  };
}

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function extractApiError(status: number, body: unknown): string {
  if (body && typeof body === 'object') {
    const record = body as Record<string, unknown>;
    if (typeof record.error === 'string' && record.error.trim()) {
      return record.error;
    }
    if (typeof record.message === 'string' && record.message.trim()) {
      return record.message;
    }
  }
  return `Request failed with status ${status}`;
}

export function extractHydratedPayload(body: unknown): TripHydratedPayload {
  if (body && typeof body === 'object') {
    const record = body as Record<string, unknown>;
    if ('trip' in record && 'analytics' in record && record.trip) {
      return record as unknown as TripHydratedPayload;
    }
    if ('data' in record && record.data && typeof record.data === 'object') {
      const nested = record.data as Record<string, unknown>;
      if ('trip' in nested && 'analytics' in nested && nested.trip) {
        return nested as unknown as TripHydratedPayload;
      }
    }
  }
  throw new Error('Unexpected response payload from server');
}

export function extractStopSuggestionPayload(body: unknown): StopSuggestionPayload {
  if (body && typeof body === 'object') {
    const record = body as Record<string, unknown>;
    if ('stopName' in record && 'placesToVisit' in record) {
      return record as unknown as StopSuggestionPayload;
    }
    if ('data' in record && record.data && typeof record.data === 'object') {
      const nested = record.data as Record<string, unknown>;
      if ('stopName' in nested && 'placesToVisit' in nested) {
        return nested as unknown as StopSuggestionPayload;
      }
    }
    if ('suggestion' in record && record.suggestion && typeof record.suggestion === 'object') {
      const nested = record.suggestion as Record<string, unknown>;
      if ('stopName' in nested && 'placesToVisit' in nested) {
        return nested as unknown as StopSuggestionPayload;
      }
    }
  }
  throw new Error('Unexpected travel guide payload from server');
}
