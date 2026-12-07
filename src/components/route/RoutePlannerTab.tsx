'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Compass,
  Lock,
  Map as MapIcon,
  MapPin,
  Plus,
  Route,
  Timer,
} from 'lucide-react';
import { formatDisplayDate } from '@/lib/export';
import {
  TRAVEL_MODE_META,
  type RouteStop,
  type TravelMode,
  type TripHydratedPayload,
  type TripMember,
  type TripRecord,
} from '@/types/trip';
import { InsertStopModal } from './InsertStopModal';
import { StopCard, type StopEditPayload } from './StopCard';
import { StopGuideDrawer } from './StopGuideDrawer';
import { TravelModeConnector } from './TravelModeConnector';
import {
  extractApiError,
  extractHydratedPayload,
  formatDurationMinutes,
  hasValidCoords,
} from './route-utils';

const TripRouteMap = dynamic(() => import('./TripRouteMap'), {
  ssr: false,
  loading: () => <div className="h-[360px] animate-pulse rounded-2xl bg-slate-100" />,
});

export interface RoutePlannerTabProps {
  trip: TripRecord;
  activeMember: TripMember;
  onTripUpdated: (payload: TripHydratedPayload) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

type MobileRouteView = 'all' | 'timeline' | 'map';

export function RoutePlannerTab({
  trip,
  activeMember,
  onTripUpdated,
  onToast,
}: RoutePlannerTabProps) {
  const [mobileView, setMobileView] = useState<MobileRouteView>('all');
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);
  const [insertModalState, setInsertModalState] = useState<{
    isOpen: boolean;
    afterStopId: string | null;
  }>({
    isOpen: false,
    afterStopId: null,
  });
  const [guideStopId, setGuideStopId] = useState<string | null>(null);

  const [updatingModeStopId, setUpdatingModeStopId] = useState<string | null>(null);
  const [busyStopId, setBusyStopId] = useState<string | null>(null);
  const [isReordering, setIsReordering] = useState(false);

  const stops = trip.stops ?? [];
  const isClosed = trip.status === 'closed';
  const isActiveOrAdmin = activeMember.isActive || activeMember.role === 'admin';
  const canEdit = !isClosed && isActiveOrAdmin;

  const routeMetrics = useMemo(() => {
    let totalDistanceKm = 0;
    let legsWithDistance = 0;
    let totalTransitMin = 0;
    let totalStayHours = 0;
    let mappedCount = 0;

    stops.forEach((stop, index) => {
      if (hasValidCoords(stop)) {
        mappedCount += 1;
      }
      if (typeof stop.stayDurationHours === 'number' && stop.stayDurationHours > 0) {
        totalStayHours += stop.stayDurationHours;
      }
      if (index > 0) {
        if (typeof stop.distanceFromPrevKm === 'number' && stop.distanceFromPrevKm > 0) {
          totalDistanceKm += stop.distanceFromPrevKm;
          legsWithDistance += 1;
        }
        if (typeof stop.durationFromPrevMin === 'number' && stop.durationFromPrevMin > 0) {
          totalTransitMin += stop.durationFromPrevMin;
        }
      }
    });

    return {
      totalStops: stops.length,
      totalLegs: Math.max(0, stops.length - 1),
      totalDistanceKm: Math.round(totalDistanceKm),
      legsWithDistance,
      totalTransitLabel: formatDurationMinutes(totalTransitMin) || '—',
      totalStayHours: Number(totalStayHours.toFixed(1)),
      mappedCount,
    };
  }, [stops]);

  const guideContext = useMemo(() => {
    if (!guideStopId) return { stop: null, prevStop: null };
    const idx = stops.findIndex((s) => s.stopId === guideStopId);
    if (idx === -1) return { stop: null, prevStop: null };
    return {
      stop: stops[idx],
      prevStop: idx > 0 ? stops[idx - 1] : null,
    };
  }, [stops, guideStopId]);

  const openInsertModal = (afterStopId: string | null) => {
    if (!canEdit) return;
    setInsertModalState({ isOpen: true, afterStopId });
  };

