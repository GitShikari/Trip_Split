'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { formatMoney, fromMinorUnits } from '@/lib/currencies';
import { buildUpiDeepLink } from '@/lib/export';
import {
  UpiIdSchema,
  type SettlementAction,
  type SettlementTransfer,
  type TripAnalytics,
  type TripHydratedPayload,
  type TripMember,
  type TripRecord,
} from '@/types/trip';
import { useAuth } from '../auth/AuthProvider';
import { extractTripPayload, readApiError } from './utils';

export interface SettlementPlanCardProps {
  trip: TripRecord;
  analytics: TripAnalytics;
  activeMember: TripMember;
  onTripUpdated: (payload: TripHydratedPayload) => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

/**
 * Displays the optimal debt simplification plan with:
 * - Per-user receiving UPI ID configuration (`activeMember.upiId`)
 * - Debtor-only "Pay via UPI" deep links (only shown to `fromMemberId`)
 * - Two-party settlement review workflow (`pending` -> `in_review` -> `settled`)
 */
export function SettlementPlanCard({
  trip,
  analytics,
  activeMember,
  onTripUpdated,
  onToast,
}: SettlementPlanCardProps) {
  const { refreshAuth } = useAuth();
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [upiInput, setUpiInput] = useState(activeMember.upiId ?? '');
  const [savingUpi, setSavingUpi] = useState(false);
  const [copiedUpiKey, setCopiedUpiKey] = useState<string | null>(null);

  useEffect(() => {
    setUpiInput(activeMember.upiId ?? '');
  }, [activeMember.memberId, activeMember.upiId]);

  const memberColorMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const member of trip.members) {
      map.set(member.memberId, member.avatarColor);
    }
    return map;
  }, [trip.members]);

  const settledCount = analytics.settlements.filter((s) => s.status === 'settled').length;
  const inReviewCount = analytics.settlements.filter((s) => s.status === 'in_review').length;
  const totalTransfers = analytics.settlements.length;
  const hasUpiChanged = (upiInput.trim().toLowerCase() || '') !== (activeMember.upiId ?? '');

  async function handleSaveUpi(e: React.FormEvent) {
    e.preventDefault();
    if (savingUpi) return;

    const parsed = UpiIdSchema.safeParse(upiInput);
    if (!parsed.success) {
      onToast(parsed.error.issues[0]?.message ?? 'Invalid UPI ID format.', 'error');
      return;
    }

    setSavingUpi(true);
    try {
      const res = await fetch(
        `/api/trips/${encodeURIComponent(trip.tripId)}/members/${encodeURIComponent(
          activeMember.memberId
        )}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            actorMemberId: activeMember.memberId,
            upiId: parsed.data,
          }),
        }
      );

      if (!res.ok) {
        const msg = await readApiError(res, 'Could not save UPI ID.');
        onToast(msg, 'error');
        return;
      }

      const json = await res.json();
      const updated = extractTripPayload(json);
      if (updated) {
        onTripUpdated(updated);
      }
      await refreshAuth();
      onToast(
        parsed.data
          ? `Saved receiving UPI ID (${parsed.data}).`
          : 'Cleared receiving UPI ID.',
        'success'
      );
    } catch {
      onToast('Network error while saving UPI ID.', 'error');
    } finally {
      setSavingUpi(false);
    }
  }

  async function handleSettlementAction(
    transfer: SettlementTransfer,
    action: SettlementAction
  ) {
    if (pendingKey) return;
    setPendingKey(transfer.key);

    try {
      const res = await fetch(`/api/trips/${encodeURIComponent(trip.tripId)}/settlements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actorMemberId: activeMember.memberId,
          transferKey: transfer.key,
          action,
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

      const toastMessages: Record<SettlementAction, string> = {
        mark_paid: `Marked paid — awaiting ${transfer.toName}'s confirmation.`,
        undo_mark_paid: `Cancelled payment review for ${transfer.toName}.`,
        confirm_received: `Confirmed receipt from ${transfer.fromName}. Transfer settled!`,
        reject_payment: `Reopened payment from ${transfer.fromName} as pending.`,
      };
      onToast(toastMessages[action], action === 'reject_payment' ? 'info' : 'success');
    } catch {
      onToast('Network error while updating settlement status.', 'error');
    } finally {
      setPendingKey(null);
    }
  }

  async function handleCopyUpi(upiId: string, key: string) {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopiedUpiKey(key);
      onToast(`Copied UPI ID ${upiId}`, 'success');
      window.setTimeout(() => setCopiedUpiKey(null), 1800);
    } catch {
      onToast('Could not copy UPI ID.', 'error');
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-soft print-break-inside-avoid space-y-5">
      {/* Header */}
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
            Minimized from {analytics.rawPairwiseDebtCount} raw debts to {totalTransfers} optimal{' '}
            {totalTransfers === 1 ? 'transfer' : 'transfers'}
          </p>
        </div>

        {totalTransfers > 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-right">
            <div className="text-[11px] font-medium text-slate-500">Two-Party Verification</div>
            <div className="font-mono text-xs font-bold tabular-nums text-slate-900">
              {settledCount} Confirmed · {inReviewCount} In Review ·{' '}
              {Math.max(0, totalTransfers - settledCount - inReviewCount)} Pending
            </div>
          </div>
        ) : null}
      </div>

      {/* Per-User Receiving UPI ID Bar */}
      <form
        onSubmit={handleSaveUpi}
        className="no-print flex flex-col gap-3 rounded-2xl border border-indigo-100 bg-[#FFFBF5] p-3.5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-950 text-orange-400">
            <QrCode className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-indigo-950">
              Your Receiving UPI ID ({activeMember.name})
            </p>
            <p className="text-[11px] text-slate-500">
              Payers who owe you see a direct UPI payment link to this ID.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:w-auto w-full">
          <input
            type="text"
            value={upiInput}
            onChange={(e) => setUpiInput(e.target.value)}
            placeholder="e.g., rohan@oksbi"
            aria-label="Your receiving UPI ID"
            className="flex-1 sm:w-52 rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <button
            type="submit"
            disabled={savingUpi || !hasUpiChanged}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-950 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {savingUpi ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5 text-orange-400" />}
            Save UPI
          </button>
        </div>
      </form>

      {/* Transfers */}
      {totalTransfers === 0 ? (
        <div className="rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50/80 via-white to-indigo-50/60 p-6 text-center">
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
        <div className="space-y-3">
          {analytics.settlements.map((transfer) => {
            const isUpdating = pendingKey === transfer.key;
            const fromColor = memberColorMap.get(transfer.fromMemberId) ?? '#F97316';
            const toColor = memberColorMap.get(transfer.toMemberId) ?? '#0D9488';

            const isDebtor = activeMember.memberId === transfer.fromMemberId;
            const isCreditor = activeMember.memberId === transfer.toMemberId;
            const isSettled = transfer.status === 'settled';
            const isInReview = transfer.status === 'in_review';

            const amountMajor = fromMinorUnits(transfer.amountMinor, trip.baseCurrency);
            const upiLink = buildUpiDeepLink({
              payeeName: transfer.toName,
              amountMajor,
              currency: trip.baseCurrency,
              note: `${trip.name} settlement`,
              payeeUpiId: transfer.toUpiId,
            });

            return (
              <div
                key={transfer.key}
                className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-colors lg:flex-row lg:items-center ${
                  isSettled
                    ? 'border-teal-200 bg-teal-50/40'
                    : isInReview
                      ? 'border-amber-200 bg-amber-50/40'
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
                        isSettled ? 'text-slate-500 line-through' : 'text-slate-900'
                      }`}
                    >
                      {transfer.fromName}
                      {isDebtor ? ' (You)' : ''}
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
                        isSettled ? 'text-slate-500 line-through' : 'text-slate-900'
                      }`}
                    >
                      {transfer.toName}
                      {isCreditor ? ' (You)' : ''}
                    </span>
                  </div>

                  {/* Status Pill */}
                  {isSettled ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-2.5 py-0.5 text-[11px] font-bold text-teal-800">
                      <CheckCircle2 className="h-3 w-3" />
                      Confirmed &amp; Settled
                    </span>
                  ) : isInReview ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                      <Clock className="h-3 w-3" />
                      In Review · Awaiting {transfer.toName}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                      Pending
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5 lg:justify-end">
                  <div
                    className={`font-mono text-base font-extrabold tabular-nums ${
                      isSettled
                        ? 'text-teal-700'
                        : isInReview
                          ? 'text-amber-800'
                          : 'text-slate-950'
                    }`}
                  >
                    {formatMoney(transfer.amountMinor, trip.baseCurrency)}
                  </div>

                  {/* Role-Aware Action Controls */}
                  <div className="no-print flex flex-wrap items-center gap-2">
                    {transfer.status === 'pending' && isDebtor && (
                      <>
                        {trip.baseCurrency === 'INR' &&
                          (upiLink && transfer.toUpiId ? (
                            <div className="inline-flex items-center gap-1">
                              <a
                                href={upiLink}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
                              >
                                <Smartphone className="h-3.5 w-3.5" />
                                Pay via UPI
                              </a>
                              <button
                                type="button"
                                onClick={() => handleCopyUpi(transfer.toUpiId!, transfer.key)}
                                title={`Copy ${transfer.toName}'s UPI ID (${transfer.toUpiId})`}
                                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[11px] text-slate-600 hover:bg-slate-50"
                              >
                                {copiedUpiKey === transfer.key ? (
                                  <Check className="h-3 w-3 text-teal-600" />
                                ) : (
                                  <Copy className="h-3 w-3" />
                                )}
                                {transfer.toUpiId}
                              </button>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-500">
                              <AlertCircle className="h-3 w-3 text-amber-500" />
                              {transfer.toName} hasn&apos;t set a UPI ID yet
                            </span>
                          ))}

                        <button
                          type="button"
                          disabled={Boolean(pendingKey)}
                          onClick={() => handleSettlementAction(transfer, 'mark_paid')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {isUpdating ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          Mark Paid (For Review)
                        </button>
                      </>
                    )}

                    {transfer.status === 'pending' && !isDebtor && (
                      <span className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-500">
                        {isCreditor
                          ? `Awaiting payment from ${transfer.fromName}`
                          : `Pending (${transfer.fromName} → ${transfer.toName})`}
                      </span>
                    )}

                    {isInReview && isCreditor && (
                      <>
                        <button
                          type="button"
                          disabled={Boolean(pendingKey)}
                          onClick={() => handleSettlementAction(transfer, 'confirm_received')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors disabled:opacity-60"
                        >
                          {isUpdating ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          Confirm Received
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(pendingKey)}
                          onClick={() => handleSettlementAction(transfer, 'reject_payment')}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors disabled:opacity-60"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Not Received
                        </button>
                      </>
                    )}

                    {isInReview && isDebtor && (
                      <button
                        type="button"
                        disabled={Boolean(pendingKey)}
                        onClick={() => handleSettlementAction(transfer, 'undo_mark_paid')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50 transition-colors disabled:opacity-60"
                      >
                        {isUpdating ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <RotateCcw className="h-3.5 w-3.5" />
                        )}
                        Undo Review
                      </button>
                    )}

                    {isInReview && !isDebtor && !isCreditor && (
                      <span className="rounded-xl border border-amber-200 bg-white px-3 py-1.5 text-xs font-medium text-amber-800">
                        Awaiting {transfer.toName}&apos;s review
                      </span>
                    )}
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
