'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Link2,
  MessageCircle,
  QrCode,
  Share2,
  X,
} from 'lucide-react';
import { formatDisplayDate } from '@/lib/export';
import type { TripRecord } from '@/types/trip';
import { copyTextSafely } from '../expenses/shared';

export interface InviteModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: TripRecord;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function InviteModal({ isOpen, onClose, trip, onToast }: InviteModalProps) {
  const [origin, setOrigin] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [qrFailed, setQrFailed] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
  }, [isOpen]);

  useEffect(() => {
    setQrFailed(false);
    setCopiedCode(false);
    setCopiedLink(false);
  }, [isOpen, trip.joinCode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const inviteUrl = useMemo(() => {
    const path = `/join/${encodeURIComponent(trip.joinCode)}`;
    return origin ? `${origin}${path}` : path;
  }, [origin, trip.joinCode]);

  const whatsappHref = useMemo(() => {
    const text = [
      `Join "${trip.name}" on TripSplit!`,
      `Route: ${trip.origin} → ${trip.destination}`,
      `Dates: ${formatDisplayDate(trip.startDate)} – ${formatDisplayDate(trip.endDate)}`,
      `Join Code: ${trip.joinCode}`,
      `Invite Link: ${inviteUrl}`,
    ].join('\n');
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }, [trip.name, trip.origin, trip.destination, trip.startDate, trip.endDate, trip.joinCode, inviteUrl]);

  const qrSrc = useMemo(
    () =>
      `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
        inviteUrl
      )}`,
    [inviteUrl]
  );

  const handleCopyCode = async () => {
    const ok = await copyTextSafely(trip.joinCode);
    if (ok) {
      setCopiedCode(true);
      onToast(`Join code "${trip.joinCode}" copied!`, 'success');
      setTimeout(() => setCopiedCode(false), 2000);
    } else {
      onToast('Could not copy join code automatically.', 'error');
    }
  };

  const handleCopyLink = async () => {
    const ok = await copyTextSafely(inviteUrl);
    if (ok) {
      setCopiedLink(true);
      onToast('Invite link copied to clipboard!', 'success');
      setTimeout(() => setCopiedLink(false), 2000);
    } else {
      onToast('Could not copy link automatically.', 'error');
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white shadow-elevated border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-brand-cream/80 px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-indigo text-white shadow-sm">
              <Share2 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="invite-modal-title"
                className="text-base sm:text-lg font-bold text-slate-900 truncate"
              >
                Invite Friends to {trip.name}
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {trip.origin} → {trip.destination} · {formatDisplayDate(trip.startDate)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close invite modal"
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Join Code Card */}
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                Trip Join Code
              </div>
              <div className="mt-1 font-mono text-2xl font-extrabold tracking-widest text-brand-indigo">
                {trip.joinCode}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyCode}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold shadow-sm transition-colors ${
                copiedCode
                  ? 'bg-emerald-600 text-white'
                  : 'bg-brand-indigo text-white hover:bg-indigo-950'
              }`}
            >
              {copiedCode ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Code
                </>
              )}
            </button>
          </div>

          {/* Shareable Link Box */}
          <div className="space-y-1.5">
            <label
              htmlFor="invite-share-url"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Shareable Join Link
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Link2 className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="invite-share-url"
                  type="text"
                  readOnly
                  value={inviteUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2.5 font-mono text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={handleCopyLink}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-colors ${
                  copiedLink
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Link
                  </>
                )}
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Friends joining mid-trip can pick their effective join day (e.g. Day 4) or reclaim an existing profile.
            </p>
          </div>

          {/* WhatsApp Share + QR Preview */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-center">
            <div className="sm:col-span-7 space-y-2.5">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                Share via WhatsApp
                <ExternalLink className="h-3.5 w-3.5 opacity-80" />
              </a>
              <p className="text-xs text-slate-500 leading-relaxed">
                Send a pre-filled invite message with your trip route, join code, and direct one-tap link.
              </p>
            </div>

            <div className="sm:col-span-5 flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
              {!qrFailed && origin ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrSrc}
                    alt={`QR code to join ${trip.name}`}
                    width={140}
                    height={140}
                    onError={() => setQrFailed(true)}
                    className="h-32 w-32 rounded-xl border border-white bg-white p-1 shadow-sm"
                  />
                  <span className="mt-1.5 text-[11px] font-semibold text-slate-500">
                    Scan to Join
                  </span>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-4 text-center text-slate-400">
                  <QrCode className="h-8 w-8 mb-1.5" />
                  <span className="text-[11px] font-medium">
                    QR preview unavailable — use link or code
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-100 bg-slate-50/70 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

export default InviteModal;
