'use client';

import React from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  type TooltipProps,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import { PieChart as PieChartIcon, TrendingUp, Users, BarChart3 } from 'lucide-react';
import {
  EXPENSE_CATEGORY_META,
  type CategoryBreakdownItem,
  type DayWiseSpendItem,
  type MemberBalanceSummary,
  type SupportedCurrency,
  type TripAnalytics,
} from '@/types/trip';
import { formatMoney } from '@/lib/currencies';
import { formatDisplayDate } from '@/lib/export';

export interface SpendingChartsProps {
  analytics: TripAnalytics;
  currency: SupportedCurrency;
}

function formatPercentage(value: number): string {
  if (!Number.isFinite(value)) return '0%';
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
}

function truncateLabel(name: string, maxLen = 12): string {
  if (name.length <= maxLen) return name;
  return `${name.slice(0, maxLen - 1)}…`;
}

/**
 * Renders Category Donut, Day-Wise Trend Area Chart, and Paid-vs-Consumed
 * Member Comparison Chart + Table.
 */
export function SpendingCharts({ analytics, currency }: SpendingChartsProps) {
  if (analytics.totalTripCostMinor === 0) {
    return (
      <section className="rounded-2xl border border-slate-200/90 bg-white p-8 text-center shadow-soft print-break-inside-avoid">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <BarChart3 className="h-6 w-6" />
        </div>
        <h3 className="text-base font-bold text-slate-900">No Spending Recorded Yet</h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
          Add your first shared expense in the Expenses tab to unlock category breakdowns,
          daily spend trends, and member paid-vs-consumed analytics.
        </p>
      </section>
    );
  }

  const activeCategories = analytics.categoryBreakdown.filter((item) => item.amountMinor > 0);
  const memberChartData = analytics.memberBalances.map((m) => ({
    ...m,
    shortName: truncateLabel(m.memberName, 11),
  }));

  const renderCategoryTooltip = ({ active, payload }: TooltipProps<number, string>) => {
    if (!active || !payload || payload.length === 0) return null;
    const item = payload[0]?.payload as CategoryBreakdownItem | undefined;
    if (!item) return null;
    const meta = EXPENSE_CATEGORY_META[item.category];
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-elevated">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: meta?.color ?? item.color }}
          />
          <span>{meta?.label ?? item.label}</span>
        </div>
        <div className="mt-1 font-mono text-sm font-bold tabular-nums text-slate-900">
          {formatMoney(item.amountMinor, currency)}
        </div>
        <div className="mt-0.5 text-slate-500">
          {formatPercentage(item.percentage)} · {item.count}{' '}
          {item.count === 1 ? 'expense' : 'expenses'}
        </div>
      </div>
    );
  };

  const renderDayTooltip = ({ active, payload }: TooltipProps<number, string>) => {
    if (!active || !payload || payload.length === 0) return null;
    const item = payload[0]?.payload as DayWiseSpendItem | undefined;
    if (!item) return null;
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-elevated">
        <div className="font-semibold text-slate-900">
          {item.dayLabel}
          {item.date ? (
            <span className="ml-1.5 font-normal text-slate-500">
              ({formatDisplayDate(item.date)})
            </span>
          ) : null}
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-4">
          <span className="text-slate-500">Daily Spend</span>
          <span className="font-mono font-semibold tabular-nums text-orange-600">
            {formatMoney(item.amountMinor, currency)}
          </span>
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-4">
          <span className="text-slate-500">Cumulative</span>
          <span className="font-mono font-semibold tabular-nums text-indigo-700">
            {formatMoney(item.cumulativeMinor, currency)}
          </span>
        </div>
        <div className="mt-1 border-t border-slate-100 pt-1 text-[11px] text-slate-400">
          {item.count} {item.count === 1 ? 'expense' : 'expenses'}
        </div>
      </div>
    );
  };

  const renderMemberTooltip = ({ active, payload }: TooltipProps<number, string>) => {
    if (!active || !payload || payload.length === 0) return null;
    const item = payload[0]?.payload as (MemberBalanceSummary & { shortName: string }) | undefined;
    if (!item) return null;
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-elevated">
        <div className="font-semibold text-slate-900">{item.memberName}</div>
        <div className="mt-1.5 space-y-1">
          <div className="flex items-center justify-between gap-5">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="h-2 w-2 rounded-full bg-[#4F46E5]" />
              Paid
            </span>
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              {formatMoney(item.paidMinor, currency)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-5">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="h-2 w-2 rounded-full bg-[#F97316]" />
              Consumed
            </span>
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              {formatMoney(item.consumedMinor, currency)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-5 border-t border-slate-100 pt-1">
            <span className="text-slate-500">Net Balance</span>
            <span
              className={`font-mono font-bold tabular-nums ${
                item.netMinor > 0
                  ? 'text-teal-700'
                  : item.netMinor < 0
                    ? 'text-rose-600'
                    : 'text-slate-500'
              }`}
            >
              {formatMoney(item.netMinor, currency, { showSign: true })}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Card A: Category-Wise Breakdown */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-soft print-break-inside-avoid">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <PieChartIcon className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Category-Wise Breakdown</h3>
                <p className="text-xs text-slate-500">Share of total trip spend</p>
              </div>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-slate-700">
              {formatMoney(analytics.totalTripCostMinor, currency)}
            </span>
          </div>

          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
            <div className="relative h-56 sm:col-span-6">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={activeCategories}
                    dataKey="amountMinor"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={54}
                    outerRadius={84}
                    paddingAngle={activeCategories.length > 1 ? 3 : 0}
                    strokeWidth={0}
                  >
                    {activeCategories.map((entry) => {
                      const metaColor = EXPENSE_CATEGORY_META[entry.category]?.color ?? entry.color;
                      return <Cell key={entry.category} fill={metaColor} />;
                    })}
                  </Pie>
                  <Tooltip content={renderCategoryTooltip} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Total
                </span>
                <span className="font-mono text-xs font-bold tabular-nums text-slate-900">
                  {formatMoney(analytics.totalTripCostMinor, currency, { compact: true })}
                </span>
              </div>
            </div>

            <div className="space-y-2.5 sm:col-span-6">
              {activeCategories.map((item) => {
                const meta = EXPENSE_CATEGORY_META[item.category];
                const color = meta?.color ?? item.color;
                return (
                  <div
                    key={item.category}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-slate-800">
                          {meta?.label ?? item.label}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {item.count} {item.count === 1 ? 'item' : 'items'}
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-mono text-xs font-bold tabular-nums text-slate-900">
                        {formatMoney(item.amountMinor, currency)}
                      </div>
                      <div className="font-mono text-[11px] tabular-nums text-slate-500">
                        {formatPercentage(item.percentage)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Card B: Day-Wise Spending Trend */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-soft print-break-inside-avoid">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                <TrendingUp className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Day-Wise Spending Trend</h3>
                <p className="text-xs text-slate-500">Daily spend &amp; cumulative curve</p>
              </div>
            </div>
            <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700">
              {analytics.dayWiseTrend.length}{' '}
              {analytics.dayWiseTrend.length === 1 ? 'day' : 'days'}
            </span>
          </div>

          {analytics.dayWiseTrend.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-sm text-slate-400">
              No daily expense dates available.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={analytics.dayWiseTrend}
                  margin={{ top: 10, right: 12, left: 4, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="dailySpendFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F97316" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#F97316" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="dayLabel"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={64}
                    tickFormatter={(val: number) => formatMoney(val, currency, { compact: true })}
                  />
                  <Tooltip content={renderDayTooltip} />
                  <Area
                    type="monotone"
                    dataKey="amountMinor"
                    name="Daily Spend"
                    stroke="#EA580C"
                    strokeWidth={2.5}
                    fill="url(#dailySpendFill)"
                    dot={{ r: 4, fill: '#EA580C', strokeWidth: 2, stroke: '#FFFFFF' }}
                    activeDot={{ r: 6, fill: '#4F46E5', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Card C: Paid vs. Actual Consumed */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-soft print-break-inside-avoid">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Users className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Paid vs. Actual Consumed</h3>
              <p className="text-xs text-slate-500">
                Out-of-pocket contributions compared against fair trip share
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="flex items-center gap-1.5 font-medium">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#4F46E5]" />
              Paid
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#F97316]" />
              Consumed
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="h-64 w-full xl:col-span-6">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={memberChartData}
                margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
                barGap={4}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="shortName"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  width={64}
                  tickFormatter={(val: number) => formatMoney(val, currency, { compact: true })}
                />
                <Tooltip content={renderMemberTooltip} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar
                  dataKey="paidMinor"
                  name="Paid"
                  fill="#4F46E5"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                />
                <Bar
                  dataKey="consumedMinor"
                  name="Consumed"
                  fill="#F97316"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Crisp tabular comparison table */}
          <div className="overflow-x-auto xl:col-span-6">
            <table className="w-full min-w-[420px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-3">Member</th>
                  <th className="px-3 py-2.5 text-right">Paid</th>
                  <th className="px-3 py-2.5 text-right">Consumed</th>
                  <th className="py-2.5 pl-3 text-right">Net Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analytics.memberBalances.map((member) => {
                  const netPositive = member.netMinor > 0;
                  const netNegative = member.netMinor < 0;
                  return (
                    <tr key={member.memberId} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-2">
                          <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                            style={{ backgroundColor: member.avatarColor || '#4F46E5' }}
                          >
                            {member.memberName.slice(0, 1).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-slate-900">
                              {member.memberName}
                            </div>
                            {!member.isActive ? (
                              <span className="text-[10px] font-medium text-amber-700">
                                Left trip
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-medium tabular-nums text-indigo-700">
                        {formatMoney(member.paidMinor, currency)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-medium tabular-nums text-orange-600">
                        {formatMoney(member.consumedMinor, currency)}
                      </td>
                      <td className="py-2.5 pl-3 text-right">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 font-mono font-bold tabular-nums ${
                            netPositive
                              ? 'bg-teal-50 text-teal-700'
                              : netNegative
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {member.netMinor === 0
                            ? formatMoney(0, currency)
                            : formatMoney(member.netMinor, currency, { showSign: true })}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

export default SpendingCharts;

