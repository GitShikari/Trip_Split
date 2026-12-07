'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Clock,
  Compass,
  Landmark,
  Lightbulb,
  MapPin,
  RefreshCw,
  Route,
  Sparkles,
  Sun,
  Utensils,
  X,
} from 'lucide-react';
import {
  TRAVEL_MODE_META,
  type RouteStop,
  type StopSuggestionPayload,
} from '@/types/trip';
import {
  TravelModeIcon,
  extractApiError,
  extractStopSuggestionPayload,
  formatDurationMinutes,
} from './route-utils';

export interface StopGuideDrawerProps {
  isOpen: boolean;
  tripId: string;
  stop: RouteStop | null;
  prevStop: RouteStop | null;
  onClose: () => void;
}

export function StopGuideDrawer({
  isOpen,
  tripId,
  stop,
  prevStop,
  onClose,
}: StopGuideDrawerProps) {
  const [data, setData] = useState<StopSuggestionPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !stop) {
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const loadGuide = async () => {
      try {
        const url = `/api/trips/${encodeURIComponent(tripId)}/suggestions?stopId=${encodeURIComponent(
          stop.stopId
        )}`;
        const response = await fetch(url, {
          method: 'GET',
          signal: controller.signal,
        });

        const rawBody: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(extractApiError(response.status, rawBody));
        }

        const suggestion = extractStopSuggestionPayload(rawBody);
        if (!controller.signal.aborted) {
          setData(suggestion);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load local guide for this stop.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void loadGuide();

    return () => {
      controller.abort();
    };
  }, [isOpen, tripId, stop, retryTick]);

  if (!isOpen || !stop) return null;

  const isGemini = data?.source === 'gemini';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stop-guide-drawer-title"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-[#FFFBF5] shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#1E1B4B] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
                <MapPin className="h-3 w-3 text-[#F97316]" aria-hidden="true" />
                <span>Stop #{stop.order + 1}</span>
              </span>

              {!loading && data && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                    isGemini
                      ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                      : 'border-teal-200 bg-teal-50 text-[#0D9488]'
                  }`}
                >
                  {isGemini ? (
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Compass className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{isGemini ? 'AI Guide (Gemini)' : 'Curated Local Guide'}</span>
                </span>
              )}
            </div>

            <h2
              id="stop-guide-drawer-title"
              className="mt-1.5 truncate text-lg font-extrabold text-slate-900"
            >
              {data?.stopName || stop.name} — Local Guide &amp; Food
            </h2>
            {prevStop && (
              <p className="text-xs text-slate-500">
                Arriving from <strong className="text-slate-700">{prevStop.name}</strong>
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close stop guide drawer"
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Drawer Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {loading ? (
            /* Loading Skeleton */
            <div className="space-y-4" aria-busy="true" aria-label="Loading local travel guide">
              <div className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white p-4">
                <div className="h-3 w-1/3 rounded bg-slate-200" />
                <div className="mt-3 h-3 w-full rounded bg-slate-100" />
                <div className="mt-2 h-3 w-5/6 rounded bg-slate-100" />
              </div>
              <div className="h-20 animate-pulse rounded-2xl border border-slate-200 bg-white p-4">
                <div className="h-3 w-2/5 rounded bg-slate-200" />
                <div className="mt-3 h-3 w-3/4 rounded bg-slate-100" />
              </div>
              <div className="space-y-2.5">
                <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white p-4"
                  >
                    <div className="h-3.5 w-1/2 rounded bg-slate-200" />
                    <div className="mt-2.5 h-3 w-full rounded bg-slate-100" />
                  </div>
                ))}
              </div>
            </div>
          ) : error ? (
            /* Graceful Error State + Retry */
            <div className="rounded-2xl border border-rose-200 bg-white p-5 text-center shadow-soft">
              <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                Couldn&apos;t Load Destination Guide
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{error}</p>
              <button
                type="button"
                onClick={() => setRetryTick((t) => t + 1)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#1E1B4B] px-4 py-2 text-xs font-bold text-white transition hover:bg-indigo-900"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          ) : data ? (
            <>
              {/* Estimated Leg Distance & Travel Time from Previous Stop */}
              {data.estimatedLegFromPrev && (
                <div className="rounded-2xl border border-indigo-200/80 bg-white p-4 shadow-soft">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B]">
                      <Route className="h-3.5 w-3.5 text-[#F97316]" aria-hidden="true" />
                      <span>Leg from {data.estimatedLegFromPrev.fromName}</span>
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                      {data.estimatedLegFromPrev.source === 'osrm'
                        ? 'OSRM Road Route'
                        : 'Estimated'}
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold"
                      style={{
                        backgroundColor: `${TRAVEL_MODE_META[data.estimatedLegFromPrev.mode].color}14`,
                        borderColor: `${TRAVEL_MODE_META[data.estimatedLegFromPrev.mode].color}50`,
                        color: TRAVEL_MODE_META[data.estimatedLegFromPrev.mode].color,
                      }}
                    >
                      <TravelModeIcon
                        mode={data.estimatedLegFromPrev.mode}
                        className="h-3.5 w-3.5"
                      />
                      <span>{TRAVEL_MODE_META[data.estimatedLegFromPrev.mode].label}</span>
                    </span>

                    <span className="text-sm font-extrabold tabular-nums text-slate-900">
                      ~{data.estimatedLegFromPrev.distanceKm} km
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-sm font-bold tabular-nums text-[#0D9488]">
                      {formatDurationMinutes(data.estimatedLegFromPrev.durationMinutes)}
                    </span>
                  </div>
                </div>
              )}

              {/* Destination Summary & Best Time */}
              <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-soft">
                <p className="text-sm leading-relaxed text-slate-700">{data.summary}</p>
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2.5">
                  <Sun className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" aria-hidden="true" />
                  <div>
                    <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[#EA580C]">
                      Best Time to Explore
                    </span>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-700">
                      {data.bestTimeToExplore}
                    </p>
                  </div>
                </div>
              </div>

              {/* Places to Visit */}
              <section aria-labelledby="guide-places-heading">
                <div className="mb-2.5 flex items-center gap-2">
                  <Landmark className="h-4 w-4 text-[#1E1B4B]" aria-hidden="true" />
                  <h3
                    id="guide-places-heading"
                    className="text-sm font-extrabold text-slate-900"
                  >
                    Top Places to Visit
                  </h3>
                </div>

                <div className="space-y-2.5">
                  {data.placesToVisit.map((place, idx) => (
                    <div
                      key={`${place.name}-${idx}`}
                      className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-soft"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h4 className="text-sm font-bold text-slate-900">{place.name}</h4>
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-[#1E1B4B]">
                            {place.tag}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            <span>{place.estHours}</span>
                          </span>
                        </div>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {place.description}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Local Food */}
              <section aria-labelledby="guide-food-heading">
                <div className="mb-2.5 flex items-center gap-2">
                  <Utensils className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
                  <h3 id="guide-food-heading" className="text-sm font-extrabold text-slate-900">
                    Must-Try Local Food
                  </h3>
                </div>

                <div className="space-y-2.5">
                  {data.localFood.map((dish, idx) => (
                    <div
                      key={`${dish.name}-${idx}`}
                      className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-soft"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h4 className="text-sm font-bold text-slate-900">{dish.name}</h4>
                        <span className="rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-[#EA580C]">
                          {dish.priceRange}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {dish.description}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Practical Travel Tips */}
              {data.travelTips && data.travelTips.length > 0 && (
                <section
                  aria-labelledby="guide-tips-heading"
                  className="rounded-2xl border border-teal-200/80 bg-teal-50/50 p-4"
                >
                  <div className="mb-2.5 flex items-center gap-2">
                    <Lightbulb className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
                    <h3
                      id="guide-tips-heading"
                      className="text-sm font-extrabold text-slate-900"
                    >
                      Group Travel Tips
                    </h3>
                  </div>

                  <ul className="space-y-2">
                    {data.travelTips.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-700">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0D9488] text-[10px] font-bold text-white">
                          {idx + 1}
                        </span>
                        <span className="leading-relaxed">{tip}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          ) : null}
        </div>
      </aside>
    </div>
  );
}

export default StopGuideDrawer;