  const handleChangeTravelMode = async (stopId: string, newMode: TravelMode) => {
    if (!canEdit || updatingModeStopId) return;
    setUpdatingModeStopId(stopId);
    try {
      const response = await fetch(`/api/trips/${encodeURIComponent(trip.tripId)}/stops`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actorMemberId: activeMember.memberId,
          stopId,
          travelModeFromPrev: newMode,
        }),
      });

      const rawBody: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        onToast(extractApiError(response.status, rawBody), 'error');
        return;
      }

      const payload = extractHydratedPayload(rawBody);
      onTripUpdated(payload);
      onToast(`Leg mode updated to ${TRAVEL_MODE_META[newMode].label}`, 'success');
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Failed to update travel mode.',
        'error'
      );
    } finally {
      setUpdatingModeStopId(null);
    }
  };

  const handleUpdateStop = async (
    stopId: string,
    updates: StopEditPayload
  ): Promise<boolean> => {
    if (!canEdit) return false;
    setBusyStopId(stopId);
    try {
      const response = await fetch(`/api/trips/${encodeURIComponent(trip.tripId)}/stops`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actorMemberId: activeMember.memberId,
          stopId,
          ...updates,
        }),
      });

      const rawBody: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        onToast(extractApiError(response.status, rawBody), 'error');
        return false;
      }

      const payload = extractHydratedPayload(rawBody);
      onTripUpdated(payload);
      onToast(`Saved changes to "${updates.name}"`, 'success');
      return true;
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to update stop.', 'error');
      return false;
    } finally {
      setBusyStopId(null);
    }
  };

  const handleDeleteStop = async (stopId: string): Promise<void> => {
    if (!canEdit || stops.length <= 2) return;
    const targetStop = stops.find((s) => s.stopId === stopId);
    setBusyStopId(stopId);
    try {
      const query = new URLSearchParams({
        stopId,
        actorMemberId: activeMember.memberId,
      });
      const response = await fetch(
        `/api/trips/${encodeURIComponent(trip.tripId)}/stops?${query.toString()}`,
        {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            actorMemberId: activeMember.memberId,
            stopId,
          }),
        }
      );

      const rawBody: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        onToast(extractApiError(response.status, rawBody), 'error');
        return;
      }

      const payload = extractHydratedPayload(rawBody);
      if (selectedStopId === stopId) {
        setSelectedStopId(null);
      }
      if (guideStopId === stopId) {
        setGuideStopId(null);
      }
      onTripUpdated(payload);
      onToast(
        `Removed "${targetStop?.name ?? 'stop'}" from route`,
        'success'
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to remove stop.', 'error');
    } finally {
      setBusyStopId(null);
    }
  };

  const handleReorder = async (fromIndex: number, toIndex: number) => {
    if (
      !canEdit ||
      isReordering ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= stops.length ||
      toIndex >= stops.length ||
      fromIndex === toIndex
    ) {
      return;
    }

    const orderedStopIds = stops.map((s) => s.stopId);
    const [moved] = orderedStopIds.splice(fromIndex, 1);
    orderedStopIds.splice(toIndex, 0, moved);

    setIsReordering(true);
    try {
      const response = await fetch(
        `/api/trips/${encodeURIComponent(trip.tripId)}/stops/reorder`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            actorMemberId: activeMember.memberId,
            orderedStopIds,
          }),
        }
      );

      const rawBody: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        onToast(extractApiError(response.status, rawBody), 'error');
        return;
      }

      const payload = extractHydratedPayload(rawBody);
      onTripUpdated(payload);
      onToast('Route order updated', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to reorder stops.', 'error');
    } finally {
      setIsReordering(false);
    }
  };

  const handleFocusStopOnMap = (stopId: string) => {
    setSelectedStopId(stopId);
    if (mobileView === 'timeline') {
      setMobileView('all');
    }
  };

  const addStopTooltip = isClosed
    ? 'Trip is closed — reopen trip to add stops'
    : !isActiveOrAdmin
      ? 'Inactive members cannot modify the trip route'
      : 'Add a new destination at the end of the route';

  const showTimeline = mobileView === 'all' || mobileView === 'timeline';
  const showMap = mobileView === 'all' || mobileView === 'map';

  return (
    <div className="space-y-4">
      {/* Top Route Header + Mobile View Switcher */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-[#1E1B4B]">
              <Route className="h-3.5 w-3.5 text-[#F97316]" aria-hidden="true" />
              <span>Multi-Stop Itinerary</span>
            </span>
            <span className="text-xs font-semibold text-slate-500">
              {formatDisplayDate(trip.startDate)} – {formatDisplayDate(trip.endDate)}
            </span>
          </div>
          <h2 className="mt-1 text-lg font-extrabold tracking-tight text-slate-900">
            {trip.origin} to {trip.destination}
          </h2>
          <p className="text-xs text-slate-500">
            {routeMetrics.totalStops} stops · {routeMetrics.totalLegs}{' '}
            {routeMetrics.totalLegs === 1 ? 'leg' : 'legs'} · Tap any mode pill to switch transport
            or insert a mid-route stop.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Mobile View Toggle */}
          <div
            className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 lg:hidden"
            role="tablist"
            aria-label="Route view mode"
          >
            {(
              [
                { id: 'all', label: 'Split' },
                { id: 'timeline', label: 'Stops' },
                { id: 'map', label: 'Map' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={mobileView === tab.id}
                onClick={() => setMobileView(tab.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  mobileView === tab.id
                    ? 'bg-white text-[#1E1B4B] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={!canEdit}
            title={addStopTooltip}
            onClick={() => openInsertModal(null)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E1B4B] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-900 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            <Plus className="h-4 w-4 text-[#F97316]" aria-hidden="true" />
            <span>Add Stop</span>
          </button>
        </div>
      </div>

      {/* Closed Trip / Read-Only Notice */}
      {!canEdit && (
        <div
          className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-medium ${
            isClosed
              ? 'border-indigo-200 bg-indigo-50/70 text-[#1E1B4B]'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          {isClosed ? (
            <Lock className="h-4 w-4 shrink-0 text-[#1E1B4B]" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          )}
          <span>
            {isClosed
              ? 'This trip is closed — route editing is locked, while Local Guide & Food remains available for every stop.'
              : 'You are currently marked inactive on this trip, so route edits are restricted to active members and trip admins.'}
          </span>
        </div>
      )}

      {/* Main Responsive Layout: Desktop 2-Column Split / Mobile Stacked */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Interactive Timeline */}
        <div
          className={`space-y-1 lg:col-span-7 ${showTimeline ? 'block' : 'hidden lg:block'}`}
        >
          {stops.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <Compass className="mx-auto h-8 w-8 text-[#F97316]" aria-hidden="true" />
              <h3 className="mt-2 text-sm font-bold text-slate-900">No Stops Planned Yet</h3>
              <p className="mt-1 text-xs text-slate-500">
                Add your origin and destination stops to build the shared trip itinerary.
              </p>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => openInsertModal(null)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#1E1B4B] px-4 py-2 text-xs font-bold text-white"
                >
                  <Plus className="h-4 w-4 text-[#F97316]" aria-hidden="true" />
                  <span>Add First Stop</span>
                </button>
              )}
            </div>
          ) : (
            <>
              {stops.map((stop, index) => (
                <React.Fragment key={stop.stopId}>
                  {index > 0 && (
                    <TravelModeConnector
                      prevStop={stops[index - 1]}
                      nextStop={stop}
                      canEdit={canEdit}
                      isTripClosed={isClosed}
                      isUpdatingMode={updatingModeStopId === stop.stopId}
                      onChangeMode={handleChangeTravelMode}
                      onInsertAfter={(afterId) => openInsertModal(afterId)}
                    />
                  )}

                  <StopCard
                    stop={stop}
                    index={index}
                    totalStops={stops.length}
                    tripStartDate={trip.startDate}
                    canEdit={canEdit}
                    isTripClosed={isClosed}
                    isSelected={selectedStopId === stop.stopId}
                    isBusy={isReordering || busyStopId === stop.stopId}
                    onSelectOnMap={handleFocusStopOnMap}
                    onMoveUp={(idx) => handleReorder(idx, idx - 1)}
                    onMoveDown={(idx) => handleReorder(idx, idx + 1)}
                    onUpdateStop={handleUpdateStop}
                    onDeleteStop={handleDeleteStop}
                    onOpenGuide={(target) => setGuideStopId(target.stopId)}
                  />
                </React.Fragment>
              ))}

              {/* Append Stop CTA at Bottom of Timeline */}
              {canEdit && (
                <div className="pt-3 pl-1 sm:pl-2">
                  <button
                    type="button"
                    onClick={() => openInsertModal(null)}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-white/70 px-4 py-3 text-xs font-bold text-slate-600 transition hover:border-[#F97316] hover:bg-orange-50/50 hover:text-[#EA580C]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Add Another Destination Stop</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right Column: Sticky Interactive Map + Route Summary Metrics */}
        <div
          className={`space-y-4 lg:sticky lg:top-24 lg:col-span-5 ${
            showMap ? 'block' : 'hidden lg:block'
          }`}
        >
          {/* Route Summary Metrics Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-soft">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapIcon className="h-4 w-4 text-[#1E1B4B]" aria-hidden="true" />
                <h3 className="text-sm font-extrabold text-slate-900">Route Summary</h3>
              </div>
              <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-[#0D9488]">
                {routeMetrics.mappedCount}/{routeMetrics.totalStops} mapped
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2">
              <div className="rounded-xl bg-[#FFFBF5] px-3 py-2.5">
                <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <MapPin className="h-3 w-3 text-[#1E1B4B]" aria-hidden="true" />
                  Stops
                </span>
                <p className="mt-0.5 text-base font-extrabold tabular-nums text-slate-900">
                  {routeMetrics.totalStops}
                </p>
              </div>

              <div className="rounded-xl bg-[#FFFBF5] px-3 py-2.5">
                <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <Route className="h-3 w-3 text-[#F97316]" aria-hidden="true" />
                  Est. Distance
                </span>
                <p className="mt-0.5 text-base font-extrabold tabular-nums text-slate-900">
                  {routeMetrics.legsWithDistance > 0
                    ? `${routeMetrics.totalDistanceKm.toLocaleString()} km`
                    : '—'}
                </p>
              </div>

              <div className="rounded-xl bg-[#FFFBF5] px-3 py-2.5">
                <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <Timer className="h-3 w-3 text-[#0D9488]" aria-hidden="true" />
                  Transit Time
                </span>
                <p className="mt-0.5 text-base font-extrabold tabular-nums text-slate-900">
                  {routeMetrics.totalTransitLabel}
                </p>
              </div>

              <div className="rounded-xl bg-[#FFFBF5] px-3 py-2.5">
                <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <Clock className="h-3 w-3 text-[#4F46E5]" aria-hidden="true" />
                  Planned Stay
                </span>
                <p className="mt-0.5 text-base font-extrabold tabular-nums text-slate-900">
                  {routeMetrics.totalStayHours > 0 ? `${routeMetrics.totalStayHours}h` : '—'}
                </p>
              </div>
            </div>

            {/* Interactive Route Breadcrumb Strip */}
            {stops.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-slate-100 pt-3">
                {stops.map((s, idx) => {
                  const mapped = hasValidCoords(s);
                  const active = selectedStopId === s.stopId;
                  return (
                    <React.Fragment key={s.stopId}>
                      {idx > 0 && (
                        <ArrowRight
                          className="h-3 w-3 shrink-0 text-slate-300"
                          aria-hidden="true"
                        />
                      )}
                      <button
                        type="button"
                        disabled={!mapped}
                        onClick={() => mapped && setSelectedStopId(s.stopId)}
                        title={mapped ? `Focus ${s.name} on map` : `${s.name} (unmapped)`}
                        className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold transition ${
                          active
                            ? 'bg-[#1E1B4B] text-white'
                            : mapped
                              ? 'bg-slate-100 text-slate-700 hover:bg-orange-100 hover:text-[#EA580C]'
                              : 'bg-slate-50 text-slate-400'
                        } disabled:cursor-default`}
                      >
                        {idx + 1}. {s.name}
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            )}
          </div>

          {/* Interactive Leaflet Map (SSR Disabled) */}
          <TripRouteMap
            stops={stops}
            selectedStopId={selectedStopId}
            onSelectStop={(stop) => setSelectedStopId(stop.stopId)}
          />
        </div>
      </div>

      {/* Insert / Add Stop Modal */}
      <InsertStopModal
        isOpen={insertModalState.isOpen}
        trip={trip}
        activeMember={activeMember}
        afterStopId={insertModalState.afterStopId}
        onClose={() => setInsertModalState({ isOpen: false, afterStopId: null })}
        onSuccess={(payload, addedName) => {
          onTripUpdated(payload);
          onToast(`Added "${addedName}" to route`, 'success');
        }}
      />

      {/* Local Guide & Food Drawer */}
      <StopGuideDrawer
        isOpen={Boolean(guideContext.stop)}
        tripId={trip.tripId}
        stop={guideContext.stop}
        prevStop={guideContext.prevStop}
        onClose={() => setGuideStopId(null)}
      />
    </div>
  );
}

export default RoutePlannerTab;
