'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  BedDouble,
  Calendar,
  Car,
  Compass,
  Lock,
  Pencil,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { CURRENCY_META, formatMoney } from '@/lib/currencies';
import { formatDisplayDate, getTripDayInfo } from '@/lib/export';
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_META,
  type ExpenseCategory,
  type ExpenseItem,
  type TripAnalytics,
  type TripHydratedPayload,
  type TripMember,
  type TripRecord,
} from '@/types/trip';
import { QuickExpenseModal } from './QuickExpenseModal';
import { getMemberInitials, readHydratedResponse } from './shared';

export interface ExpensesTabProps {
  trip: TripRecord;
  expenses: ExpenseItem[];
  analytics: TripAnalytics;
  activeMember: TripMember;
  onTripUpdated: (payload: TripHydratedPayload) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  openQuickAddSignal?: number;
}

const CATEGORY_ICONS: Record<ExpenseCategory, React.ComponentType<{ className?: string }>> = {
  stay: BedDouble,
  food: Utensils,
  transport: Car,
  activities: Compass,
  shopping: ShoppingBag,
  other: Tag,
};

const SPLIT_TYPE_BADGE: Record<ExpenseItem['splitType'], string> = {
  equal: 'Equal Split',
  exact: 'Exact Split',
  shares: 'Shares Split',
};

