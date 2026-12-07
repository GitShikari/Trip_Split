'use client';

import React, { useMemo } from 'react';
import { Crown, UserCheck, UserMinus } from 'lucide-react';
import { formatMoney } from '@/lib/currencies';
import { getTripDayInfo } from '@/lib/export';
import type { MemberBalanceSummary, SupportedCurrency } from '@/types/trip';
import { getMemberInitials } from './shared';

export interface LiveBalancesBarProps {
  balances: MemberBalanceSummary[];
  currency: SupportedCurrency;
  activeMemberId: string;
  tripStartDate?: string;
}

export function LiveBalancesBar({
  balances,
  currency,
  activeMemberId,
  tripStartDate,
}: LiveBalancesBarProps) {
  const baselineStart = useMemo(() => {
    if (tripStartDate) return tripStartDate.slice(0, 10);
    return balances.reduce((earliest, item) => {
      const joined = item.joinedAt?.slice(0, 10);
      if (!joined) return earliest;
      return !earliest || joined < earliest ? joined : earliest;
    }, '');
  }, [balances, tripStartDate]);

  if (!balances || balances.length === 0) {
    return null;
  }

  return (
    <section aria-label="Live member balances" className="w-full">
      <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar md:grid md:grid-cols-2 lg:grid-cols-4 md:overflow-visible md:pb-0">
        {balances.map((b) => {
          const isYou = b.memberId === activeMemberId;
          const isOwed = b.netMinor > 0;
          const isOwes = b.netMinor < 0;

          const joinInfo =
            baselineStart && b.joinedAt
              ? getTripDayInfo(b.joinedAt, baselineStart)
              : { dayNumber: 1, label: 'Day 1' };

          const leftInfo =
            baselineStart && b.leftAt
              ? getTripDayInfo(b.leftAt, baselineStart)
              : null;

          const netColorClass = isOwed
            ? 'text-emerald-600'
            : isOwes
              ? 'text-rose-600'
              : 'text-slate-600';

          const statusPill = isOwed
            ? { label: 'Owed', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
            : isOwes
              ? { label: 'Owes', className: 'bg-rose-50 text-rose-700 border-rose-200' }
              : { label: 'Settled', className: 'bg-slate-100 text-slate-600 border-slate-200' };

          return (
            <div
              key={b.memberId}
              className={`min-w-[236px] shrink-0 snap-start md:min-w-0 rounded-2xl border p-3.5 transition-all shadow-soft ${
                isYou
                  ? 'bg-white border-indigo-300 ring-2 ring-indigo-500/15'
                  : b.isActive
                    ? 'bg-white border-slate-200/90 hover:border-slate-300'
                    : 'bg-slate-50/90 border-slate-200/80'
              }`}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="h-9 w-9 shrink-0 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-sm ring-2 ring-white"
                    style={{ backgroundColor: b.avatarColor || '#4F46E5' }}
                    aria-hidden="true"
                  >
                    {getMemberInitials(b.memberName)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-semibold text-sm text-slate-900 truncate">
                        {b.memberName}
                      </span>
                      {isYou && (
                        <span className="inline-flex items-center rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                          (You)
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex items-center gap-1 flex-wrap">
                      {b.role === 'admin' && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                          <Crown className="h-2.5 w-2.5" />
                          Admin
                        </span>
                      )}

                      {!b.isActive || b.leftAt ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                          <UserMinus className="h-2.5 w-2.5" />
                          {leftInfo ? `Left ${leftInfo.label}` : 'Inactive'}
                        </span>
                      ) : b.role !== 'admin' || joinInfo.dayNumber > 1 ? (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                            joinInfo.dayNumber > 1
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : 'border-slate-200 bg-slate-100 text-slate-600'
                          }`}
                        >
                          <UserCheck className="h-2.5 w-2.5" />
                          Joined {joinInfo.label}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                <span
                  className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusPill.className}`}
                >
                  {statusPill.label}
                </span>
              </div>

              <div className="mt-3 flex items-baseline justify-between gap-2 border-t border-slate-100 pt-2.5">
                <span className={`font-mono tabular-nums text-lg font-bold tracking-tight ${netColorClass}`}>
                  {formatMoney(b.netMinor, currency, { showSign: true })}
                </span>
                <span className="text-[11px] font-medium text-slate-400">Net balance</span>
              </div>

              <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                <span className="truncate">
                  Paid{' '}
                  <strong className="font-mono tabular-nums font-semibold text-slate-700">
                    {formatMoney(b.paidMinor, currency)}
                  </strong>
                </span>
                <span className="text-slate-300" aria-hidden="true">
                  •
                </span>
                <span className="truncate text-right">
                  Consumed{' '}
                  <strong className="font-mono tabular-nums font-semibold text-slate-700">
                    {formatMoney(b.consumedMinor, currency)}
                  </strong>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default LiveBalancesBar;
