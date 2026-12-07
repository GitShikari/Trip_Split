'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  BedDouble,
  Calendar,
  Car,
  Check,
  Compass,
  Lock,
  Receipt,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  Utensils,
  X,
} from 'lucide-react';
import {
  CURRENCY_META,
  DEFAULT_FX_RATES_TO_INR,
  convertCurrencyMinor,
  formatMoney,
  fromMinorUnits,
  toMinorUnits,
} from '@/lib/currencies';
import { getTripDayInfo } from '@/lib/export';
import { computeSplits, isMemberEligibleForDate } from '@/lib/finance';
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_META,
  SPLIT_TYPES,
  SUPPORTED_CURRENCIES,
  type ExpenseCategory,
  type ExpenseItem,
  type SplitType,
  type SupportedCurrency,
  type TripHydratedPayload,
  type TripMember,
  type TripRecord,
} from '@/types/trip';
import {
  generateTripDays,
  getMemberInitials,
  readHydratedResponse,
} from './shared';

export interface QuickExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: TripRecord;
  activeMember: TripMember;
  editingExpense?: ExpenseItem | null;
  onSaved: (payload: TripHydratedPayload) => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const CATEGORY_ICONS: Record<ExpenseCategory, React.ComponentType<{ className?: string }>> = {
  stay: BedDouble,
  food: Utensils,
  transport: Car,
  activities: Compass,
  shopping: ShoppingBag,
  other: Tag,
};

const SPLIT_LABELS: Record<SplitType, { title: string; subtitle: string }> = {
  equal: { title: 'Equal', subtitle: 'Split evenly' },
  exact: { title: 'Exact', subtitle: 'Custom amounts' },
  shares: { title: 'Shares', subtitle: 'Weighted ratio' },
};

function isValidYmd(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function defaultForeignCurrency(base: SupportedCurrency): SupportedCurrency {
  return base === 'USD' ? 'EUR' : 'USD';
}

function computeDefaultFxRate(from: SupportedCurrency, to: SupportedCurrency): number {
  const raw = DEFAULT_FX_RATES_TO_INR[from] / DEFAULT_FX_RATES_TO_INR[to];
  return Number(raw.toFixed(4));
}

function tryToMinor(value: string, currency: SupportedCurrency): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const minor = toMinorUnits(trimmed, currency);
    return Number.isSafeInteger(minor) ? minor : null;
  } catch {
    return null;
  }
}

