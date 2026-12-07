'use client';

import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Check,
  Clock,
  Compass,
  Loader2,
  MapPin,
  Pencil,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { type RouteStop } from '@/types/trip';
import {
  POPULAR_CITY_SUGGESTIONS,
  formatStayHours,
  formatStopDateTime,
  fromDateTimeLocalInput,
  getStopBadgeMeta,
  hasValidCoords,
  toDateTimeLocalInput,
} from './route-utils';

export interface StopEditPayload {
  name: string;
  plannedArrival: string | null;
  plannedDeparture: string | null;
  stayDurationHours: number | null;
  notes: string;
}

export interface StopCardProps {
  stop: RouteStop;
  index: number;
  totalStops: number;
  tripStartDate: string;
  canEdit: boolean;
  isTripClosed: boolean;
  isSelected?: boolean;
  isBusy?: boolean;
  onSelectOnMap?: (stopId: string) => void;
  onMoveUp: (index: number) => void;
  onMoveDown: (index: number) => void;
  onUpdateStop: (stopId: string, updates: StopEditPayload) => Promise<boolean>;
  onDeleteStop: (stopId: string) => Promise<void>;
  onOpenGuide: (stop: RouteStop) => void;
}

export function StopCard({
  stop,
  index,
  totalStops,
  tripStartDate,
  canEdit,
  isTripClosed,
  isSelected = false,
  isBusy = false,
  onSelectOnMap,
  onMoveUp,
  onMoveDown,
  onUpdateStop,
  onDeleteStop,
  onOpenGuide,
}: StopCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [nameInput, setNameInput] = useState(stop.name);
  const [arrivalInput, setArrivalInput] = useState(toDateTimeLocalInput(stop.plannedArrival));
  const [departureInput, setDepartureInput] = useState(toDateTimeLocalInput(stop.plannedDeparture));
  const [stayHoursInput, setStayHoursInput] = useState(
    stop.stayDurationHours !== null && stop.stayDurationHours !== undefined
      ? String(stop.stayDurationHours)
      : ''
  );
  const [notesInput, setNotesInput] = useState(stop.notes ?? '');

  const badge = getStopBadgeMeta(index, totalStops);
  const isMapped = hasValidCoords(stop);
  const arrivalInfo = formatStopDateTime(stop.plannedArrival, tripStartDate);
  const departureInfo = formatStopDateTime(stop.plannedDeparture, tripStartDate);
  const stayLabel = formatStayHours(stop.stayDurationHours);

  const canMoveUp = canEdit && index > 0 && !isBusy && !isSaving && !isDeleting;
  const canMoveDown = canEdit && index < totalStops - 1 && !isBusy && !isSaving && !isDeleting;
  const canDelete = canEdit && totalStops > 2 && !isBusy && !isSaving && !isDeleting;

  const closedOrReadOnlyTitle = isTripClosed
    ? 'Trip is closed — reopen trip to edit stops'
    : !canEdit
      ? 'Inactive members cannot modify the trip route'
      : undefined;

  const deleteTooltip =
    closedOrReadOnlyTitle ??
    (totalStops <= 2 ? 'At least 2 stops (Origin & Destination) are required' : 'Remove stop');

  const openEditForm = () => {
    setNameInput(stop.name);
    setArrivalInput(toDateTimeLocalInput(stop.plannedArrival));
    setDepartureInput(toDateTimeLocalInput(stop.plannedDeparture));
    setStayHoursInput(
      stop.stayDurationHours !== null && stop.stayDurationHours !== undefined
        ? String(stop.stayDurationHours)
        : ''
    );
    setNotesInput(stop.notes ?? '');
    setFormError(null);
    setConfirmingDelete(false);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setFormError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    const trimmedName = nameInput.trim();
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setFormError('Stop name must be between 2 and 80 characters.');
      return;
    }

    let parsedStay: number | null = null;
    if (stayHoursInput.trim() !== '') {
      const numeric = Number(stayHoursInput);
      if (!Number.isFinite(numeric) || numeric < 0 || numeric > 720) {
        setFormError('Stay duration must be between 0 and 720 hours.');
        return;
      }
      parsedStay = numeric;
    }

    const plannedArrival = fromDateTimeLocalInput(arrivalInput);
    const plannedDeparture = fromDateTimeLocalInput(departureInput);
    if (plannedArrival && plannedDeparture && plannedDeparture < plannedArrival) {
      setFormError('Planned departure cannot be earlier than planned arrival.');
      return;
    }

    setFormError(null);
    setIsSaving(true);
    try {
      const ok = await onUpdateStop(stop.stopId, {
        name: trimmedName,
        plannedArrival,
        plannedDeparture,
        stayDurationHours: parsedStay,
        notes: notesInput.trim().slice(0, 500),
      });
      if (ok) {
        setIsEditing(false);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!canDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      await onDeleteStop(stop.stopId);
    } finally {
      setIsDeleting(false);
      setConfirmingDelete(false);
    }
  };

  const datalistId = `stop-edit-cities-${stop.stopId}`;

  return (
    <div className="flex items-stretch gap-3 pl-1 sm:pl-2">
      {/* Left Timeline Node Marker */}
      <div className="flex w-7 shrink-0 flex-col items-center pt-5">
        <button
          type="button"
          onClick={() => isMapped && onSelectOnMap?.(stop.stopId)}
          disabled={!isMapped || !onSelectOnMap}
          title={isMapped ? `Focus ${stop.name} on map` : 'Stop coordinates not yet mapped'}
          style={{ backgroundColor: badge.dotColor }}
          className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-extrabold text-white shadow-sm ring-4 ring-[#FFFBF5] transition ${
            isMapped && onSelectOnMap ? 'cursor-pointer hover:scale-110' : 'cursor-default'
          } ${isSelected ? 'ring-orange-200' : ''}`}
          aria-label={`${badge.label}: ${stop.name}`}
        >
          {index + 1}
        </button>
      </div>

      {/* Main Stop Card */}
      <article
        className={`flex-1 rounded-2xl border bg-white p-4 shadow-soft transition ${
          isSelected
            ? 'border-[#F97316] ring-2 ring-orange-100'
            : 'border-slate-200/90 hover:border-slate-300'
        }`}
      >
        {/* Header Row */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${badge.pillClass}`}
              >
                {badge.label}
              </span>

              {stayLabel && (
                <span className="inline-flex items-center gap-1 rounded-full border border-indigo-100 bg-indigo-50/70 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#1E1B4B]">
                  <Clock className="h-3 w-3 text-[#4F46E5]" aria-hidden="true" />
                  <span>{stayLabel}</span>
                </span>
              )}

              {isMapped ? (
                <button
                  type="button"
                  onClick={() => onSelectOnMap?.(stop.stopId)}
                  className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-[#0D9488] transition hover:bg-teal-100"
                  title="Locate pin on map"
                >
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  <span>Pinned</span>
                </button>
              ) : (
                <span
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500"
                  title="City coordinates unavailable offline"
                >
                  <Compass className="h-3 w-3" aria-hidden="true" />
                  <span>Unmapped</span>
                </span>
              )}
            </div>

            <h3 className="mt-1.5 text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
              {stop.name}
            </h3>
          </div>

          {/* Action Toolbar: Move Up / Down, Edit, Delete */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={!canMoveUp}
              onClick={() => onMoveUp(index)}
              title={
                closedOrReadOnlyTitle ??
                (index === 0 ? 'Origin is already first' : `Move ${stop.name} earlier`)
              }
              aria-label={`Move ${stop.name} up`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50/80 text-slate-600 transition hover:border-slate-300 hover:bg-white hover:text-[#1E1B4B] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              disabled={!canMoveDown}
              onClick={() => onMoveDown(index)}
              title={
                closedOrReadOnlyTitle ??
                (index === totalStops - 1
                  ? 'Destination is already last'
                  : `Move ${stop.name} later`)
              }
              aria-label={`Move ${stop.name} down`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50/80 text-slate-600 transition hover:border-slate-300 hover:bg-white hover:text-[#1E1B4B] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              disabled={!canEdit || isBusy || isDeleting}
              onClick={() => (isEditing ? handleCancelEdit() : openEditForm())}
              title={closedOrReadOnlyTitle ?? `Edit ${stop.name}`}
              aria-label={`Edit ${stop.name}`}
              aria-expanded={isEditing}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                isEditing
                  ? 'border-[#1E1B4B] bg-[#1E1B4B] text-white'
                  : 'border-slate-200 bg-slate-50/80 text-slate-600 hover:border-slate-300 hover:bg-white hover:text-[#1E1B4B]'
              } disabled:cursor-not-allowed disabled:opacity-40`}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              disabled={!canDelete}
              onClick={() => {
                setIsEditing(false);
                setConfirmingDelete((prev) => !prev);
              }}
              title={deleteTooltip}
              aria-label={`Delete ${stop.name}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50/80 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Inline Delete Confirmation Banner */}
        {confirmingDelete && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2">
            <p className="text-xs font-semibold text-rose-900">
              Remove <strong>{stop.name}</strong> from the itinerary?
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setConfirmingDelete(false)}
                className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {isDeleting && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
                <span>Remove Stop</span>
              </button>
            </div>
          </div>
        )}

        {/* View Mode: Dates, Notes & Local Guide CTA */}
        {!isEditing ? (
          <>
            {(arrivalInfo || departureInfo) && (
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {arrivalInfo && (
                  <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700">
                    <CalendarClock
                      className="h-4 w-4 shrink-0 text-[#0D9488]"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Planned Arrival
                      </span>
                      <span className="block truncate font-semibold text-slate-800">
                        {arrivalInfo.combined}
                      </span>
                    </div>
                  </div>
                )}

                {departureInfo && (
                  <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700">
                    <CalendarClock
                      className="h-4 w-4 shrink-0 text-[#F97316]"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Planned Departure
                      </span>
                      <span className="block truncate font-semibold text-slate-800">
                        {departureInfo.combined}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {stop.notes && stop.notes.trim().length > 0 && (
              <p className="mt-2.5 rounded-xl border border-amber-100/90 bg-[#FFFBF5] px-3 py-2 text-xs leading-relaxed text-slate-700">
                {stop.notes}
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => onOpenGuide(stop)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-3 py-1.5 text-xs font-bold text-[#1E1B4B] transition hover:border-[#1E1B4B]/40 hover:bg-indigo-100/80"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#F97316]" aria-hidden="true" />
                <span>Local Guide &amp; Food</span>
              </button>

              {!arrivalInfo && !departureInfo && !stop.notes?.trim() && canEdit && (
                <button
                  type="button"
                  onClick={openEditForm}
                  className="text-xs font-medium text-slate-400 underline-offset-2 hover:text-slate-600 hover:underline"
                >
                  + Add timing or notes
                </button>
              )}
            </div>
          </>
        ) : (
          /* Inline Edit Form */
          <form onSubmit={handleSaveEdit} className="mt-3 space-y-3 border-t border-slate-100 pt-3">
            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
              >
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`stop-name-${stop.stopId}`}
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Stop Name <span className="text-rose-500">*</span>
                </label>
                <input
                  id={`stop-name-${stop.stopId}`}
                  type="text"
                  list={datalistId}
                  required
                  minLength={2}
                  maxLength={80}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-[#1E1B4B] focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  placeholder="e.g. Jaipur"
                />
                <datalist id={datalistId}>
                  {POPULAR_CITY_SUGGESTIONS.map((city) => (
                    <option key={city} value={city} />
                  ))}
                </datalist>
              </div>

              <div>
                <label
                  htmlFor={`stop-stay-${stop.stopId}`}
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Stay Duration (hours)
                </label>
                <input
                  id={`stop-stay-${stop.stopId}`}
                  type="number"
                  min={0}
                  max={720}
                  step="0.5"
                  value={stayHoursInput}
                  onChange={(e) => setStayHoursInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-[#1E1B4B] focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  placeholder="e.g. 24"
                />
              </div>

              <div>
                <label
                  htmlFor={`stop-arrival-${stop.stopId}`}
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Planned Arrival
                </label>
                <input
                  id={`stop-arrival-${stop.stopId}`}
                  type="datetime-local"
                  value={arrivalInput}
                  onChange={(e) => setArrivalInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-[#1E1B4B] focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label
                  htmlFor={`stop-departure-${stop.stopId}`}
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Planned Departure
                </label>
                <input
                  id={`stop-departure-${stop.stopId}`}
                  type="datetime-local"
                  value={departureInput}
                  onChange={(e) => setDepartureInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-[#1E1B4B] focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label
                  htmlFor={`stop-notes-${stop.stopId}`}
                  className="block text-xs font-semibold text-slate-700"
                >
                  Notes &amp; Highlights
                </label>
                <span className="text-[11px] tabular-nums text-slate-400">
                  {notesInput.length}/500
                </span>
              </div>
              <textarea
                id={`stop-notes-${stop.stopId}`}
                rows={2}
                maxLength={500}
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#1E1B4B] focus:outline-none focus:ring-2 focus:ring-indigo-100"
                placeholder="Hotel check-in time, sightseeing spots, meeting point..."
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isSaving}
                onClick={handleCancelEdit}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Cancel</span>
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E1B4B] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-900 disabled:opacity-60"
              >
                {isSaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        )}
      </article>
    </div>
  );
}

export default StopCard;
