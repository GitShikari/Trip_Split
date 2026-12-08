import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_META,
  type CategoryBreakdownItem,
  type DayWiseSpendItem,
  type ExpenseItem,
  type ExpenseSplitItem,
  type MemberBalanceSummary,
  type SettlementTransfer,
  type SplitType,
  type TripAnalytics,
  type TripMember,
  type TripRecord,
} from '@/types/trip';

export class FinanceAuthorizationError extends Error {
  statusCode = 403 as const;
  code = 'LATE_JOINER_OR_EARLY_LEAVER_RESTRICTED' as const;

  constructor(message: string) {
    super(message);
    this.name = 'FinanceAuthorizationError';
    Object.setPrototypeOf(this, FinanceAuthorizationError.prototype);
  }
}

export class FinanceValidationError extends Error {
  statusCode = 400 as const;

  constructor(message: string) {
    super(message);
    this.name = 'FinanceValidationError';
    Object.setPrototypeOf(this, FinanceValidationError.prototype);
  }
}

/**
 * Checks whether a trip member is eligible by date to participate in an expense
 * based on `[joinedAt, leftAt]` inclusive calendar-day bounds.
 */
export function isMemberEligibleForDate(
  member: TripMember,
  expenseDate: string
): { eligible: boolean; reason?: 'late_joiner' | 'early_leaver' } {
  const expDay = expenseDate.slice(0, 10);
  const joinDay = member.joinedAt.slice(0, 10);
  const leftDay = member.leftAt ? member.leftAt.slice(0, 10) : null;

  if (expDay < joinDay) {
    return { eligible: false, reason: 'late_joiner' };
  }
  if (leftDay !== null && expDay > leftDay) {
    return { eligible: false, reason: 'early_leaver' };
  }
  return { eligible: true };
}

/**
 * Returns all trip members eligible on the given `YYYY-MM-DD` expense date.
 */
export function getEligibleMembersForDate(
  members: TripMember[],
  expenseDate: string
): TripMember[] {
  return members.filter((member) => isMemberEligibleForDate(member, expenseDate).eligible);
}

/**
 * Validates that participants exist and enforces late-joiner / early-leaver
 * rules unless the actor is a trip admin passing explicit `adminOverrideMemberIds`.
 */
export function validateExpenseParticipants(params: {
  actor: TripMember;
  members: TripMember[];
  expenseDate: string;
  participantMemberIds: string[];
  adminOverrideMemberIds?: string[];
}): { overridesApplied: string[] } {
  const { actor, members, expenseDate, participantMemberIds, adminOverrideMemberIds } = params;

  if (!participantMemberIds || participantMemberIds.length === 0) {
    throw new FinanceValidationError('At least one participant is required for an expense.');
  }

  const memberMap = new Map<string, TripMember>();
  for (const member of members) {
    memberMap.set(member.memberId, member);
  }

  const overrideSet = new Set(adminOverrideMemberIds ?? []);
  const overridesApplied: string[] = [];
  const seen = new Set<string>();

  for (const memberId of participantMemberIds) {
    if (seen.has(memberId)) continue;
    seen.add(memberId);

    const member = memberMap.get(memberId);
    if (!member) {
      throw new FinanceValidationError(`Unknown participant member ID: ${memberId}`);
    }

    const eligibility = isMemberEligibleForDate(member, expenseDate);
    if (!eligibility.eligible) {
      const hasAdminOverride = actor.role === 'admin' && overrideSet.has(memberId);
      if (!hasAdminOverride) {
        const expDay = expenseDate.slice(0, 10);
        const detail =
          eligibility.reason === 'late_joiner'
            ? `joined on ${member.joinedAt.slice(0, 10)} (after expense date ${expDay})`
            : `left on ${member.leftAt?.slice(0, 10) ?? 'unknown'} (before expense date ${expDay})`;
        const guidance =
          actor.role === 'admin'
            ? 'Include memberId in adminOverrideMemberIds to explicitly override.'
            : 'Only a trip admin can override late-joiner or early-leaver exclusions.';
        throw new FinanceAuthorizationError(
          `Member "${member.name}" (${eligibility.reason}) is excluded for ${expDay} because they ${detail}. ${guidance}`
        );
      }
      overridesApplied.push(memberId);
    }
  }

  return { overridesApplied };
}

