'use client';

import React from 'react';
import { Loader2, Plus } from 'lucide-react';
import {
  TRAVEL_MODES,
  TRAVEL_MODE_META,
  type RouteStop,
  type TravelMode,
} from '@/types/trip';
import { TravelModeIcon, formatDurationMinutes } from './route-utils';

export interface TravelModeConnectorProps {
  prevStop: RouteStop;
  nextStop: RouteStop;
  canEdit: boolean;
  isTripClosed: boolean;
  isUpdatingMode?: boolean;
  onChangeMode: (stopId: string, mode: TravelMode) => void;
  onInsertAfter: (afterStopId: string) => void;
}

export function TravelModeConnector({
  prevStop,
  nextStop,
  canEdit,
  isTripClosed,
  isUpdatingMode = false,
  onChangeMode,
  onInsertAfter,
}: TravelModeConnectorProps) {
  const activeMode: TravelMode = nextStop.travelModeFromPrev ?? 'car';
  const activeMeta = TRAVEL_MODE_META[activeMode];
  const durationLabel = formatDurationMinutes(nextStop.durationFromPrevMin);
  const hasDistance =
    typeof nextStop.distanceFromPrevKm === 'number' &&
    Number.isFinite(nextStop.distanceFromPrevKm);

  const disabledTooltip = isTripClosed
    ? 'Trip is closed — reopen trip to modify route or travel modes'
    : !canEdit
      ? 'Inactive members cannot modify the trip route'
      : undefined;

  return (
    <div className="relative my-1.5 flex items-stretch gap-3 pl-3 sm:pl-4">
      {/* Vertical Route Track Line styled with current Travel Mode */}
      <div className="flex w-5 shrink-0 flex-col items-center justify-center" aria-hidden="true">
        <div
          className="h-full min-h-[76px] w-0 border-l-[3px]"
          style={{
            borderColor: activeMeta.color,
            borderStyle: activeMeta.dashArray ? 'dashed' : 'solid',
          }}
        />
      </div>

      {/* Connector Card */}
      <div className="flex-1 rounded-xl border border-slate-200/90 bg-white/85 px-3 py-2.5 shadow-sm backdrop-blur-sm transition hover:border-slate-300">
        {/* Top Row: Active Mode Summary Pill + Leg Metrics + Inline "+ Insert Stop Here" */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold"
              style={{
                backgroundColor: `${activeMeta.color}14`,
                borderColor: `${activeMeta.color}55`,
                color: activeMeta.color,
              }}
            >
              {isUpdatingMode ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <TravelModeIcon mode={activeMode} className="h-3.5 w-3.5" />
              )}
              <span>{activeMeta.label}</span>
            </span>

            {(hasDistance || durationLabel) && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-slate-700">
                {hasDistance && <span>~{nextStop.distanceFromPrevKm} km</span>}
                {hasDistance && durationLabel && <span aria-hidden="true">·</span>}
                {durationLabel && <span>{durationLabel}</span>}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!canEdit || isUpdatingMode}
            onClick={() => onInsertAfter(prevStop.stopId)}
            title={disabledTooltip ?? `Insert a stop between ${prevStop.name} and ${nextStop.name}`}
            className="inline-flex items-center gap-1 rounded-lg border border-dashed border-orange-300 bg-orange-50/80 px-2.5 py-1 text-xs font-semibold text-[#EA580C] transition hover:border-[#EA580C] hover:bg-orange-100/80 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Insert Stop Here</span>
          </button>
        </div>

        {/* Bottom Row: Quick 1-Tap Selector across all 8 Travel Modes */}
        <div
          className="mt-2 flex flex-wrap items-center gap-1"
          role="group"
          aria-label={`Travel mode from ${prevStop.name} to ${nextStop.name}`}
        >
          {TRAVEL_MODES.map((mode) => {
            const meta = TRAVEL_MODE_META[mode];
            const isSelected = mode === activeMode;
            return (
              <button
                key={mode}
                type="button"
                disabled={!canEdit || isUpdatingMode}
                aria-pressed={isSelected}
                aria-label={`Set travel mode from ${prevStop.name} to ${nextStop.name} to ${meta.label}`}
                title={disabledTooltip ?? meta.label}
                onClick={() => {
                  if (!isSelected && canEdit && !isUpdatingMode) {
                    onChangeMode(nextStop.stopId, mode);
                  }
                }}
                style={
                  isSelected
                    ? {
                        backgroundColor: `${meta.color}18`,
                        borderColor: meta.color,
                        color: meta.color,
                      }
                    : undefined
                }
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                  isSelected
                    ? 'font-bold shadow-sm'
                    : 'border-slate-200 bg-slate-50/70 text-slate-600 hover:border-slate-300 hover:bg-white hover:text-slate-900'
                } disabled:cursor-not-allowed disabled:opacity-55`}
              >
                <TravelModeIcon mode={mode} className="h-3.5 w-3.5 shrink-0" />
                <span>{meta.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default TravelModeConnector;