export function ExpensesTab({
  trip,
  expenses,
  analytics,
  activeMember,
  onTripUpdated,
  onToast,
  openQuickAddSignal,
}: ExpensesTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | 'all'>('all');
  const [onlyFixed, setOnlyFixed] = useState(false);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const lastSignalRef = useRef<number>(0);

  useEffect(() => {
    if (
      openQuickAddSignal !== undefined &&
      openQuickAddSignal > 0 &&
      openQuickAddSignal !== lastSignalRef.current
    ) {
      lastSignalRef.current = openQuickAddSignal;
      if (trip.status === 'closed') {
        onToast('Trip is closed. Reopen the trip to log new expenses.', 'info');
        return;
      }
      setEditingExpense(null);
      setIsModalOpen(true);
    }
  }, [openQuickAddSignal, trip.status, onToast]);

  const isClosed = trip.status === 'closed';
  const isAdmin = activeMember.role === 'admin';

  const memberMap = useMemo(
    () => new Map(trip.members.map((m) => [m.memberId, m])),
    [trip.members]
  );

  const categoryCounts = useMemo(() => {
    const counts = new Map<ExpenseCategory, number>();
    for (const cat of EXPENSE_CATEGORIES) counts.set(cat, 0);
    for (const exp of expenses) {
      counts.set(exp.category, (counts.get(exp.category) ?? 0) + 1);
    }
    return counts;
  }, [expenses]);

  const costBreakdown = useMemo(() => {
    let fixedMinor = 0;
    let variableMinor = 0;
    for (const exp of expenses) {
      if (exp.isFixedCost) fixedMinor += exp.amountMinor;
      else variableMinor += exp.amountMinor;
    }
    return { fixedMinor, variableMinor };
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = expenses.filter((exp) => {
      if (selectedCategory !== 'all' && exp.category !== selectedCategory) return false;
      if (onlyFixed && !exp.isFixedCost) return false;
      if (q) {
        const titleMatch = exp.title.toLowerCase().includes(q);
        const notesMatch = exp.notes?.toLowerCase().includes(q) ?? false;
        const payerName = memberMap.get(exp.paidByMemberId)?.name.toLowerCase() ?? '';
        if (!titleMatch && !notesMatch && !payerName.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      const dateCmp = a.expenseDate.localeCompare(b.expenseDate);
      const timeCmp = a.createdAt.localeCompare(b.createdAt);
      const cmp = dateCmp !== 0 ? dateCmp : timeCmp;
      return sortOrder === 'asc' ? cmp : -cmp;
    });
  }, [expenses, searchQuery, selectedCategory, onlyFixed, sortOrder, memberMap]);

  const fixedFiltered = useMemo(
    () => filteredExpenses.filter((e) => e.isFixedCost),
    [filteredExpenses]
  );

  const dailyGrouped = useMemo(() => {
    const variable = filteredExpenses.filter((e) => !e.isFixedCost);
    const groups: Array<{
      date: string;
      dayLabel: string;
      displayDate: string;
      subtotalMinor: number;
      items: ExpenseItem[];
    }> = [];
    const indexMap = new Map<string, number>();

    for (const exp of variable) {
      const key = exp.expenseDate.slice(0, 10);
      const existingIdx = indexMap.get(key);
      if (existingIdx !== undefined) {
        groups[existingIdx].items.push(exp);
        groups[existingIdx].subtotalMinor += exp.amountMinor;
      } else {
        const dayInfo = getTripDayInfo(key, trip.startDate);
        indexMap.set(key, groups.length);
        groups.push({
          date: key,
          dayLabel: dayInfo.label,
          displayDate: formatDisplayDate(key),
          subtotalMinor: exp.amountMinor,
          items: [exp],
        });
      }
    }

    return groups;
  }, [filteredExpenses, trip.startDate]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || selectedCategory !== 'all' || onlyFixed;

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setOnlyFixed(false);
  };

  const openCreateModal = () => {
    if (isClosed) {
      onToast('Trip is closed. Reopen the trip to log new expenses.', 'info');
      return;
    }
    setEditingExpense(null);
    setIsModalOpen(true);
  };

  const openEditModal = (exp: ExpenseItem) => {
    setConfirmDeleteId(null);
    setEditingExpense(exp);
    setIsModalOpen(true);
  };

  const handleDeleteExpense = async (exp: ExpenseItem) => {
    if (isClosed) return;
    setDeletingId(exp.expenseId);
    try {
      const res = await fetch(
        `/api/trips/${encodeURIComponent(trip.tripId)}/expenses/${encodeURIComponent(
          exp.expenseId
        )}?actorMemberId=${encodeURIComponent(activeMember.memberId)}`,
        {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ actorMemberId: activeMember.memberId }),
        }
      );

      const hydrated = await readHydratedResponse(res, 'Failed to delete expense.');
      onTripUpdated(hydrated);
      onToast(`Deleted "${exp.title}"`, 'success');
      setConfirmDeleteId(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to delete expense.';
      onToast(msg, 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const renderExpenseCard = (exp: ExpenseItem) => {
    const catMeta = EXPENSE_CATEGORY_META[exp.category] ?? EXPENSE_CATEGORY_META.other;
    const CatIcon = CATEGORY_ICONS[exp.category] ?? Tag;
    const payer = memberMap.get(exp.paidByMemberId);
    const dayInfo = getTripDayInfo(exp.expenseDate, trip.startDate);
    const canModify = !isClosed && (isAdmin || exp.createdByMemberId === activeMember.memberId);
    const isConfirmingDelete = confirmDeleteId === exp.expenseId;
    const isDeleting = deletingId === exp.expenseId;

    const disabledReason = isClosed
      ? 'Trip is closed — reopen trip to edit or delete expenses'
      : !canModify
        ? 'Only the expense creator or Trip Admin can modify this expense'
        : undefined;

    const hasOriginalFx =
      Boolean(exp.originalCurrency) &&
      exp.originalCurrency !== trip.baseCurrency &&
      Boolean(exp.originalAmountMinor);

    return (
      <article
        key={exp.expenseId}
        className={`rounded-2xl border bg-white p-4 shadow-soft transition-all ${
          exp.isFixedCost
            ? 'border-orange-200/90 hover:border-orange-300'
            : 'border-slate-200/90 hover:border-slate-300'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          {/* Left: Icon, Title, Badges */}
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${catMeta.bgClass}`}
              aria-hidden="true"
            >
              <CatIcon className="h-5 w-5" />
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm sm:text-base font-bold text-slate-900 break-words">
                  {exp.title}
                </h4>

                {exp.isFixedCost && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-orange-800">
                    <Sparkles className="h-3 w-3 text-orange-600" />
                    Fixed / Upfront
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700">
                  <Calendar className="h-3 w-3" />
                  {dayInfo.label}
                </span>

                <span className="text-slate-400">{formatDisplayDate(exp.expenseDate)}</span>

                <span
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${catMeta.bgClass}`}
                >
                  {catMeta.label}
                </span>

                <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  {SPLIT_TYPE_BADGE[exp.splitType]}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Amount + Edit/Delete Actions */}
          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
            <div className="text-left sm:text-right">
              <div className="font-mono tabular-nums text-base sm:text-lg font-extrabold text-slate-900">
                {formatMoney(exp.amountMinor, trip.baseCurrency)}
              </div>
              {hasOriginalFx && exp.originalCurrency && exp.originalAmountMinor && (
                <div className="font-mono tabular-nums text-[11px] font-medium text-slate-500">
                  {formatMoney(exp.originalAmountMinor, exp.originalCurrency)} ({exp.originalCurrency}
                  {exp.fxRateToBase ? ` @ ${exp.fxRateToBase}` : ''})
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {isConfirmingDelete ? (
                <div className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 p-1">
                  <button
                    type="button"
                    disabled={isDeleting || isClosed}
                    onClick={() => handleDeleteExpense(exp)}
                    className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    {isDeleting ? 'Deleting...' : 'Delete'}
                  </button>
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => setConfirmDeleteId(null)}
                    className="rounded-lg bg-white px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => openEditModal(exp)}
                    disabled={!canModify}
                    title={disabledReason ?? 'Edit expense'}
                    aria-label={`Edit ${exp.title}`}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(exp.expenseId)}
                    disabled={!canModify}
                    title={disabledReason ?? 'Delete expense'}
                    aria-label={`Delete ${exp.title}`}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Delete</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Paid By & Participants Footer */}
        <div className="mt-3.5 border-t border-slate-100 pt-3 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs">
              <span className="text-slate-500 font-medium">Paid by</span>
              <span
                className="flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-white"
                style={{ backgroundColor: payer?.avatarColor || '#4F46E5' }}
                aria-hidden="true"
              >
                {getMemberInitials(payer?.name ?? '?')}
              </span>
              <span className="font-semibold text-slate-800">
                {payer?.name ?? exp.paidByMemberId}
                {payer?.memberId === activeMember.memberId ? ' (You)' : ''}
              </span>
            </div>

            <span className="text-[11px] font-medium text-slate-400">
              Split among {exp.splits.length} {exp.splits.length === 1 ? 'person' : 'people'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {exp.splits.map((split) => {
              const participant = memberMap.get(split.memberId);
              return (
                <div
                  key={split.memberId}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs ${
                    split.isAdminOverride
                      ? 'border-indigo-200 bg-indigo-50/80 text-indigo-950'
                      : 'border-slate-200/80 bg-white text-slate-700'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: participant?.avatarColor || '#4F46E5' }}
                    aria-hidden="true"
                  />
                  <span className="font-semibold">
                    {participant?.name ?? split.memberId}
                  </span>
                  <span className="font-mono tabular-nums font-medium text-slate-500">
                    {formatMoney(split.amountMinor, trip.baseCurrency)}
                  </span>
                  {split.weight !== undefined && (
                    <span className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                      ×{split.weight}
                    </span>
                  )}
                  {split.isAdminOverride && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      <ShieldCheck className="h-2.5 w-2.5" />
                      Admin Override
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {exp.notes && exp.notes.trim().length > 0 && (
            <p className="text-xs text-slate-500 bg-slate-50/80 rounded-xl px-3 py-1.5 border border-slate-100">
              {exp.notes}
            </p>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header & KPI Strip */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-soft">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                Shared Expense Ledger
              </h2>
              {isClosed && (
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  <Lock className="h-3 w-3" />
                  Trip Closed (Read-Only)
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Track upfront bookings and day-by-day group expenses in{' '}
              <strong className="text-slate-700">
                {CURRENCY_META[trip.baseCurrency].name} ({trip.baseCurrency})
              </strong>
              .
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            disabled={isClosed}
            title={isClosed ? 'Reopen trip to add expenses' : 'Add a new shared expense'}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-saffron px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-brand-terracotta transition-colors disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
          >
            <Plus className="h-4 w-4" />
            + Add Expense
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-slate-100">
          <div className="rounded-2xl bg-brand-cream/80 border border-orange-100 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Total Spend
            </div>
            <div className="mt-0.5 font-mono tabular-nums text-base sm:text-lg font-extrabold text-slate-900">
              {formatMoney(analytics.totalTripCostMinor, trip.baseCurrency)}
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50/90 border border-slate-100 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Fixed / Upfront
            </div>
            <div className="mt-0.5 font-mono tabular-nums text-base sm:text-lg font-bold text-orange-700">
              {formatMoney(costBreakdown.fixedMinor, trip.baseCurrency)}
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50/90 border border-slate-100 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Daily / Variable
            </div>
            <div className="mt-0.5 font-mono tabular-nums text-base sm:text-lg font-bold text-indigo-700">
              {formatMoney(costBreakdown.variableMinor, trip.baseCurrency)}
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50/90 border border-slate-100 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Avg / Active Person
            </div>
            <div className="mt-0.5 font-mono tabular-nums text-base sm:text-lg font-bold text-teal-700">
              {formatMoney(analytics.perPersonAverageMinor, trip.baseCurrency)}
            </div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-soft space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search expenses by title, payer, or notes..."
              aria-label="Search expenses"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-9 pr-8 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setOnlyFixed((prev) => !prev)}
              aria-pressed={onlyFixed}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                onlyFixed
                  ? 'border-orange-300 bg-orange-50 text-orange-800 shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Sparkles
                className={`h-3.5 w-3.5 ${onlyFixed ? 'text-orange-600' : 'text-slate-400'}`}
              />
              Fixed Costs Only
            </button>

            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
              title="Toggle chronological order"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
              {sortOrder === 'asc' ? 'Day 1 → End' : 'Latest First'}
            </button>
          </div>
        </div>

        {/* Category Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
              selectedCategory === 'all'
                ? 'border-brand-indigo bg-brand-indigo text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            All ({expenses.length})
          </button>

          {EXPENSE_CATEGORIES.map((cat) => {
            const meta = EXPENSE_CATEGORY_META[cat];
            const Icon = CATEGORY_ICONS[cat];
            const count = categoryCounts.get(cat) ?? 0;
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(active ? 'all' : cat)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                  active
                    ? `${meta.bgClass} ring-1 ring-indigo-500/20`
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {meta.label}
                <span className="opacity-70">({count})</span>
              </button>
            );
          })}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Expense List or Empty States */}
      {expenses.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white/80 p-10 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-brand-saffron border border-orange-100">
            <Receipt className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">No expenses logged yet</h3>
          <p className="mx-auto max-w-md text-sm text-slate-500">
            Log upfront bookings like hotels and trains, or add meals and cab rides on the go.
            Balances and simplified settlements update automatically.
          </p>
          {!isClosed && (
            <div className="pt-1">
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 rounded-2xl bg-brand-indigo px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-950 transition-colors"
              >
                <Plus className="h-4 w-4" />
                Add First Expense
              </button>
            </div>
          )}
        </div>
      ) : filteredExpenses.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white/80 p-8 text-center space-y-3">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <Search className="h-5 w-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">No matching expenses</h3>
          <p className="text-sm text-slate-500">
            Try clearing your search query or switching category / fixed-cost filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Fixed / Upfront Bookings Section */}
          {fixedFiltered.length > 0 && (
            <section aria-label="Fixed and upfront bookings" className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-orange-100 text-orange-700">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                  <h3 className="text-sm font-extrabold uppercase tracking-wide text-slate-800">
                    Fixed &amp; Upfront Bookings ({fixedFiltered.length})
                  </h3>
                </div>
                <span className="font-mono tabular-nums text-xs font-bold text-orange-700">
                  {formatMoney(
                    fixedFiltered.reduce((sum, item) => sum + item.amountMinor, 0),
                    trip.baseCurrency
                  )}
                </span>
              </div>

              <div className="space-y-3">{fixedFiltered.map(renderExpenseCard)}</div>
            </section>
          )}

          {/* Chronological Day-by-Day Variable Expenses */}
          {dailyGrouped.length > 0 && (
            <section aria-label="Chronological trip expenses" className="space-y-4">
              {fixedFiltered.length > 0 && (
                <div className="flex items-center justify-between gap-2 px-1 pt-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                      <Calendar className="h-3.5 w-3.5" />
                    </span>
                    <h3 className="text-sm font-extrabold uppercase tracking-wide text-slate-800">
                      Trip Timeline Expenses
                    </h3>
                  </div>
                </div>
              )}

              {dailyGrouped.map((group) => (
                <div key={group.date} className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-100/90 px-3.5 py-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-brand-indigo px-2 py-0.5 text-xs font-bold text-white">
                        {group.dayLabel}
                      </span>
                      <span className="text-xs font-semibold text-slate-600">
                        {group.displayDate}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums text-xs font-bold text-slate-700">
                      {formatMoney(group.subtotalMinor, trip.baseCurrency)}
                    </span>
                  </div>

                  <div className="space-y-3">{group.items.map(renderExpenseCard)}</div>
                </div>
              ))}
            </section>
          )}
        </div>
      )}

      {/* Quick Add / Edit Expense Modal */}
      <QuickExpenseModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingExpense(null);
        }}
        trip={trip}
        activeMember={activeMember}
        editingExpense={editingExpense}
        onSaved={(payload) => onTripUpdated(payload)}
        onToast={onToast}
      />
    </div>
  );
}

export default ExpensesTab;
