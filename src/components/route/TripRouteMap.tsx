'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed, MapPinOff, Navigation } from 'lucide-react';
import { TRAVEL_MODE_META, type RouteStop, type TravelMode } from '@/types/trip';
import {
  escapeHtml,
  formatDurationMinutes,
  getStopBadgeMeta,
  hasValidCoords,
} from './route-utils';

export interface TripRouteMapProps {
  stops: RouteStop[];
  selectedStopId?: string | null;
  onSelectStop?: (stop: RouteStop) => void;
  className?: string;
}

const DEFAULT_CENTER: [number, number] = [25.5, 75.8];
const DEFAULT_ZOOM = 5;

function createNumberedPinIcon(
  orderNumber: number,
  color: string,
  isSelected: boolean
): L.DivIcon {
  const scale = isSelected ? 1.14 : 1;
  const ringMarkup = isSelected
    ? `<circle cx="18" cy="17" r="16" fill="none" stroke="${color}" stroke-width="2.5" stroke-opacity="0.35" />`
    : '';

  const html = `
    <div style="width:36px;height:44px;display:flex;align-items:center;justify-content:center;transform:scale(${scale});transform-origin:18px 42px;transition:transform 150ms ease;">
      <svg xmlns="http://www.w3.org/2000/svg" width="36" height="44" viewBox="0 0 36 44" style="filter:drop-shadow(0 2px 3px rgba(15,23,42,0.28));" aria-hidden="true">
        ${ringMarkup}
        <path
          d="M18 3C10.268 3 4 9.268 4 17c0 9.65 11.75 21.85 13.18 23.29a1.15 1.15 0 0 0 1.64 0C20.25 38.85 32 26.65 32 17 32 9.268 25.732 3 18 3Z"
          fill="${color}"
          stroke="#FFFFFF"
          stroke-width="2.2"
        />
        <circle cx="18" cy="16.5" r="8.5" fill="#FFFFFF" fill-opacity="0.96" />
        <text
          x="18"
          y="20.2"
          text-anchor="middle"
          font-family="system-ui, -apple-system, sans-serif"
          font-size="11"
          font-weight="800"
          fill="${color}"
        >${orderNumber}</text>
      </svg>
    </div>
  `.trim();

  return L.divIcon({
    html,
    className: 'bg-transparent border-0',
    iconSize: [36, 44],
    iconAnchor: [18, 42],
    popupAnchor: [0, -38],
  });
}

function buildPopupContent(stop: RouteStop, index: number, totalStops: number): string {
  const badge = getStopBadgeMeta(index, totalStops);
  const safeName = escapeHtml(stop.name);
  const safeNotes = stop.notes?.trim() ? escapeHtml(stop.notes.trim()) : '';

  let legHtml = '';
  if (index > 0 && stop.travelModeFromPrev) {
    const modeMeta = TRAVEL_MODE_META[stop.travelModeFromPrev];
    const metrics: string[] = [];
    if (typeof stop.distanceFromPrevKm === 'number') {
      metrics.push(`${stop.distanceFromPrevKm} km`);
    }
    const durLabel = formatDurationMinutes(stop.durationFromPrevMin);
    if (durLabel) {
      metrics.push(durLabel);
    }
    legHtml = `
      <div style="margin-top:6px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
        <span style="display:inline-flex;align-items:center;padding:2px 8px;border-radius:9999px;font-size:11px;font-weight:600;background:${modeMeta.color}18;color:${modeMeta.color};border:1px solid ${modeMeta.color}40;">
          ${escapeHtml(modeMeta.label)}
        </span>
        ${
          metrics.length > 0
            ? `<span style="font-size:11px;color:#475569;font-weight:500;">${escapeHtml(metrics.join(' · '))}</span>`
            : ''
        }
      </div>
    `;
  }

  const stayHtml =
    typeof stop.stayDurationHours === 'number' && stop.stayDurationHours > 0
      ? `<div style="margin-top:4px;font-size:11px;color:#64748B;">Planned stay: <strong style="color:#0F172A;">${stop.stayDurationHours}h</strong></div>`
      : '';

  const notesHtml = safeNotes
    ? `<p style="margin:6px 0 0 0;padding-top:6px;border-top:1px solid #E2E8F0;font-size:12px;line-height:1.4;color:#475569;">${safeNotes}</p>`
    : '';

  return `
    <div style="min-width:185px;max-width:250px;font-family:system-ui,-apple-system,sans-serif;">
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
        <span style="display:inline-block;padding:2px 7px;border-radius:9999px;font-size:10px;font-weight:700;letter-spacing:0.03em;text-transform:uppercase;background:${badge.dotColor};color:#FFFFFF;">
          ${escapeHtml(badge.label)}
        </span>
        <span style="font-size:11px;color:#64748B;font-weight:600;">#${index + 1} of ${totalStops}</span>
      </div>
      <div style="font-size:14px;font-weight:700;color:#0F172A;line-height:1.25;">${safeName}</div>
      ${legHtml}
      ${stayHtml}
      ${notesHtml}
    </div>
  `.trim();
}

