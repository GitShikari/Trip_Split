'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Loader2, MapPinPlus, X } from 'lucide-react';
import {
  TRAVEL_MODES,
  TRAVEL_MODE_META,
  type TravelMode,
  type TripHydratedPayload,
  type TripMember,
  type TripRecord,
} from '@/types/trip';
import { formatDisplayDate } from '@/lib/export';
import {
  POPULAR_CITY_SUGGESTIONS,
  TravelModeIcon,
  extractApiError,
  extractHydratedPayload,
  fromDateTimeLocalInput,
} from './route-utils';

export interface InsertStopModalProps {
  isOpen: boolean;
  trip: TripRecord;
  activeMember: TripMember;
  afterStopId: string | null;
  onClose: () => void;
  onSuccess: (payload: TripHydratedPayload, addedStopName: string) => void;
}

export function InsertStopModal({
  isOpen,
  trip,
  activeMember,
  afterStopId,
  onClose,
  onSuccess,
}: InsertStopModalProps) {
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedAfterStopId, setSelectedAfterStopId] = useState<string | null>(afterStopId);
  const [name, setName] = useState('');
  const [travelMode, setTravelMode] = useState<TravelMode>('car');
  const [plannedArrival, setPlannedArrival] = useState('');
  const [plannedDeparture, setPlannedDeparture] = useState('');
  const [stayDurationHours, setStayDurationHours] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset form state whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    setSelectedAfterStopId(afterStopId);
    setName('');
    setTravelMode('car');
    setPlannedArrival('');
    setPlannedDeparture('');
    setStayDurationHours('');
    setNotes('');
    setError(null);
    setIsSubmitting(false);

    const timer = window.setTimeout(() => {
      nameInputRef.current?.focus();
    }, 40);
    return () => window.clearTimeout(timer);
  }, [isOpen, afterStopId]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  const insertionContext = useMemo(() => {
    const stops = trip.stops ?? [];
    if (stops.length === 0) {
      return { prevName: null, nextName: null, isMiddle: false };
    }

    if (selectedAfterStopId) {
      const idx = stops.findIndex((s) => s.stopId === selectedAfterStopId);
      if (idx !== -1) {
        const nextStop = idx < stops.length - 1 ? stops[idx + 1] : null;
        return {
          prevName: stops[idx].name,
          nextName: nextStop ? nextStop.name : null,
          isMiddle: Boolean(nextStop),
        };
      }
    }

    return {
      prevName: stops[stops.length - 1].name,
      nextName: null,
      isMiddle: false,
    };
  }, [trip.stops, selectedAfterStopId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setError('Stop name must be between 2 and 80 characters.');
      return;
    }

    let parsedStay: number | null = null;
    if (stayDurationHours.trim() !== '') {
      const numeric = Number(stayDurationHours);
      if (!Number.isFinite(numeric) || numeric < 0 || numeric > 720) {
        setError('Stay duration must be between 0 and 720 hours.');
        return;
      }
      parsedStay = numeric;
    }

    const arrivalVal = fromDateTimeLocalInput(plannedArrival);
    const departureVal = fromDateTimeLocalInput(plannedDeparture);
    if (arrivalVal && departureVal && departureVal < arrivalVal) {
      setError('Planned departure cannot be earlier than planned arrival.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/trips/${encodeURIComponent(trip.tripId)}/stops`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          actorMemberId: activeMember.memberId,
          name: trimmedName,
          afterStopId: selectedAfterStopId,
          travelModeFromPrev: travelMode,
          plannedArrival: arrivalVal,
          plannedDeparture: departureVal,
          stayDurationHours: parsedStay,
          notes: notes.trim().slice(0, 500),
        }),
      });

      const rawBody: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        setError(extractApiError(response.status, rawBody));
        return;
      }

      const payload = extractHydratedPayload(rawBody);
      onSuccess(payload, trimmedName);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to add stop right now. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="insert-stop-modal-title"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-[#EA580C]">
              <MapPinPlus className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="insert-stop-modal-title"
                className="text-base font-extrabold text-slate-900"
              >
                {insertionContext.isMiddle ? 'Insert Stop Along Route' : 'Add Route Stop'}
              </h2>
              <p className="text-xs text-slate-500">
                {formatDisplayDate(trip.startDate)} – {formatDisplayDate(trip.endDate)} · Acting as{' '}
                <strong className="text-slate-700">{activeMember.name}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Live Route Position Preview Banner */}
        <div className="border-b border-amber-100 bg-[#FFFBF5] px-5 py-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-700">
            {insertionContext.prevName && (
              <>
                <span className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-slate-800">
                  {insertionContext.prevName}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              </>
            )}
            <span className="rounded-lg border border-orange-300 bg-orange-100/80 px-2.5 py-0.5 font-bold text-[#EA580C]">
              {name.trim() || 'New Stop'}
            </span>
            {insertionContext.nextName && (
              <>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                <span className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-slate-800">
                  {insertionContext.nextName}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
            >
              {error}
            </div>
          )}

          {/* Stop Name + Position */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="insert-stop-name"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                Stop / City Name <span className="text-rose-500">*</span>
              </label>
              <input
                ref={nameInputRef}
                id="insert-stop-name"
                type="text"
                list="insert-stop-city-list"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ajmer"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-[#1E1B4B] focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
              <datalist id="insert-stop-city-list">
                {POPULAR_CITY_SUGGESTIONS.map((city) => (
                  <option key={city} value={city} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="insert-stop-position"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                Route Position
              </label>
              <select
                id="insert-stop-position"
                value={selectedAfterStopId ?? '__END__'}
                onChange={(e) =>
                  setSelectedAfterStopId(e.target.value === '__END__' ? null : e.target.value)
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-[#1E1B4B] focus:outline-none focus:ring-2 focus:ring-indigo-100"
              >
                {trip.stops.slice(0, -1).map((s, idx) => (
                  <option key={s.stopId} value={s.stopId}>
                    After #{idx + 1} {s.name} (before {trip.stops[idx + 1].name})
                  </option>
                ))}
                <option value="__END__">
                  At end of route (after {trip.stops[trip.stops.length - 1]?.name ?? 'last stop'})
                </option>
              </select>
            </div>
          </div>

          {/* 8 Travel Modes Grid */}
          <div>
            <span className="mb-1.5 block text-xs font-bold text-slate-700">
              Travel Mode from {insertionContext.prevName ?? 'Previous Stop'}
            </span>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {TRAVEL_MODES.map((mode) => {
                const meta = TRAVEL_MODE_META[mode];
                const isSelected = mode === travelMode;
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setTravelMode(mode)}
                    style={
                      isSelected
                        ? {
                            backgroundColor: `${meta.color}18`,
                            borderColor: meta.color,
                            color: meta.color,
                          }
                        : undefined
                    }
                    className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                      isSelected
                        ? 'font-bold shadow-sm'
                        : 'border-slate-200 bg-slate-50/70 text-slate-600 hover:border-slate-300 hover:bg-white hover:text-slate-900'
                    }`}
                  >
                    <TravelModeIcon mode={mode} className="h-4 w-4 shrink-0" />
                    <span className="truncate">{meta.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Planned Timings & Stay Duration */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="insert-stop-arrival"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                Planned Arrival
              </label>
              <input
                id="insert-stop-arrival"
                type="datetime-local"
                value={plannedArrival}
                onChange={(e) => setPlannedArrival(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-[#1E1B4B] focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label
                htmlFor="insert-stop-departure"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                Planned Departure
              </label>
              <input
                id="insert-stop-departure"
                type="datetime-local"
                value={plannedDeparture}
                onChange={(e) => setPlannedDeparture(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-[#1E1B4B] focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="insert-stop-stay"
              className="mb-1 block text-xs font-bold text-slate-700"
            >
              Stay Duration (hours)
            </label>
            <input
              id="insert-stop-stay"
              type="number"
              min={0}
              max={720}
              step="0.5"
              value={stayDurationHours}
              onChange={(e) => setStayDurationHours(e.target.value)}
              placeholder="e.g. 6"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-[#1E1B4B] focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          {/* Notes */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="insert-stop-notes"
                className="block text-xs font-bold text-slate-700"
              >
                Notes &amp; Plan
              </label>
              <span className="text-[11px] tabular-nums text-slate-400">{notes.length}/500</span>
            </div>
            <textarea
              id="insert-stop-notes"
              rows={2}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Quick stopover notes, places to check out, or meetup details..."
              className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#1E1B4B] focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E1B4B] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-900 disabled:opacity-60"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <MapPinPlus className="h-4 w-4 text-[#F97316]" aria-hidden="true" />
              )}
              <span>{isSubmitting ? 'Adding Stop...' : 'Add Stop to Route'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default InsertStopModal;