const POSITIVE_DECIMAL_RE = /^(?:\+)?(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?$/;

function parseWeightsToScaledBigInts(weights: number[]): bigint[] {
  const parsed = weights.map((w) => {
    if (!Number.isFinite(w) || w <= 0) {
      throw new FinanceValidationError(`Share weight must be a positive finite number, got: ${w}`);
    }
    const raw = String(w);
    const match = POSITIVE_DECIMAL_RE.exec(raw);
    if (!match) {
      throw new FinanceValidationError(`Invalid share weight format: ${w}`);
    }
    const intDigits = match[1] ?? '';
    const fracDigits = match[2] ?? match[3] ?? '';
    const exp = match[4] ? parseInt(match[4], 10) : 0;
    const digits = (intDigits + fracDigits).replace(/^0+/, '') || '0';
    const shift = exp - fracDigits.length;
    return { digits, shift };
  });

  const minShift = parsed.reduce((min, item) => Math.min(min, item.shift), parsed[0].shift);
  return parsed.map((item) => {
    const scaleZeros = item.shift - minShift;
    return BigInt(item.digits) * 10n ** BigInt(scaleZeros);
  });
}

/**
 * Computes exact integer minor-unit splits for `equal`, `exact`, or `shares` modes
 * while guaranteeing `sum(splits) === amountMinor`.
 */
export function computeSplits(params: {
  amountMinor: number;
  splitType: SplitType;
  participantMemberIds: string[];
  orderedTripMembers: TripMember[];
  exactSplits?: { memberId: string; amountMinor: number }[];
  shareWeights?: { memberId: string; weight: number }[];
  adminOverrideMemberIds?: string[];
}): ExpenseSplitItem[] {
  const {
    amountMinor,
    splitType,
    participantMemberIds,
    orderedTripMembers,
    exactSplits,
    shareWeights,
    adminOverrideMemberIds,
  } = params;

  if (!Number.isInteger(amountMinor) || amountMinor <= 0) {
    throw new FinanceValidationError('Expense amountMinor must be a positive integer.');
  }

  if (!participantMemberIds || participantMemberIds.length === 0) {
    throw new FinanceValidationError('At least one participant is required.');
  }

  const tripMemberIds = new Set(orderedTripMembers.map((m) => m.memberId));
  const participantSet = new Set<string>();
  for (const id of participantMemberIds) {
    if (!tripMemberIds.has(id)) {
      throw new FinanceValidationError(`Unknown participant member ID: ${id}`);
    }
    participantSet.add(id);
  }

  const orderedParticipants: TripMember[] = [];
  const seenOrdered = new Set<string>();
  for (const member of orderedTripMembers) {
    if (participantSet.has(member.memberId) && !seenOrdered.has(member.memberId)) {
      seenOrdered.add(member.memberId);
      orderedParticipants.push(member);
    }
  }

  if (orderedParticipants.length === 0) {
    throw new FinanceValidationError('At least one valid participant is required.');
  }

  const overrideSet = new Set(adminOverrideMemberIds ?? []);
  const buildSplitItem = (
    memberId: string,
    splitAmountMinor: number,
    weight?: number
  ): ExpenseSplitItem => {
    const item: ExpenseSplitItem = {
      memberId,
      amountMinor: splitAmountMinor,
    };
    if (weight !== undefined) {
      item.weight = weight;
    }
    if (overrideSet.has(memberId)) {
      item.isAdminOverride = true;
    }
    return item;
  };

  if (splitType === 'equal') {
    const k = orderedParticipants.length;
    const base = Math.floor(amountMinor / k);
    const remainder = amountMinor - base * k;
    return orderedParticipants.map((member, idx) =>
      buildSplitItem(member.memberId, base + (idx < remainder ? 1 : 0))
    );
  }

  if (splitType === 'exact') {
    if (!exactSplits || exactSplits.length === 0) {
      throw new FinanceValidationError('exactSplits are required when splitType is "exact".');
    }

    const exactMap = new Map<string, number>();
    let total = 0;

    for (const entry of exactSplits) {
      if (!participantSet.has(entry.memberId)) {
        throw new FinanceValidationError(
          `Exact split contains member "${entry.memberId}" who is not in participantMemberIds.`
        );
      }
      if (exactMap.has(entry.memberId)) {
        throw new FinanceValidationError(
          `Duplicate memberId "${entry.memberId}" in exactSplits.`
        );
      }
      if (!Number.isInteger(entry.amountMinor) || entry.amountMinor < 0) {
        throw new FinanceValidationError(
          `Exact split amount for "${entry.memberId}" must be a non-negative integer.`
        );
      }
      exactMap.set(entry.memberId, entry.amountMinor);
      total += entry.amountMinor;
    }

    if (total !== amountMinor) {
      throw new FinanceValidationError(
        `Exact splits sum (${total}) does not match expense amountMinor (${amountMinor}).`
      );
    }

    return orderedParticipants.map((member) =>
      buildSplitItem(member.memberId, exactMap.get(member.memberId) ?? 0)
    );
  }

  if (splitType === 'shares') {
    if (!shareWeights || shareWeights.length === 0) {
      throw new FinanceValidationError('shareWeights are required when splitType is "shares".');
    }

    const weightMap = new Map<string, number>();
    for (const entry of shareWeights) {
      if (!participantSet.has(entry.memberId)) {
        throw new FinanceValidationError(
          `Share weights contain member "${entry.memberId}" who is not in participantMemberIds.`
        );
      }
      if (weightMap.has(entry.memberId)) {
        throw new FinanceValidationError(
          `Duplicate memberId "${entry.memberId}" in shareWeights.`
        );
      }
      if (!Number.isFinite(entry.weight) || entry.weight <= 0) {
        throw new FinanceValidationError(
          `Share weight for "${entry.memberId}" must be a positive number.`
        );
      }
      weightMap.set(entry.memberId, entry.weight);
    }

    for (const member of orderedParticipants) {
      if (!weightMap.has(member.memberId)) {
        throw new FinanceValidationError(
          `Missing share weight for participant "${member.memberId}".`
        );
      }
    }

    const rawWeights = orderedParticipants.map((m) => weightMap.get(m.memberId)!);
    const scaledWeights = parseWeightsToScaledBigInts(rawWeights);
    const totalWeight = scaledWeights.reduce((acc, w) => acc + w, 0n);
    const amountBig = BigInt(amountMinor);

    const quotas = scaledWeights.map((w, index) => {
      const product = amountBig * w;
      const floorVal = Number(product / totalWeight);
      const fracNumerator = product % totalWeight;
      return { index, floorVal, fracNumerator };
    });

    const allocatedSum = quotas.reduce((sum, q) => sum + q.floorVal, 0);
    const remainderUnits = amountMinor - allocatedSum;

    // Hamilton largest-remainder allocation with deterministic canonical tie-breaking
    const ranked = [...quotas].sort((a, b) => {
      if (b.fracNumerator !== a.fracNumerator) {
        return b.fracNumerator > a.fracNumerator ? 1 : -1;
      }
      return a.index - b.index;
    });

    const extraUnit = new Array<number>(orderedParticipants.length).fill(0);
    for (let i = 0; i < remainderUnits; i++) {
      extraUnit[ranked[i].index] = 1;
    }

    return orderedParticipants.map((member, idx) =>
      buildSplitItem(
        member.memberId,
        quotas[idx].floorVal + extraUnit[idx],
        rawWeights[idx]
      )
    );
  }

  throw new FinanceValidationError(`Unsupported splitType: ${String(splitType)}`);
}

/**
 * Computes per-member paid, consumed, and net (`paidMinor - consumedMinor`)
 * balances across all trip expenses.
 */
export function computeMemberBalances(
  trip: TripRecord,
  expenses: ExpenseItem[]
): MemberBalanceSummary[] {
  const paidMap = new Map<string, number>();
  const consumedMap = new Map<string, number>();

  for (const member of trip.members) {
    paidMap.set(member.memberId, 0);
    consumedMap.set(member.memberId, 0);
  }

  for (const expense of expenses) {
    paidMap.set(
      expense.paidByMemberId,
      (paidMap.get(expense.paidByMemberId) ?? 0) + expense.amountMinor
    );
    for (const split of expense.splits) {
      consumedMap.set(
        split.memberId,
        (consumedMap.get(split.memberId) ?? 0) + split.amountMinor
      );
    }
  }

  return trip.members.map((member) => {
    const paidMinor = paidMap.get(member.memberId) ?? 0;
    const consumedMinor = consumedMap.get(member.memberId) ?? 0;
    return {
      memberId: member.memberId,
      memberName: member.name,
      avatarColor: member.avatarColor,
      role: member.role,
      isActive: member.isActive,
      joinedAt: member.joinedAt,
      leftAt: member.leftAt,
      paidMinor,
      consumedMinor,
      netMinor: paidMinor - consumedMinor,
    };
  });
}

/**
 * Counts unique directed `(debtor -> creditor)` relationships across raw
 * unsimplified expenses (`debtor !== creditor` and `split.amountMinor > 0`).
 */
export function countRawPairwiseDebts(expenses: ExpenseItem[]): number {
  const uniquePairs = new Set<string>();
  for (const expense of expenses) {
    for (const split of expense.splits) {
      if (split.memberId !== expense.paidByMemberId && split.amountMinor > 0) {
        uniquePairs.add(`${split.memberId}->${expense.paidByMemberId}`);
      }
    }
  }
  return uniquePairs.size;
}

function settleGroupGreedy(
  group: MemberBalanceSummary[],
  settledSet: Set<string>,
  inReviewSet: Set<string>,
  upiIdByMemberId?: Map<string, string | null>
): SettlementTransfer[] {
  const debtors: Array<{ member: MemberBalanceSummary; amount: number }> = [];
  const creditors: Array<{ member: MemberBalanceSummary; amount: number }> = [];

  for (const member of group) {
    if (member.netMinor < 0) {
      debtors.push({ member, amount: -member.netMinor });
    } else if (member.netMinor > 0) {
      creditors.push({ member, amount: member.netMinor });
    }
  }

  const transfers: SettlementTransfer[] = [];

  const sortDesc = (
    a: { member: MemberBalanceSummary; amount: number },
    b: { member: MemberBalanceSummary; amount: number }
  ): number => {
    if (b.amount !== a.amount) return b.amount - a.amount;
    return a.member.memberId.localeCompare(b.member.memberId);
  };

  while (debtors.length > 0 && creditors.length > 0) {
    debtors.sort(sortDesc);
    creditors.sort(sortDesc);

    const debtor = debtors[0];
    const creditor = creditors[0];
    const amountMinor = Math.min(debtor.amount, creditor.amount);

    if (amountMinor <= 0) break;

    const key = `${debtor.member.memberId}->${creditor.member.memberId}:${amountMinor}`;
    const isSettled = settledSet.has(key);
    const status = isSettled
      ? 'settled'
      : inReviewSet.has(key)
        ? 'in_review'
        : 'pending';

    transfers.push({
      key,
      fromMemberId: debtor.member.memberId,
      fromName: debtor.member.memberName,
      toMemberId: creditor.member.memberId,
      toName: creditor.member.memberName,
      toUpiId: upiIdByMemberId?.get(creditor.member.memberId) ?? null,
      amountMinor,
      status,
      isPaid: isSettled,
    });

    debtor.amount -= amountMinor;
    creditor.amount -= amountMinor;

    if (debtor.amount === 0) debtors.shift();
    if (creditor.amount === 0) creditors.shift();
  }

  return transfers;
}

/**
 * Simplifies group net balances into the minimum set of settlement transfers.
 * Uses Exact Bitmask-DP Zero-Sum Subset Decomposition for `m <= 16` non-zero
 * balances (provably optimal `<= m - k` transactions), falling back to
 * deterministic largest-debtor-to-largest-creditor matching for `m > 16`.
 */
export function simplifyDebts(
  memberBalances: MemberBalanceSummary[],
  settledTransferKeys?: string[],
  inReviewTransferKeys?: string[],
  upiIdByMemberId?: Map<string, string | null>
): SettlementTransfer[] {
  const nonZero = memberBalances.filter((m) => m.netMinor !== 0);
  if (nonZero.length === 0) {
    return [];
  }

  const settledSet = new Set(settledTransferKeys ?? []);
  const inReviewSet = new Set(inReviewTransferKeys ?? []);
  const m = nonZero.length;
  const totalNet = nonZero.reduce((sum, item) => sum + item.netMinor, 0);

  let transfers: SettlementTransfer[];

  if (m <= 16 && totalNet === 0) {
    const totalMasks = 1 << m;
    const subsetSum = new Float64Array(totalMasks);
    const popcount = new Uint8Array(totalMasks);
    const dp = new Uint8Array(totalMasks);
    const firstPart = new Uint16Array(totalMasks);

    const balances = nonZero.map((item) => item.netMinor);

    for (let mask = 1; mask < totalMasks; mask++) {
      const lsb = mask & -mask;
      const bit = 31 - Math.clz32(lsb);
      subsetSum[mask] = subsetSum[mask ^ lsb] + balances[bit];
      popcount[mask] = popcount[mask >> 1] + (mask & 1);
    }

    for (let mask = 1; mask < totalMasks; mask++) {
      if (subsetSum[mask] !== 0) continue;

      let best = 1;
      let bestSub = mask;
      const maxPossible = popcount[mask] >> 1;

      if (maxPossible > 1) {
        const lsb = mask & -mask;
        const rest = mask ^ lsb;
        for (let s = (rest - 1) & rest; s > 0; s = (s - 1) & rest) {
          const sub = s | lsb;
          if (subsetSum[sub] === 0 && dp[sub] === 1) {
            const candidate = 1 + dp[mask ^ sub];
            if (candidate > best) {
              best = candidate;
              bestSub = sub;
              if (best === maxPossible) break;
            }
          }
        }
      }

      dp[mask] = best;
      firstPart[mask] = bestSub;
    }

    transfers = [];
    let remainingMask = totalMasks - 1;
    while (remainingMask !== 0) {
      const componentMask = firstPart[remainingMask] || remainingMask;
      const componentMembers: MemberBalanceSummary[] = [];
      for (let i = 0; i < m; i++) {
        if ((componentMask & (1 << i)) !== 0) {
          componentMembers.push(nonZero[i]);
        }
      }
      transfers.push(...settleGroupGreedy(componentMembers, settledSet, inReviewSet, upiIdByMemberId));
      remainingMask ^= componentMask;
    }
  } else {
    transfers = settleGroupGreedy(nonZero, settledSet, inReviewSet, upiIdByMemberId);
  }

  transfers.sort((a, b) => {
    if (b.amountMinor !== a.amountMinor) return b.amountMinor - a.amountMinor;
    const fromCmp = a.fromName.localeCompare(b.fromName);
    if (fromCmp !== 0) return fromCmp;
    const toCmp = a.toName.localeCompare(b.toName);
    if (toCmp !== 0) return toCmp;
    return a.key.localeCompare(b.key);
  });

  return transfers;
}

function computeDayInfo(dateStr: string, tripStartDate: string): { dayNumber: number; dayLabel: string } {
  const cleanDate = dateStr.slice(0, 10);
  const cleanStart = tripStartDate.slice(0, 10);

  const [y1, m1, d1] = cleanDate.split('-').map(Number);
  const [y2, m2, d2] = cleanStart.split('-').map(Number);

  const targetUtc = Date.UTC(y1, m1 - 1, d1);
  const startUtc = Date.UTC(y2, m2 - 1, d2);

  if (Number.isNaN(targetUtc) || Number.isNaN(startUtc)) {
    return { dayNumber: 1, dayLabel: cleanDate };
  }

  const offset = Math.round((targetUtc - startUtc) / 86_400_000);
  if (offset >= 0) {
    const dayNumber = offset + 1;
    return { dayNumber, dayLabel: `Day ${dayNumber}` };
  }

  return { dayNumber: offset, dayLabel: `Pre-Trip (${offset}d)` };
}

/**
 * Computes complete trip financial analytics: totals, member balances,
 * category breakdown across all 6 categories, day-wise spending trend,
 * raw debt count, and minimal settlement transfers.
 */
export function computeTripAnalytics(
  trip: TripRecord,
  expenses: ExpenseItem[]
): TripAnalytics {
  let totalTripCostMinor = 0;
  const catTotals = new Map<string, { amountMinor: number; count: number }>();
  const dayTotals = new Map<string, { amountMinor: number; count: number }>();

  for (const cat of EXPENSE_CATEGORIES) {
    catTotals.set(cat, { amountMinor: 0, count: 0 });
  }

  for (const expense of expenses) {
    totalTripCostMinor += expense.amountMinor;

    const catEntry = catTotals.get(expense.category) ?? { amountMinor: 0, count: 0 };
    catEntry.amountMinor += expense.amountMinor;
    catEntry.count += 1;
    catTotals.set(expense.category, catEntry);

    const dayKey = expense.expenseDate.slice(0, 10);
    const dayEntry = dayTotals.get(dayKey) ?? { amountMinor: 0, count: 0 };
    dayEntry.amountMinor += expense.amountMinor;
    dayEntry.count += 1;
    dayTotals.set(dayKey, dayEntry);
  }

  const activeMemberCount = trip.members.filter((m) => m.isActive).length;
  const avgDenominator =
    activeMemberCount > 0 ? activeMemberCount : trip.members.length;
  const perPersonAverageMinor =
    avgDenominator > 0 ? Math.round(totalTripCostMinor / avgDenominator) : 0;

  const memberBalances = computeMemberBalances(trip, expenses);

  const categoryBreakdown: CategoryBreakdownItem[] = EXPENSE_CATEGORIES.map((category) => {
    const meta = EXPENSE_CATEGORY_META[category];
    const stats = catTotals.get(category) ?? { amountMinor: 0, count: 0 };
    const percentage =
      totalTripCostMinor > 0
        ? Number(((stats.amountMinor / totalTripCostMinor) * 100).toFixed(1))
        : 0;
    return {
      category,
      label: meta.label,
      color: meta.color,
      amountMinor: stats.amountMinor,
      percentage,
      count: stats.count,
    };
  });

  const sortedDates = Array.from(dayTotals.keys()).sort((a, b) => a.localeCompare(b));
  let cumulativeMinor = 0;
  const dayWiseTrend: DayWiseSpendItem[] = sortedDates.map((date) => {
    const stats = dayTotals.get(date)!;
    cumulativeMinor += stats.amountMinor;
    const { dayNumber, dayLabel } = computeDayInfo(date, trip.startDate);
    return {
      date,
      dayLabel,
      dayNumber,
      amountMinor: stats.amountMinor,
      cumulativeMinor,
      count: stats.count,
    };
  });

  const rawPairwiseDebtCount = countRawPairwiseDebts(expenses);
  const upiMap = new Map<string, string | null>(
    trip.members.map((m) => [m.memberId, m.upiId ?? null])
  );
  const settlements = simplifyDebts(
    memberBalances,
    trip.settledTransferKeys,
    trip.inReviewTransferKeys,
    upiMap
  );

  return {
    totalTripCostMinor,
    perPersonAverageMinor,
    activeMemberCount,
    memberBalances,
    categoryBreakdown,
    dayWiseTrend,
    rawPairwiseDebtCount,
    settlements,
  };
}