export function QuickExpenseModal({
  isOpen,
  onClose,
  trip,
  activeMember,
  editingExpense,
  onSaved,
  onToast,
}: QuickExpenseModalProps) {
  const isEditing = Boolean(editingExpense);
  const isClosed = trip.status === 'closed';
  const isAdmin = activeMember.role === 'admin';
  const baseMeta = CURRENCY_META[trip.baseCurrency];

  const [title, setTitle] = useState('');
  const [amountMajorStr, setAmountMajorStr] = useState('');
  const [useFx, setUseFx] = useState(false);
  const [originalCurrency, setOriginalCurrency] = useState<SupportedCurrency>(
    defaultForeignCurrency(trip.baseCurrency)
  );
  const [foreignAmountStr, setForeignAmountStr] = useState('');
  const [fxRateStr, setFxRateStr] = useState(
    String(computeDefaultFxRate(defaultForeignCurrency(trip.baseCurrency), trip.baseCurrency))
  );
  const [category, setCategory] = useState<ExpenseCategory>('food');
  const [expenseDate, setExpenseDate] = useState(trip.startDate);
  const [isFixedCost, setIsFixedCost] = useState(false);
  const [paidByMemberId, setPaidByMemberId] = useState(activeMember.memberId);
  const [splitType, setSplitType] = useState<SplitType>('equal');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [adminOverrideMemberIds, setAdminOverrideMemberIds] = useState<string[]>([]);
  const [exactInputs, setExactInputs] = useState<Record<string, string>>({});
  const [shareInputs, setShareInputs] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const tripDays = useMemo(
    () => generateTripDays(trip.startDate, trip.endDate),
    [trip.startDate, trip.endDate]
  );

  // Initialize modal form state when opened or switching between create / edit targets
  useEffect(() => {
    if (!isOpen) return;

    setSubmitError(null);
    setIsSubmitting(false);

    if (editingExpense) {
      const expDate = editingExpense.expenseDate.slice(0, 10);
      setTitle(editingExpense.title);
      setAmountMajorStr(String(fromMinorUnits(editingExpense.amountMinor, trip.baseCurrency)));
      setCategory(editingExpense.category);
      setExpenseDate(expDate);
      setIsFixedCost(Boolean(editingExpense.isFixedCost));
      setPaidByMemberId(editingExpense.paidByMemberId);
      setSplitType(editingExpense.splitType);
      setNotes(editingExpense.notes ?? '');

      const hasFx =
        Boolean(editingExpense.originalCurrency) &&
        editingExpense.originalCurrency !== trip.baseCurrency &&
        Boolean(editingExpense.originalAmountMinor);

      if (hasFx && editingExpense.originalCurrency && editingExpense.originalAmountMinor) {
        setUseFx(true);
        setOriginalCurrency(editingExpense.originalCurrency);
        setForeignAmountStr(
          String(fromMinorUnits(editingExpense.originalAmountMinor, editingExpense.originalCurrency))
        );
        setFxRateStr(
          String(
            editingExpense.fxRateToBase ??
              computeDefaultFxRate(editingExpense.originalCurrency, trip.baseCurrency)
          )
        );
      } else {
        const fallbackFxCurr = defaultForeignCurrency(trip.baseCurrency);
        setUseFx(false);
        setOriginalCurrency(fallbackFxCurr);
        setForeignAmountStr('');
        setFxRateStr(String(computeDefaultFxRate(fallbackFxCurr, trip.baseCurrency)));
      }

      const splitIds = editingExpense.splits.map((s) => s.memberId);
      const overrideIds = editingExpense.splits
        .filter((s) => s.isAdminOverride)
        .map((s) => s.memberId);

      const nextExact: Record<string, string> = {};
      const nextShares: Record<string, string> = {};
      for (const m of trip.members) {
        nextShares[m.memberId] = '1';
      }
      for (const s of editingExpense.splits) {
        nextExact[s.memberId] = String(fromMinorUnits(s.amountMinor, trip.baseCurrency));
        if (s.weight !== undefined) {
          nextShares[s.memberId] = String(s.weight);
        }
      }

      setSelectedMemberIds(splitIds);
      setAdminOverrideMemberIds(overrideIds);
      setExactInputs(nextExact);
      setShareInputs(nextShares);
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const initialDate =
      today >= trip.startDate.slice(0, 10) && today <= trip.endDate.slice(0, 10)
        ? today
        : trip.startDate.slice(0, 10);

    const fallbackFxCurr = defaultForeignCurrency(trip.baseCurrency);
    const defaultEligibleIds = trip.members
      .filter((m) => isMemberEligibleForDate(m, initialDate).eligible)
      .map((m) => m.memberId);

    const defaultShares: Record<string, string> = {};
    for (const m of trip.members) {
      defaultShares[m.memberId] = '1';
    }

    setTitle('');
    setAmountMajorStr('');
    setUseFx(false);
    setOriginalCurrency(fallbackFxCurr);
    setForeignAmountStr('');
    setFxRateStr(String(computeDefaultFxRate(fallbackFxCurr, trip.baseCurrency)));
    setCategory('food');
    setExpenseDate(initialDate);
    setIsFixedCost(false);
    setPaidByMemberId(activeMember.memberId);
    setSplitType('equal');
    setSelectedMemberIds(defaultEligibleIds);
    setAdminOverrideMemberIds([]);
    setExactInputs({});
    setShareInputs(defaultShares);
    setNotes('');
  }, [isOpen, editingExpense, trip, activeMember.memberId]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  const fxConversion = useMemo(() => {
    if (!useFx) {
      return { originalAmountMinor: null as number | null, rate: null as number | null, convertedMinor: 0 };
    }
    const origMinor = tryToMinor(foreignAmountStr, originalCurrency);
    const parsedRate = Number(fxRateStr);
    if (!origMinor || origMinor <= 0 || !Number.isFinite(parsedRate) || parsedRate <= 0) {
      return { originalAmountMinor: origMinor, rate: Number.isFinite(parsedRate) ? parsedRate : null, convertedMinor: 0 };
    }
    const { convertedMinor, rateUsed } = convertCurrencyMinor(
      origMinor,
      originalCurrency,
      trip.baseCurrency,
      parsedRate
    );
    return { originalAmountMinor: origMinor, rate: rateUsed, convertedMinor };
  }, [useFx, foreignAmountStr, originalCurrency, fxRateStr, trip.baseCurrency]);

  const effectiveAmountMinor = useMemo(() => {
    if (useFx) {
      return fxConversion.convertedMinor;
    }
    const directMinor = tryToMinor(amountMajorStr, trip.baseCurrency);
    return directMinor && directMinor > 0 ? directMinor : 0;
  }, [useFx, fxConversion.convertedMinor, amountMajorStr, trip.baseCurrency]);

  const handleToggleFx = () => {
    if (useFx) {
      if (fxConversion.convertedMinor > 0) {
        setAmountMajorStr(String(fromMinorUnits(fxConversion.convertedMinor, trip.baseCurrency)));
      }
      setUseFx(false);
    } else {
      setFxRateStr(String(computeDefaultFxRate(originalCurrency, trip.baseCurrency)));
      setUseFx(true);
    }
  };

  const handleForeignCurrencyChange = (nextCurrency: SupportedCurrency) => {
    setOriginalCurrency(nextCurrency);
    setFxRateStr(String(computeDefaultFxRate(nextCurrency, trip.baseCurrency)));
  };

  const handleExpenseDateChange = (nextDate: string) => {
    const prevDate = expenseDate;
    setExpenseDate(nextDate);

    if (!isValidYmd(nextDate)) return;

    const prevValid = isValidYmd(prevDate);
    const prevSelectedSet = new Set(selectedMemberIds);
    const prevOverrideSet = new Set(adminOverrideMemberIds);

    const nextSelected: string[] = [];
    const nextOverrides: string[] = [];

    for (const member of trip.members) {
      const wasEligible = prevValid ? isMemberEligibleForDate(member, prevDate).eligible : true;
      const nowEligible = isMemberEligibleForDate(member, nextDate).eligible;

      if (nowEligible) {
        if (!isEditing && !wasEligible) {
          // Auto-include members who become eligible on the newly selected date
          nextSelected.push(member.memberId);
        } else if (prevSelectedSet.has(member.memberId)) {
          nextSelected.push(member.memberId);
        }
      } else {
        // Ineligible on the new date: only keep if admin previously overrode this member
        if (isAdmin && prevOverrideSet.has(member.memberId)) {
          nextOverrides.push(member.memberId);
          if (prevSelectedSet.has(member.memberId)) {
            nextSelected.push(member.memberId);
          }
        }
      }
    }

    setSelectedMemberIds(nextSelected);
    setAdminOverrideMemberIds(nextOverrides);
  };

  const memberEligibilities = useMemo(() => {
    const validDate = isValidYmd(expenseDate) ? expenseDate : trip.startDate;
    return trip.members.map((member) => ({
      member,
      eligibility: isMemberEligibleForDate(member, validDate),
    }));
  }, [trip.members, expenseDate, trip.startDate]);

  const hasIneligibleMembers = memberEligibilities.some((item) => !item.eligibility.eligible);

  const orderedSelectedIds = useMemo(() => {
    const selectedSet = new Set(selectedMemberIds);
    return trip.members
      .filter((m) => selectedSet.has(m.memberId))
      .map((m) => m.memberId);
  }, [trip.members, selectedMemberIds]);

  const activeOverrideIds = useMemo(() => {
    if (!isAdmin) return [];
    const selectedSet = new Set(orderedSelectedIds);
    const eligibleMap = new Map(
      memberEligibilities.map((item) => [item.member.memberId, item.eligibility.eligible])
    );
    return adminOverrideMemberIds.filter(
      (id) => selectedSet.has(id) && eligibleMap.get(id) === false
    );
  }, [isAdmin, orderedSelectedIds, memberEligibilities, adminOverrideMemberIds]);

  const toggleEligibleMember = (memberId: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  };

  const toggleAdminOverride = (memberId: string) => {
    if (!isAdmin) return;
    const isCurrentlyOverridden =
      adminOverrideMemberIds.includes(memberId) && selectedMemberIds.includes(memberId);

    if (isCurrentlyOverridden) {
      setAdminOverrideMemberIds((prev) => prev.filter((id) => id !== memberId));
      setSelectedMemberIds((prev) => prev.filter((id) => id !== memberId));
    } else {
      setAdminOverrideMemberIds((prev) =>
        prev.includes(memberId) ? prev : [...prev, memberId]
      );
      setSelectedMemberIds((prev) => (prev.includes(memberId) ? prev : [...prev, memberId]));
    }
  };

  const exactComputation = useMemo(() => {
    let invalid = false;
    let allocatedMinor = 0;
    const entries: { memberId: string; amountMinor: number }[] = [];

    for (const memberId of orderedSelectedIds) {
      const raw = (exactInputs[memberId] ?? '').trim();
      if (!raw) {
        entries.push({ memberId, amountMinor: 0 });
        continue;
      }
      const parsed = tryToMinor(raw, trip.baseCurrency);
      if (parsed === null || parsed < 0) {
        invalid = true;
        entries.push({ memberId, amountMinor: 0 });
      } else {
        allocatedMinor += parsed;
        entries.push({ memberId, amountMinor: parsed });
      }
    }

    return {
      invalid,
      allocatedMinor,
      remainingMinor: effectiveAmountMinor - allocatedMinor,
      entries,
    };
  }, [orderedSelectedIds, exactInputs, trip.baseCurrency, effectiveAmountMinor]);

  const shareComputation = useMemo(() => {
    let invalid = false;
    const entries: { memberId: string; weight: number }[] = [];

    for (const memberId of orderedSelectedIds) {
      const parsed = Number(shareInputs[memberId] ?? '1');
      if (!Number.isFinite(parsed) || parsed <= 0) {
        invalid = true;
        entries.push({ memberId, weight: 0 });
      } else {
        entries.push({ memberId, weight: parsed });
      }
    }

    return { invalid, entries };
  }, [orderedSelectedIds, shareInputs]);

  const handleAutoFillExactEqual = () => {
    if (effectiveAmountMinor <= 0 || orderedSelectedIds.length === 0) return;
    const equalSplits = computeSplits({
      amountMinor: effectiveAmountMinor,
      splitType: 'equal',
      participantMemberIds: orderedSelectedIds,
      orderedTripMembers: trip.members,
      adminOverrideMemberIds: activeOverrideIds,
    });
    const nextExact = { ...exactInputs };
    for (const split of equalSplits) {
      nextExact[split.memberId] = String(fromMinorUnits(split.amountMinor, trip.baseCurrency));
    }
    setExactInputs(nextExact);
  };

  const adjustShareWeight = (memberId: string, delta: number) => {
    const current = Number(shareInputs[memberId] ?? '1');
    const safeCurrent = Number.isFinite(current) && current > 0 ? current : 1;
    const next = Math.max(0.5, Number((safeCurrent + delta).toFixed(2)));
    setShareInputs((prev) => ({ ...prev, [memberId]: String(next) }));
  };

  const liveSplitPreview = useMemo(() => {
    if (effectiveAmountMinor <= 0) {
      return { splits: [], error: 'Enter a positive expense amount to preview splits.' };
    }
    if (orderedSelectedIds.length === 0) {
      return { splits: [], error: 'Select at least one participant.' };
    }
    if (splitType === 'exact') {
      if (exactComputation.invalid) {
        return { splits: [], error: 'Exact split amounts must be non-negative numbers.' };
      }
      if (exactComputation.remainingMinor !== 0) {
        return {
          splits: [],
          error: `Remaining to allocate: ${formatMoney(
            exactComputation.remainingMinor,
            trip.baseCurrency,
            { showSign: true }
          )}`,
        };
      }
    }
    if (splitType === 'shares' && shareComputation.invalid) {
      return { splits: [], error: 'All share weights must be positive numbers.' };
    }

    try {
      const splits = computeSplits({
        amountMinor: effectiveAmountMinor,
        splitType,
        participantMemberIds: orderedSelectedIds,
        orderedTripMembers: trip.members,
        exactSplits: splitType === 'exact' ? exactComputation.entries : undefined,
        shareWeights: splitType === 'shares' ? shareComputation.entries : undefined,
        adminOverrideMemberIds: activeOverrideIds,
      });
      return { splits, error: null as string | null };
    } catch (err) {
      return {
        splits: [],
        error: err instanceof Error ? err.message : 'Unable to compute split preview.',
      };
    }
  }, [
    effectiveAmountMinor,
    orderedSelectedIds,
    splitType,
    exactComputation,
    shareComputation,
    trip.baseCurrency,
    trip.members,
    activeOverrideIds,
  ]);

  const memberById = useMemo(
    () => new Map(trip.members.map((m) => [m.memberId, m])),
    [trip.members]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (isClosed) {
      setSubmitError('This trip is closed. Reopen the trip to add or modify expenses.');
      return;
    }

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setSubmitError('Please enter an expense title.');
      return;
    }

    if (!isValidYmd(expenseDate)) {
      setSubmitError('Please select a valid YYYY-MM-DD expense date.');
      return;
    }

    if (effectiveAmountMinor <= 0) {
      setSubmitError('Please enter an expense amount greater than zero.');
      return;
    }

    if (orderedSelectedIds.length === 0) {
      setSubmitError('Please select at least one participant.');
      return;
    }

    if (splitType === 'exact') {
      if (exactComputation.invalid) {
        setSubmitError('All exact split values must be valid non-negative amounts.');
        return;
      }
      if (exactComputation.remainingMinor !== 0) {
        setSubmitError(
          `Exact splits must match the total amount (${formatMoney(
            exactComputation.remainingMinor,
            trip.baseCurrency,
            { showSign: true }
          )} remaining).`
        );
        return;
      }
    }

    if (splitType === 'shares' && shareComputation.invalid) {
      setSubmitError('All share weights must be positive numbers.');
      return;
    }

    const payloadBody: Record<string, unknown> = {
      actorMemberId: activeMember.memberId,
      title: trimmedTitle,
      amountMinor: effectiveAmountMinor,
      category,
      expenseDate,
      isFixedCost,
      paidByMemberId,
      splitType,
      participantMemberIds: orderedSelectedIds,
      adminOverrideMemberIds: activeOverrideIds,
      notes: notes.trim(),
    };

    if (
      useFx &&
      fxConversion.originalAmountMinor &&
      fxConversion.originalAmountMinor > 0 &&
      fxConversion.rate &&
      fxConversion.rate > 0
    ) {
      payloadBody.originalCurrency = originalCurrency;
      payloadBody.originalAmountMinor = fxConversion.originalAmountMinor;
      payloadBody.fxRateToBase = fxConversion.rate;
    }

    if (splitType === 'exact') {
      payloadBody.exactSplits = exactComputation.entries;
    } else if (splitType === 'shares') {
      payloadBody.shareWeights = shareComputation.entries;
    }

    setIsSubmitting(true);
    try {
      const endpoint = isEditing && editingExpense
        ? `/api/trips/${encodeURIComponent(trip.tripId)}/expenses/${encodeURIComponent(
            editingExpense.expenseId
          )}`
        : `/api/trips/${encodeURIComponent(trip.tripId)}/expenses`;

      const res = await fetch(endpoint, {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadBody),
      });

      const hydrated = await readHydratedResponse(
        res,
        isEditing ? 'Failed to update expense.' : 'Failed to create expense.'
      );

      onSaved(hydrated);
      onToast(isEditing ? 'Expense updated!' : 'Expense added to trip!', 'success');
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save expense.';
      setSubmitError(msg);
      onToast(msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const selectedDateInfo = isValidYmd(expenseDate)
    ? getTripDayInfo(expenseDate, trip.startDate)
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-expense-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="w-full sm:max-w-2xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white shadow-elevated border border-slate-200 overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-brand-cream/80 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-indigo text-white shadow-sm">
              <Receipt className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="quick-expense-modal-title"
                className="text-base sm:text-lg font-bold text-slate-900"
              >
                {isEditing ? 'Edit Expense' : 'Quick Add Expense'}
              </h2>
              <p className="text-xs text-slate-500">
                Logging as <strong className="text-slate-700">{activeMember.name}</strong>
                {isAdmin ? ' (Trip Admin)' : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body & Footer */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {isClosed && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
              <Lock className="h-4 w-4 shrink-0" />
              This trip is closed. Reopen the trip to add or modify expenses.
            </div>
          )}

          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Title & Amount Row */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
            <div className="sm:col-span-7">
              <label
                htmlFor="expense-title-input"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5"
              >
                Expense Title
              </label>
              <input
                id="expense-title-input"
                type="text"
                required
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Jaipur Heritage Stay, Scooter Rental"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="sm:col-span-5">
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="expense-amount-input"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Amount ({trip.baseCurrency})
                </label>
                <button
                  type="button"
                  onClick={handleToggleFx}
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                    useFx
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <ArrowRightLeft className="h-3 w-3" />
                  FX Helper
                </button>
              </div>

              {useFx ? (
                <div className="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5">
                  <span className="text-xs font-medium text-indigo-700">Converted</span>
                  <span className="font-mono tabular-nums text-sm font-bold text-indigo-950">
                    {effectiveAmountMinor > 0
                      ? formatMoney(effectiveAmountMinor, trip.baseCurrency)
                      : `${baseMeta.symbol} 0`}
                  </span>
                </div>
              ) : (
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm font-semibold text-slate-500">
                    {baseMeta.symbol}
                  </span>
                  <input
                    id="expense-amount-input"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step={baseMeta.decimals === 0 ? '1' : '0.01'}
                    required={!useFx}
                    value={amountMajorStr}
                    onChange={(e) => setAmountMajorStr(e.target.value)}
                    placeholder={baseMeta.decimals === 0 ? '1200' : '1200.00'}
                    className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 py-2.5 font-mono tabular-nums text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Foreign Currency FX Helper Panel */}
          {useFx && (
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/45 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-900">
                  <ArrowRightLeft className="h-3.5 w-3.5 text-indigo-600" />
                  Foreign Currency FX Helper
                </div>
                <span className="text-[11px] text-indigo-700">
                  Auto-computes {trip.baseCurrency} via offline FX rates
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label
                    htmlFor="fx-currency-select"
                    className="block text-[11px] font-semibold text-slate-600 mb-1"
                  >
                    Original Currency
                  </label>
                  <select
                    id="fx-currency-select"
                    value={originalCurrency}
                    onChange={(e) =>
                      handleForeignCurrencyChange(e.target.value as SupportedCurrency)
                    }
                    className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
                  >
                    {SUPPORTED_CURRENCIES.map((code) => (
                      <option key={code} value={code}>
                        {code} ({CURRENCY_META[code].symbol}) — {CURRENCY_META[code].name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="fx-amount-input"
                    className="block text-[11px] font-semibold text-slate-600 mb-1"
                  >
                    Amount ({originalCurrency})
                  </label>
                  <input
                    id="fx-amount-input"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step={CURRENCY_META[originalCurrency].decimals === 0 ? '1' : '0.01'}
                    value={foreignAmountStr}
                    onChange={(e) => setForeignAmountStr(e.target.value)}
                    placeholder="100"
                    className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 font-mono tabular-nums text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="fx-rate-input"
                    className="block text-[11px] font-semibold text-slate-600 mb-1"
                  >
                    Rate (1 {originalCurrency} → {trip.baseCurrency})
                  </label>
                  <input
                    id="fx-rate-input"
                    type="number"
                    inputMode="decimal"
                    min="0.0001"
                    step="0.0001"
                    value={fxRateStr}
                    onChange={(e) => setFxRateStr(e.target.value)}
                    className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 font-mono tabular-nums text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Category 6-pill selector */}
          <div>
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-2">
              Category
            </span>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {EXPENSE_CATEGORIES.map((cat) => {
                const meta = EXPENSE_CATEGORY_META[cat];
                const Icon = CATEGORY_ICONS[cat];
                const selected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all ${
                      selected
                        ? `${meta.bgClass} ring-2 ring-offset-1 ring-indigo-500/25 shadow-sm`
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Expense Date + 1-tap Trip Day shortcut chips + Fixed Cost toggle */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-6">
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="expense-date-input"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    Expense Date
                  </label>
                  {selectedDateInfo && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                      <Calendar className="h-3 w-3" />
                      {selectedDateInfo.label}
                    </span>
                  )}
                </div>
                <input
                  id="expense-date-input"
                  type="date"
                  required
                  value={expenseDate}
                  onChange={(e) => handleExpenseDateChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="sm:col-span-6">
                <button
                  type="button"
                  onClick={() => setIsFixedCost((prev) => !prev)}
                  aria-pressed={isFixedCost}
                  className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left transition-all ${
                    isFixedCost
                      ? 'border-orange-300 bg-orange-50 text-orange-900'
                      : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100/70'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Sparkles
                      className={`h-4 w-4 shrink-0 ${
                        isFixedCost ? 'text-orange-600' : 'text-slate-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">
                        Fixed / Upfront Booking
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">
                        Hotels, cabs, passes booked ahead
                      </div>
                    </div>
                  </div>
                  <span
                    className={`inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                      isFixedCost ? 'bg-orange-500 justify-end' : 'bg-slate-300 justify-start'
                    }`}
                  >
                    <span className="h-4 w-4 rounded-full bg-white shadow-sm" />
                  </span>
                </button>
              </div>
            </div>

            {/* 1-tap Trip Day shortcut chips */}
            {tripDays.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                <span className="text-[11px] font-semibold text-slate-400 shrink-0 mr-1">
                  Quick Day:
                </span>
                {tripDays.map((day) => {
                  const isActiveDay = expenseDate === day.date;
                  return (
                    <button
                      key={day.date}
                      type="button"
                      onClick={() => handleExpenseDateChange(day.date)}
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold transition-all ${
                        isActiveDay
                          ? 'border-brand-indigo bg-brand-indigo text-white shadow-sm'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {day.label}{' '}
                      <span className={isActiveDay ? 'text-indigo-200' : 'text-slate-400'}>
                        · {day.shortDate}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Paid By & Split Type */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
            <div className="sm:col-span-5">
              <label
                htmlFor="expense-paid-by"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5"
              >
                Paid By
              </label>
              <select
                id="expense-paid-by"
                value={paidByMemberId}
                onChange={(e) => setPaidByMemberId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {trip.members.map((m) => (
                  <option key={m.memberId} value={m.memberId}>
                    {m.name}
                    {m.memberId === activeMember.memberId ? ' (You)' : ''}
                    {!m.isActive ? ' [Inactive]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-7">
              <span className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                Split Type
              </span>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
                {SPLIT_TYPES.map((type) => {
                  const selected = splitType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setSplitType(type)}
                      className={`rounded-lg px-2.5 py-1.5 text-center transition-all ${
                        selected
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <div className="text-xs font-bold">{SPLIT_LABELS[type].title}</div>
                      <div className="text-[10px] text-slate-400 hidden sm:block">
                        {SPLIT_LABELS[type].subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Dynamic Late-Joiner & Early-Leaver Participant Picker */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                  Participants ({orderedSelectedIds.length} of {trip.members.length})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Auto-filtered for{' '}
                  <strong className="text-slate-700">
                    {selectedDateInfo ? selectedDateInfo.label : expenseDate}
                  </strong>{' '}
                  based on join &amp; exit dates
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setSelectedMemberIds(
                    memberEligibilities
                      .filter((item) => item.eligibility.eligible)
                      .map((item) => item.member.memberId)
                  )
                }
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
              >
                Select all eligible
              </button>
            </div>

            {hasIneligibleMembers && !isAdmin && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                <span>
                  Only Trip Admin can explicitly include mid-trip joiners or departed members
                </span>
              </div>
            )}

            <div className="space-y-2">
              {memberEligibilities.map(({ member, eligibility }) => {
                const isSelected = selectedMemberIds.includes(member.memberId);
                const isOverridden = activeOverrideIds.includes(member.memberId);

                const ineligibilityBadge = !eligibility.eligible
                  ? eligibility.reason === 'late_joiner'
                    ? `Joined ${getTripDayInfo(member.joinedAt, trip.startDate).label}`
                    : `Left ${getTripDayInfo(
                        member.leftAt ?? expenseDate,
                        trip.startDate
                      ).label}`
                  : null;

                return (
                  <div
                    key={member.memberId}
                    className={`rounded-xl border p-2.5 transition-all ${
                      isSelected
                        ? isOverridden
                          ? 'border-indigo-300 bg-indigo-50/70'
                          : 'border-emerald-200 bg-white shadow-sm'
                        : 'border-slate-200/80 bg-white/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {eligibility.eligible ? (
                          <button
                            type="button"
                            onClick={() => toggleEligibleMember(member.memberId)}
                            aria-pressed={isSelected}
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                              isSelected
                                ? 'border-brand-indigo bg-brand-indigo text-white'
                                : 'border-slate-300 bg-white text-transparent hover:border-slate-400'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                              isOverridden
                                ? 'border-indigo-600 bg-indigo-600 text-white'
                                : 'border-slate-200 bg-slate-100 text-slate-400'
                            }`}
                            aria-hidden="true"
                          >
                            {isOverridden ? (
                              <ShieldCheck className="h-3.5 w-3.5" />
                            ) : (
                              <Lock className="h-3 w-3" />
                            )}
                          </span>
                        )}

                        <div
                          className="h-7 w-7 shrink-0 rounded-full flex items-center justify-center text-[11px] font-bold text-white"
                          style={{ backgroundColor: member.avatarColor || '#4F46E5' }}
                          aria-hidden="true"
                        >
                          {getMemberInitials(member.name)}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`text-sm font-semibold ${
                                eligibility.eligible || isOverridden
                                  ? 'text-slate-900'
                                  : 'text-slate-400'
                              }`}
                            >
                              {member.name}
                            </span>

                            {ineligibilityBadge && (
                              <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                {ineligibilityBadge}
                              </span>
                            )}

                            {isOverridden && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                                <ShieldCheck className="h-3 w-3" />
                                Override Active
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right side controls: Admin Override button OR Exact / Shares input */}
                      <div className="flex items-center gap-2 ml-auto">
                        {!eligibility.eligible && isAdmin && (
                          <button
                            type="button"
                            onClick={() => toggleAdminOverride(member.memberId)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                              isOverridden
                                ? 'border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-700'
                                : 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                            }`}
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            {isOverridden ? 'Admin Override: Included' : 'Admin Override: Include'}
                          </button>
                        )}

                        {!eligibility.eligible && !isAdmin && (
                          <span className="text-[11px] font-medium text-slate-400">
                            Excluded by date
                          </span>
                        )}

                        {isSelected && splitType === 'exact' && (
                          <div className="flex items-center gap-1">
                            <span className="text-xs font-mono text-slate-400">
                              {baseMeta.symbol}
                            </span>
                            <input
                              type="number"
                              inputMode="decimal"
                              min="0"
                              step={baseMeta.decimals === 0 ? '1' : '0.01'}
                              aria-label={`Exact split amount for ${member.name}`}
                              value={exactInputs[member.memberId] ?? ''}
                              onChange={(e) =>
                                setExactInputs((prev) => ({
                                  ...prev,
                                  [member.memberId]: e.target.value,
                                }))
                              }
                              placeholder="0"
                              className="w-24 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-right font-mono tabular-nums text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                            />
                          </div>
                        )}

                        {isSelected && splitType === 'shares' && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => adjustShareWeight(member.memberId, -0.5)}
                              aria-label={`Decrease share for ${member.name}`}
                              className="h-7 w-7 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              inputMode="decimal"
                              min="0.1"
                              step="0.5"
                              aria-label={`Share weight for ${member.name}`}
                              value={shareInputs[member.memberId] ?? '1'}
                              onChange={(e) =>
                                setShareInputs((prev) => ({
                                  ...prev,
                                  [member.memberId]: e.target.value,
                                }))
                              }
                              className="w-14 rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-center font-mono tabular-nums text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => adjustShareWeight(member.memberId, 0.5)}
                              aria-label={`Increase share for ${member.name}`}
                              className="h-7 w-7 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50"
                            >
                              +
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Exact Mode Mismatch Counter & Auto-fill helper */}
            {splitType === 'exact' && orderedSelectedIds.length > 0 && (
              <div
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                  exactComputation.remainingMinor === 0 && effectiveAmountMinor > 0
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-amber-200 bg-amber-50 text-amber-900'
                }`}
              >
                <div className="font-medium">
                  Remaining to allocate:{' '}
                  <strong className="font-mono tabular-nums">
                    {formatMoney(exactComputation.remainingMinor, trip.baseCurrency, {
                      showSign: true,
                    })}
                  </strong>
                  {exactComputation.remainingMinor === 0 && effectiveAmountMinor > 0 && (
                    <span className="ml-1.5 font-semibold">✓ Balanced</span>
                  )}
                </div>

                {effectiveAmountMinor > 0 && (
                  <button
                    type="button"
                    onClick={handleAutoFillExactEqual}
                    className="rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm hover:bg-white"
                  >
                    Auto-fill equal
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Live Split Preview Panel */}
          <div className="rounded-2xl border border-indigo-100 bg-brand-cream/60 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Live Split Preview
              </span>
              {effectiveAmountMinor > 0 && (
                <span className="font-mono tabular-nums text-xs font-bold text-slate-900">
                  Total: {formatMoney(effectiveAmountMinor, trip.baseCurrency)}
                </span>
              )}
            </div>

            {liveSplitPreview.error ? (
              <p className="text-xs text-slate-500">{liveSplitPreview.error}</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {liveSplitPreview.splits.map((split) => {
                  const member = memberById.get(split.memberId);
                  return (
                    <div
                      key={split.memberId}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: member?.avatarColor || '#4F46E5' }}
                        />
                        <span className="text-xs font-semibold text-slate-800 truncate">
                          {member?.name ?? split.memberId}
                        </span>
                        {split.weight !== undefined && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                            ×{split.weight}
                          </span>
                        )}
                        {split.isAdminOverride && (
                          <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                            Override
                          </span>
                        )}
                      </div>
                      <span className="font-mono tabular-nums text-xs font-bold text-slate-900">
                        {formatMoney(split.amountMinor, trip.baseCurrency)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Optional Notes */}
          <div>
            <label
              htmlFor="expense-notes-input"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5"
            >
              Notes (Optional)
            </label>
            <input
              id="expense-notes-input"
              type="text"
              maxLength={400}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Booking reference, meal details, or split context..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          </div>

          {/* Modal Footer */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isClosed}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-indigo px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-950 transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default QuickExpenseModal;
