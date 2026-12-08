'use client';

import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Calculator,
  Check,
  Copy,
  Download,
  Loader2,
  Lock,
  Printer,
  RotateCcw,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import type { TripHydratedPayload, TripMember, TripStatus } from '@/types/trip';
import { CURRENCY_META, formatMoney } from '@/lib/currencies';
import { buildExpenseCsv, buildWhatsAppSettlementSummary } from '@/lib/export';
import { SettlementPlanCard } from './SettlementPlanCard';
import { SpendingCharts } from './SpendingCharts';
import { extractTripPayload, readApiError } from './utils';

export interface SettlementAnalyticsTabProps {
  payload: TripHydratedPayload;
  activeMember: TripMember;
  onTripUpdated: (payload: TripHydratedPayload) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

function formatTimestamp(iso?: string | null): string {
  if (!iso) return 'Just now';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function toSafeFilename(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'tripsplit';
}

/**
 * Top-level Settlement & End-of-Trip Analytics tab composing the trip status
 * banner, 4 KPI cards, export actions bar, optimal settlement plan, and charts.
 */
export function SettlementAnalyticsTab({
  payload,
  activeMember,
  onTripUpdated,
  onToast,
}: SettlementAnalyticsTabProps) {
  const { trip, expenses, analytics } = payload;
  const [statusPending, setStatusPending] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const isAdmin = activeMember.role === 'admin';
  const totalMembers = trip.members.length;
  const inactiveMembers = Math.max(0, totalMembers - analytics.activeMemberCount);
  const paidTransfers = analytics.settlements.filter((s) => s.status === 'settled').length;
  const inReviewTransfers = analytics.settlements.filter((s) => s.status === 'in_review').length;

  async function handleTripStatusChange(nextStatus: TripStatus) {
    if (statusPending || !isAdmin) return;
    setStatusPending(true);

    try {
      const res = await fetch(`/api/trips/${encodeURIComponent(trip.tripId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actorMemberId: activeMember.memberId,
          status: nextStatus,
        }),
      });

      if (!res.ok) {
        const msg = await readApiError(res, 'Failed to update trip status.');
        onToast(msg, 'error');
        return;
      }

      const json = await res.json();
      const updated = extractTripPayload(json);
      if (updated) {
        onTripUpdated(updated);
      }

      onToast(
        nextStatus === 'closed'
          ? 'Trip closed and settlement finalized!'
          : 'Trip reopened for active expense tracking.',
        'success'
      );
    } catch {
      onToast('Network error while updating trip status.', 'error');
    } finally {
      setStatusPending(false);
    }
  }

  async function handleCopyWhatsApp() {
    const summary = buildWhatsAppSettlementSummary(payload, (m) =>
      formatMoney(m, trip.baseCurrency)
    );

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(summary);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = summary;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }

      setCopiedSummary(true);
      onToast('WhatsApp settlement summary copied to clipboard!', 'success');
      window.setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      onToast('Could not copy summary to clipboard.', 'error');
    }
  }

  function handleExportCsv() {
    try {
      const divisor = CURRENCY_META[trip.baseCurrency].decimals === 0 ? 1 : 100;
      const csvContent = buildExpenseCsv(payload, divisor);
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${toSafeFilename(trip.name)}-expenses.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      onToast('Expense ledger exported as CSV.', 'success');
    } catch {
      onToast('Failed to generate CSV export.', 'error');
    }
  }

  function handlePrintPdf() {
    window.print();
  }

  return (
    <div className="space-y-6">
      {/* Header Status Banner */}
      {trip.status === 'closed' ? (
        <section className="overflow-hidden rounded-2xl border border-teal-200/80 bg-gradient-to-r from-indigo-50 via-[#FFFBF5] to-teal-50 p-5 shadow-soft print-break-inside-avoid">
          <div className="flex flex-col items-start justify-between gap-5 lg:flex-row lg:items-center">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <img
                src="/images/settlement-celebration.svg"
                alt="Balanced trip settlement celebration"
                className="h-24 w-auto shrink-0 rounded-xl border border-white/80 shadow-sm"
              />
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-3 py-0.5 text-xs font-bold text-teal-800">
                  <Sparkles className="h-3.5 w-3.5" />
                  Finalized Ledger
                </span>
                <h2 className="mt-2 text-lg font-extrabold text-slate-900">
                  Trip Closed &amp; Finalized
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Closed on{' '}
                  <span className="font-semibold text-slate-800">
                    {formatTimestamp(trip.closedAt ?? trip.updatedAt)}
                  </span>
                  . All splits and settlement transfers are locked in for review.
                </p>
              </div>
            </div>

            <div className="no-print shrink-0">
              {isAdmin ? (
                <button
                  type="button"
                  disabled={statusPending}
                  onClick={() => handleTripStatusChange('active')}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {statusPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RotateCcw className="h-4 w-4 text-indigo-600" />
                  )}
                  Reopen Trip
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs font-medium text-slate-500">
                  <Lock className="h-3.5 w-3.5" />
                  Only a Trip Admin can reopen this trip
                </span>
              )}
            </div>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-950 via-indigo-900 to-slate-900 p-5 text-white shadow-elevated print-break-inside-avoid">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold text-orange-200">
                <Sparkles className="h-3.5 w-3.5 text-orange-400" />
                Real-Time Sync Active
              </span>
              <h2 className="mt-2 text-lg font-extrabold tracking-tight">
                Live Preview — End-of-Trip Analytics
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-indigo-100/90">
                Settlement numbers update live as members log expenses or adjust stops. Close the
                trip once everyone is ready to lock final balances.
              </p>
            </div>

            <div className="no-print shrink-0">
              {isAdmin ? (
                <button
                  type="button"
                  disabled={statusPending}
                  onClick={() => handleTripStatusChange('closed')}
                  className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {statusPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}
                  Close Trip &amp; Finalize Settlement
                </button>
              ) : (
                <div className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs text-indigo-100">
                  Only a Trip Admin can close the trip and finalize settlement.
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-soft print-break-inside-avoid">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Trip Cost
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-slate-950">
            {formatMoney(analytics.totalTripCostMinor, trip.baseCurrency)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Across {expenses.length} {expenses.length === 1 ? 'expense' : 'expenses'} ({trip.baseCurrency})
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-soft print-break-inside-avoid">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Per-Person Average
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
              <Calculator className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-slate-950">
            {formatMoney(analytics.perPersonAverageMinor, trip.baseCurrency)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Mean spend across {totalMembers} {totalMembers === 1 ? 'member' : 'members'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-soft print-break-inside-avoid">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active / Total Members
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-slate-950">
            {analytics.activeMemberCount} / {totalMembers}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {inactiveMembers > 0
              ? `${inactiveMembers} exited early (pro-rated)`
              : 'All members active on trip'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-soft print-break-inside-avoid">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Optimal Settlement
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <ArrowLeftRight className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-slate-950">
            {analytics.settlements.length}{' '}
            {analytics.settlements.length === 1 ? 'transfer' : 'transfers'}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {analytics.settlements.length === 0
              ? 'Zero balance differences'
              : `${paidTransfers} confirmed${inReviewTransfers > 0 ? ` · ${inReviewTransfers} in review` : ''} of ${analytics.settlements.length}`}
          </p>
        </div>
      </section>

      {/* Export Actions Bar */}
      <section className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-5 py-3.5 shadow-soft">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Share &amp; Export Summary</h3>
          <p className="text-xs text-slate-500">
            Send settlement instructions to the group or download the full ledger
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyWhatsApp}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-emerald-700"
          >
            {copiedSummary ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedSummary ? 'Copied!' : 'Copy WhatsApp Summary'}
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-100"
          >
            <Download className="h-3.5 w-3.5 text-indigo-600" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-100"
          >
            <Printer className="h-3.5 w-3.5 text-orange-600" />
            Print / PDF
          </button>
        </div>
      </section>

      {/* Optimal Settlement Plan */}
      <div data-tour="settlement-plan">
        <SettlementPlanCard
          trip={trip}
          analytics={analytics}
          activeMember={activeMember}
          onTripUpdated={onTripUpdated}
          onToast={onToast}
        />
      </div>

      {/* Spending Visualizations */}
      <SpendingCharts analytics={analytics} currency={trip.baseCurrency} />
    </div>
  );
}

export default SettlementAnalyticsTab;