export function TripRouteMap({
  stops,
  selectedStopId = null,
  onSelectStop,
  className = '',
}: TripRouteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const markersByStopIdRef = useRef<Map<string, L.Marker>>(new Map());
  const prevCoordsSignatureRef = useRef<string>('');
  const onSelectStopRef = useRef(onSelectStop);
  onSelectStopRef.current = onSelectStop;
  const lastSizeRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });

  const [mapReady, setMapReady] = useState(false);

  const validStops = useMemo(() => stops.filter(hasValidCoords), [stops]);
  const validStopsRef = useRef(validStops);
  validStopsRef.current = validStops;
  const unmappedCount = stops.length - validStops.length;

  const activeModes = useMemo(() => {
    const seen = new Set<TravelMode>();
    for (let i = 1; i < stops.length; i++) {
      const prev = stops[i - 1];
      const curr = stops[i];
      if (hasValidCoords(prev) && hasValidCoords(curr) && curr.travelModeFromPrev) {
        seen.add(curr.travelModeFromPrev);
      }
    }
    return Array.from(seen);
  }, [stops]);

  const fitMapToStops = (targetStops: Array<RouteStop & { lat: number; lng: number }>, animate = true) => {
    const map = mapRef.current;
    if (!map) return;

    try {
      if (targetStops.length >= 2) {
        const coords = targetStops.map((s) => [s.lat, s.lng] as [number, number]);
        const bounds = L.latLngBounds(coords);
        if (bounds.isValid()) {
          if (bounds.getNorthEast().equals(bounds.getSouthWest())) {
            map.setView(coords[0], 12, { animate });
          } else {
            map.fitBounds(bounds, {
              padding: [44, 44],
              maxZoom: 13,
              animate,
            });
          }
        }
      } else if (targetStops.length === 1) {
        map.setView([targetStops[0].lat, targetStops[0].lng], 11, { animate });
      } else {
        map.setView(DEFAULT_CENTER, DEFAULT_ZOOM, { animate: false });
      }
    } catch {
      // Ignore transient Leaflet layout bounds errors during unmount/resize
    }
  };

  // Initialize Leaflet map instance once on mount and destroy cleanly on unmount
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const map = L.map(el, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = layerGroup;
    setMapReady(true);

    const invalidateTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0];
        const width = entry?.contentRect.width ?? el.clientWidth;
        const height = entry?.contentRect.height ?? el.clientHeight;
        const wasHidden = lastSizeRef.current.width === 0 || lastSizeRef.current.height === 0;
        lastSizeRef.current = { width, height };

        if (mapRef.current && width > 0 && height > 0) {
          mapRef.current.invalidateSize({ pan: false });
          if (wasHidden && validStopsRef.current.length > 0) {
            fitMapToStops(validStopsRef.current, false);
          }
        }
      });
      resizeObserver.observe(el);
    }

    return () => {
      window.clearTimeout(invalidateTimer);
      resizeObserver?.disconnect();
      markersByStopIdRef.current.clear();
      layerGroupRef.current = null;
      mapRef.current = null;
      prevCoordsSignatureRef.current = '';
      setMapReady(false);
      map.remove();
    };
  }, []);

  // Re-render markers & leg polylines whenever stops or selectedStopId change
  useEffect(() => {
    if (!mapReady) return;
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    markersByStopIdRef.current.clear();

    // Draw polyline segments between consecutive stops that both have valid lat/lng
    for (let i = 1; i < stops.length; i++) {
      const prev = stops[i - 1];
      const curr = stops[i];
      if (!hasValidCoords(prev) || !hasValidCoords(curr)) {
        continue;
      }

      const mode: TravelMode = curr.travelModeFromPrev ?? 'car';
      const meta = TRAVEL_MODE_META[mode];
      const segmentCoords: [number, number][] = [
        [prev.lat, prev.lng],
        [curr.lat, curr.lng],
      ];

      // Subtle white contrast halo so dashed lines read cleanly over OSM roads
      L.polyline(segmentCoords, {
        color: '#FFFFFF',
        weight: 6.5,
        opacity: 0.7,
        interactive: false,
      }).addTo(layerGroup);

      const legLine = L.polyline(segmentCoords, {
        color: meta.color,
        weight: 4,
        opacity: 0.92,
        dashArray: meta.dashArray,
        lineCap: 'round',
      }).addTo(layerGroup);

      const metricBits: string[] = [meta.label];
      if (typeof curr.distanceFromPrevKm === 'number') {
        metricBits.push(`${curr.distanceFromPrevKm} km`);
      }
      const dur = formatDurationMinutes(curr.durationFromPrevMin);
      if (dur) {
        metricBits.push(dur);
      }

      legLine.bindTooltip(
        `${escapeHtml(prev.name)} → ${escapeHtml(curr.name)} (${escapeHtml(metricBits.join(' · '))})`,
        { sticky: true, direction: 'top' }
      );
    }

    // Draw custom inline SVG numbered markers
    stops.forEach((stop, index) => {
      if (!hasValidCoords(stop)) return;
      const badge = getStopBadgeMeta(index, stops.length);
      const isSelected = selectedStopId === stop.stopId;
      const icon = createNumberedPinIcon(index + 1, badge.dotColor, isSelected);

      const marker = L.marker([stop.lat, stop.lng], {
        icon,
        zIndexOffset: isSelected ? 600 : index === 0 || index === stops.length - 1 ? 200 : 100,
      }).addTo(layerGroup);

      marker.bindPopup(buildPopupContent(stop, index, stops.length), {
        maxWidth: 270,
        closeButton: true,
      });

      marker.on('click', () => {
        onSelectStopRef.current?.(stop);
      });

      markersByStopIdRef.current.set(stop.stopId, marker);
    });

    const nextSignature = stops
      .map((s) => `${s.stopId}:${s.lat ?? 'x'}:${s.lng ?? 'x'}`)
      .join('|');

    if (prevCoordsSignatureRef.current !== nextSignature) {
      const hadPreviousCoords = prevCoordsSignatureRef.current !== '';
      prevCoordsSignatureRef.current = nextSignature;
      fitMapToStops(validStops, hadPreviousCoords);
    }
  }, [mapReady, stops, selectedStopId, validStops]);

  // Smoothly focus and open popup when user picks a specific stop from timeline
  useEffect(() => {
    if (!mapReady || !selectedStopId || !mapRef.current) return;
    const stop = stops.find((s) => s.stopId === selectedStopId);
    if (!stop || !hasValidCoords(stop)) return;

    const marker = markersByStopIdRef.current.get(selectedStopId);
    mapRef.current.panTo([stop.lat, stop.lng], { animate: true });
    if (marker) {
      marker.openPopup();
    }
  }, [mapReady, selectedStopId, stops]);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-100 shadow-soft ${className}`}
    >
      {/* Leaflet Canvas */}
      <div
        ref={containerRef}
        className="h-[340px] w-full sm:h-[380px] lg:h-[420px]"
        aria-label="Interactive multi-stop route map"
      />

      {/* Top-right Map Controls Overlay */}
      <div className="pointer-events-none absolute right-3 top-3 z-[20] flex flex-col items-end gap-2">
        {validStops.length > 0 && (
          <button
            type="button"
            onClick={() => fitMapToStops(validStops, true)}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur transition hover:bg-white hover:text-[#1E1B4B]"
            title="Fit all mapped stops in view"
          >
            <LocateFixed className="h-3.5 w-3.5 text-[#F97316]" />
            <span>Fit Route</span>
          </button>
        )}

        {unmappedCount > 0 && validStops.length >= 2 && (
          <div className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50/95 px-2.5 py-1 text-[11px] font-medium text-amber-900 shadow-sm backdrop-blur">
            <MapPinOff className="h-3.5 w-3.5 text-amber-600" />
            <span>
              {unmappedCount} {unmappedCount === 1 ? 'stop' : 'stops'} pending coords
            </span>
          </div>
        )}
      </div>

      {/* Status Overlay when fewer than 2 stops have geocoded coordinates */}
      {validStops.length < 2 && (
        <div className="pointer-events-none absolute inset-0 z-[20] flex items-center justify-center bg-slate-900/15 p-4 backdrop-blur-[1.5px]">
          <div className="pointer-events-auto max-w-sm rounded-2xl border border-slate-200 bg-white/95 p-4 text-center shadow-elevated">
            <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-[#1E1B4B]">
              <Navigation className="h-5 w-5" />
            </div>
            <h4 className="text-sm font-bold text-slate-900">
              {validStops.length === 0
                ? 'Waiting for Stop Coordinates'
                : `1 Stop Located (${validStops[0].name})`}
            </h4>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {validStops.length === 0
                ? 'Stops with recognized cities or geocoded coordinates will automatically plot pins and travel legs here.'
                : 'Add or geocode at least one more stop to draw route polylines and leg distances between stops.'}
            </p>
          </div>
        </div>
      )}

      {/* Bottom Compact Mode & Pin Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-white/95 px-3 py-2 text-[11px] text-slate-600">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-full bg-[#1E1B4B]" />
            Origin
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F97316]" />
            Stop
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0D9488]" />
            Destination
          </span>
        </div>

        {activeModes.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {activeModes.map((mode) => {
              const meta = TRAVEL_MODE_META[mode];
              return (
                <span
                  key={mode}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 font-medium text-slate-700"
                >
                  <svg width="16" height="6" viewBox="0 0 16 6" aria-hidden="true">
                    <line
                      x1="0"
                      y1="3"
                      x2="16"
                      y2="3"
                      stroke={meta.color}
                      strokeWidth="2.5"
                      strokeDasharray={meta.dashArray ? '4 2' : undefined}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span>{meta.shortLabel}</span>
                </span>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default TripRouteMap;
