'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import type {
  SettlementTransfer,
  TripAnalytics,
  TripHydratedPayload,
  TripMember,
  TripRecord,
} from '@/types/trip';
import { formatMoney, fromMinorUnits } from '@/lib/currencies';
import { buildUpiDeepLink } from '@/lib/export';
import { extractTripPayload, readApiError } from './utils';

export interface SettlementPlanCardProps {
  trip: TripRecord;
  analytics: TripAnalytics;
  activeMember: TripMember;
  onTripUpdated: (payload: TripHydratedPayload) => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

/**
 * Displays the optimal debt simplification plan, UPI quick-pay links (INR),
 * and interactive Mark Paid / Undo settlement toggles.
 */
export function SettlementPlanCard({
  trip,
  analytics,
  activeMember,
  onTripUpdated,
  onToast,
}: SettlementPlanCardProps) {
  const [pendingKey, setPendingKey] = useState<string | null>(null);

  const memberColorMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const member of trip.members) {
      map.set(member.memberId, member.avatarColor);
    }
    return map;
  }, [trip.members]);

  const paidCount = analytics.settlements.filter((s) => s.isPaid).length;
  const totalTransfers = analytics.settlements.length;

  async function handleTogglePaid(transfer: SettlementTransfer) {
    if (pendingKey) return;
    const nextIsPaid = !transfer.isPaid;
    setPendingKey(transfer.key);

    try {
      const res = await fetch(`/api/trips/${encodeURIComponent(trip.tripId)}/settlements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actorMemberId: activeMember.memberId,
          transferKey: transfer.key,
          isPaid: nextIsPaid,
        }),
      });

      if (!res.ok) {
        const msg = await readApiError(res, 'Could not update settlement status.');
        onToast(msg, 'error');
        return;
      }

      const json = await res.json();
      const updatedPayload = extractTripPayload(json);
      if (updatedPayload) {
        onTripUpdated(updatedPayload);
      }

      onToast(
        nextIsPaid
          ? `Marked ${transfer.fromName} → ${transfer.toName} as paid.`
          : `Reverted ${transfer.fromName} → ${transfer.toName} to pending.`,
        'success'
      );
    } catch {
      onToast('Network error while updating settlement status.', 'error');
    } finally {
      setPendingKey(null);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-soft print-break-inside-avoid">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <ShieldCheck className="h-4.5 w-4.5" />
            </span>
            <h2 className="text-base font-bold text-slate-900">Smart Settlement Plan</h2>
          </div>
          <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-indigo-50/90 px-3 py-1 text-xs font-semibold text-indigo-800">
            <Sparkles className="h-3.5 w-3.5 text-orange-500" />
            Minimized from {analytics.rawPairwiseDebtCount} raw debts to {totalTransfers} optimal
            transfers
          </p>
        </div>

        {totalTransfers > 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-right">
            <div className="text-[11px] font-medium text-slate-500">Settlement Progress</div>
            <div className="font-mono text-xs font-bold tabular-nums text-slate-900">
              {paidCount} / {totalTransfers} Paid
            </div>
          </div>
        ) : null}
      </div>

      {totalTransfers === 0 ? (
        <div className="mt-5 rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50/80 via-white to-indigo-50/60 p-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-soft">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h3 className="text-base font-extrabold text-slate-900">
            All Settled — Zero Transfers Needed!
          </h3>
          <p className="mx-auto mt-1.5 max-w-lg text-sm text-slate-600">
            {analytics.rawPairwiseDebtCount > 0
              ? `Circular debts cancelled out cleanly — ${analytics.rawPairwiseDebtCount} raw pairwise debts simplified down to zero transfers.`
              : 'Every member has paid and consumed an equal share with no outstanding balances.'}
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {analytics.settlements.map((transfer) => {
            const isUpdating = pendingKey === transfer.key;
            const fromColor = memberColorMap.get(transfer.fromMemberId) ?? '#F97316';
            const toColor = memberColorMap.get(transfer.toMemberId) ?? '#0D9488';
            const amountMajor = fromMinorUnits(transfer.amountMinor, trip.baseCurrency);
            const upiLink = buildUpiDeepLink({
              payeeName: transfer.toName,
              amountMajor,
              currency: trip.baseCurrency,
              note: `${trip.name} settlement`,
            });

            return (
              <div
                key={transfer.key}
                className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-colors sm:flex-row sm:items-center ${
                  transfer.isPaid
                    ? 'border-teal-200 bg-teal-50/40'
                    : 'border-slate-200 bg-slate-50/50 hover:border-indigo-200 hover:bg-white'
                }`}
              >
                <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                  {/* Payer */}
                  <div className="flex items-center gap-2">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm"
                      style={{ backgroundColor: fromColor }}
                    >
                      {transfer.fromName.slice(0, 1).toUpperCase()}
                    </span>
                    <span
                      className={`truncate text-sm font-bold ${
                        transfer.isPaid ? 'text-slate-500 line-through' : 'text-slate-900'
                      }`}
                    >
                      {transfer.fromName}
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-500 ring-1 ring-slate-200">
                    <span>pays</span>
                    <ArrowRight className="h-3 w-3 text-orange-500" />
                  </span>

                  {/* Payee */}
                  <div className="flex items-center gap-2">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm"
                      style={{ backgroundColor: toColor }}
                    >
                      {transfer.toName.slice(0, 1).toUpperCase()}
                    </span>
                    <span
                      className={`truncate text-sm font-bold ${
                        transfer.isPaid ? 'text-slate-500 line-through' : 'text-slate-900'
                      }`}
                    >
                      {transfer.toName}
                    </span>
                  </div>

                  {transfer.isPaid ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-2.5 py-0.5 text-[11px] font-bold text-teal-800">
                      <CheckCircle2 className="h-3 w-3" />
                      Paid
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5 sm:justify-end">
                  <div
                    className={`font-mono text-base font-extrabold tabular-nums ${
                      transfer.isPaid ? 'text-teal-700' : 'text-slate-950'
                    }`}
                  >
                    {formatMoney(transfer.amountMinor, trip.baseCurrency)}
                  </div>

                  <div className="no-print flex items-center gap-2">
                    {upiLink ? (
                      <a
                        href={upiLink}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          transfer.isPaid
                            ? 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                            : 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                        }`}
                      >
                        <Smartphone className="h-3.5 w-3.5" />
                        Pay via UPI
                      </a>
                    ) : null}

                    <button
                      type="button"
                      disabled={Boolean(pendingKey)}
                      onClick={() => handleTogglePaid(transfer)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                        transfer.isPaid
                          ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                          : 'bg-teal-600 text-white hover:bg-teal-700'
                      }`}
                    >
                      {isUpdating ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : transfer.isPaid ? (
                        <RotateCcw className="h-3.5 w-3.5" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      {transfer.isPaid ? 'Undo' : 'Mark Paid'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default SettlementPlanCard;

