import { describe, expect, it } from 'vitest';
import {
  CURRENCY_META,
  DEFAULT_FX_RATES_TO_INR,
  convertCurrencyMinor,
  formatMoney,
  fromMinorUnits,
  toMinorUnits,
} from '@/lib/currencies';
import {
  FinanceAuthorizationError,
  FinanceValidationError,
  computeMemberBalances,
  computeSplits,
  computeTripAnalytics,
  countRawPairwiseDebts,
  getEligibleMembersForDate,
  isMemberEligibleForDate,
  simplifyDebts,
  validateExpenseParticipants,
} from '@/lib/finance';
import type {
  ExpenseItem,
  MemberBalanceSummary,
  TripMember,
  TripRecord,
} from '@/types/trip';
import { SUPPORTED_CURRENCIES } from '@/types/trip';

function makeMember(overrides: Partial<TripMember> & { memberId: string; name: string }): TripMember {
  return {
    avatarColor: '#4F46E5',
    role: 'member',
    systemJoinedAt: '2026-12-10T09:00:00.000Z',
    joinedAt: '2026-12-10',
    leftAt: null,
    isActive: true,
    ...overrides,
  };
}

function makeTrip(members: TripMember[], overrides: Partial<TripRecord> = {}): TripRecord {
  return {
    tripId: 'trip-raj-1',
    name: 'Rajasthan Trip',
    origin: 'Delhi',
    destination: 'Udaipur',
    startDate: '2026-12-10',
    endDate: '2026-12-15',
    baseCurrency: 'INR',
    joinCode: 'RAJ2026',
    status: 'active',
    revision: 1,
    members,
    stops: [],
    settledTransferKeys: [],
    createdAt: '2026-12-10T09:00:00.000Z',
    updatedAt: '2026-12-10T09:00:00.000Z',
    ...overrides,
  };
}

describe('currencies utility module', () => {
  it('defines metadata and FX rates for all supported currencies', () => {
    for (const code of SUPPORTED_CURRENCIES) {
      expect(CURRENCY_META[code].code).toBe(code);
      expect(DEFAULT_FX_RATES_TO_INR[code]).toBeGreaterThan(0);
    }
    expect(CURRENCY_META.INR).toMatchObject({ symbol: '₹', decimals: 2, locale: 'en-IN' });
    expect(CURRENCY_META.JPY).toMatchObject({ symbol: '¥', decimals: 0, locale: 'ja-JP' });
    expect(DEFAULT_FX_RATES_TO_INR.INR).toBe(1);
  });

  it('converts major units to integer minor units without floating-point drift', () => {
    expect(toMinorUnits(19.99, 'USD')).toBe(1999);
    expect(toMinorUnits('19.99', 'INR')).toBe(1999);
    expect(toMinorUnits(0.1 + 0.2, 'INR')).toBe(30);
    expect(toMinorUnits(1.005, 'USD')).toBe(101);
    expect(toMinorUnits('9,000', 'INR')).toBe(900000);
    expect(toMinorUnits(500, 'JPY')).toBe(500);
    expect(toMinorUnits('500.5', 'JPY')).toBe(501);
    expect(toMinorUnits(-12.34, 'USD')).toBe(-1234);
    expect(toMinorUnits('-0.00', 'INR')).toBe(0);
    expect(toMinorUnits('1e-2', 'USD')).toBe(1);

    expect(() => toMinorUnits('abc', 'INR')).toThrow();
    expect(() => toMinorUnits(Number.NaN, 'INR')).toThrow();
  });

  it('converts minor units back to major units', () => {
    expect(fromMinorUnits(1999, 'USD')).toBe(19.99);
    expect(fromMinorUnits(900000, 'INR')).toBe(9000);
    expect(fromMinorUnits(500, 'JPY')).toBe(500);
    expect(fromMinorUnits(0, 'INR')).toBe(0);
  });

  it('formats minor amounts cleanly with optional sign and trimmed decimals', () => {
    expect(formatMoney(900000, 'INR')).toBe('₹9,000');
    expect(formatMoney(900000, 'INR', { trimZeroDecimals: false })).toBe('₹9,000.00');
    expect(formatMoney(3334, 'INR')).toBe('₹33.34');
    expect(formatMoney(3330, 'INR')).toBe('₹33.30');
    expect(formatMoney(490000, 'INR', { showSign: true })).toBe('+₹4,900');
    expect(formatMoney(-290000, 'INR', { showSign: true })).toBe('-₹2,900');
    expect(formatMoney(-290000, 'INR')).toBe('-₹2,900');
    expect(formatMoney(0, 'INR', { showSign: true })).toBe('₹0');
    expect(formatMoney(500, 'JPY')).toBe('¥500');
    expect(formatMoney(1999, 'USD')).toBe('$19.99');
    expect(formatMoney(150000, 'SGD')).toBe('S$1,500');
    expect(formatMoney(125000, 'AED')).toBe('AED 1,250');
    expect(formatMoney(900000, 'INR', { compact: true })).toBe('₹9K');
  });

  it('converts currency minor units across same and differing decimal scales', () => {
    expect(convertCurrencyMinor(50000, 'INR', 'INR')).toEqual({
      convertedMinor: 50000,
      rateUsed: 1,
    });

    const usdToInr = convertCurrencyMinor(10000, 'USD', 'INR', 84.5);
    expect(usdToInr).toEqual({
      convertedMinor: 845000,
      rateUsed: 84.5,
    });

    // 1,000 JPY (0 decimals) at 0.56 INR/JPY -> ₹560 (56,000 paise)
    const jpyToInr = convertCurrencyMinor(1000, 'JPY', 'INR', 0.56);
    expect(jpyToInr).toEqual({
      convertedMinor: 56000,
      rateUsed: 0.56,
    });

    // 100 USD (10,000 cents) -> JPY (0 decimals) at 150 -> ¥15,000
    const usdToJpy = convertCurrencyMinor(10000, 'USD', 'JPY', 150);
    expect(usdToJpy).toEqual({
      convertedMinor: 15000,
      rateUsed: 150,
    });
  });
});

describe('Section 9 Reference Verification: Rajasthan Trip', () => {
  const aman = makeMember({ memberId: 'aman', name: 'Aman', role: 'admin', joinedAt: '2026-12-10' });
  const riya = makeMember({ memberId: 'riya', name: 'Riya', joinedAt: '2026-12-10' });
  const karan = makeMember({ memberId: 'karan', name: 'Karan', joinedAt: '2026-12-10' });
  const neha = makeMember({ memberId: 'neha', name: 'Neha', joinedAt: '2026-12-13' }); // Day 4

  const members = [aman, riya, karan, neha];
  const trip = makeTrip(members);

  const day1Eligible = getEligibleMembersForDate(members, '2026-12-10').map((m) => m.memberId);
  const day2Eligible = getEligibleMembersForDate(members, '2026-12-11').map((m) => m.memberId);
  const day4Eligible = getEligibleMembersForDate(members, '2026-12-13').map((m) => m.memberId);

  const hotelSplits = computeSplits({
    amountMinor: 900000,
    splitType: 'equal',
    participantMemberIds: day1Eligible,
    orderedTripMembers: members,
  });

  const dinnerSplits = computeSplits({
    amountMinor: 240000,
    splitType: 'equal',
    participantMemberIds: day2Eligible,
    orderedTripMembers: members,
  });

  const scooterSplits = computeSplits({
    amountMinor: 120000,
    splitType: 'equal',
    participantMemberIds: day4Eligible,
    orderedTripMembers: members,
  });

  const expenses: ExpenseItem[] = [
    {
      expenseId: 'exp-1',
      tripId: trip.tripId,
      title: 'Jaipur Hotel',
      amountMinor: 900000,
      category: 'stay',
      expenseDate: '2026-12-10',
      isFixedCost: true,
      paidByMemberId: 'aman',
      splitType: 'equal',
      splits: hotelSplits,
      createdByMemberId: 'aman',
      createdAt: '2026-12-10T12:00:00.000Z',
    },
    {
      expenseId: 'exp-2',
      tripId: trip.tripId,
      title: 'Dinner in Jaipur',
      amountMinor: 240000,
      category: 'food',
      expenseDate: '2026-12-11',
      isFixedCost: false,
      paidByMemberId: 'riya',
      splitType: 'equal',
      splits: dinnerSplits,
      createdByMemberId: 'riya',
      createdAt: '2026-12-11T20:00:00.000Z',
    },
    {
      expenseId: 'exp-3',
      tripId: trip.tripId,
      title: 'Scooter Rental',
      amountMinor: 120000,
      category: 'transport',
      expenseDate: '2026-12-13',
      isFixedCost: false,
      paidByMemberId: 'karan',
      splitType: 'equal',
      splits: scooterSplits,
      createdByMemberId: 'karan',
      createdAt: '2026-12-13T10:00:00.000Z',
    },
  ];

  it('excludes Neha from Day 1-2 expenses and matches progressive balances', () => {
    expect(day1Eligible).toEqual(['aman', 'riya', 'karan']);
    expect(day2Eligible).toEqual(['aman', 'riya', 'karan']);
    expect(day4Eligible).toEqual(['aman', 'riya', 'karan', 'neha']);

    const afterDay1 = computeMemberBalances(trip, [expenses[0]]);
    expect(afterDay1.map((b) => [b.memberId, b.netMinor])).toEqual([
      ['aman', 600000],
      ['riya', -300000],
      ['karan', -300000],
      ['neha', 0],
    ]);

    const afterDay2 = computeMemberBalances(trip, [expenses[0], expenses[1]]);
    expect(afterDay2.map((b) => [b.memberId, b.netMinor])).toEqual([
      ['aman', 520000],
      ['riya', -140000],
      ['karan', -380000],
      ['neha', 0],
    ]);
  });

  it('produces exact Day 6 total ₹12,600, member balances, analytics, and 3 minimal settlements', () => {
    const analytics = computeTripAnalytics(trip, expenses);

    expect(analytics.totalTripCostMinor).toBe(1260000);
    expect(analytics.activeMemberCount).toBe(4);
    expect(analytics.perPersonAverageMinor).toBe(315000);

    const byId = Object.fromEntries(
      analytics.memberBalances.map((b) => [b.memberId, b])
    );
    expect(byId.aman.netMinor).toBe(490000); // +₹4,900
    expect(byId.riya.netMinor).toBe(-170000); // -₹1,700
    expect(byId.karan.netMinor).toBe(-290000); // -₹2,900
    expect(byId.neha.netMinor).toBe(-30000); // -₹300

    expect(analytics.categoryBreakdown).toHaveLength(6);
    expect(analytics.categoryBreakdown.find((c) => c.category === 'stay')?.amountMinor).toBe(900000);
    expect(analytics.categoryBreakdown.find((c) => c.category === 'food')?.amountMinor).toBe(240000);
    expect(analytics.categoryBreakdown.find((c) => c.category === 'transport')?.amountMinor).toBe(120000);
    expect(analytics.categoryBreakdown.find((c) => c.category === 'other')?.amountMinor).toBe(0);

    expect(analytics.dayWiseTrend).toEqual([
      {
        date: '2026-12-10',
        dayLabel: 'Day 1',
        dayNumber: 1,
        amountMinor: 900000,
        cumulativeMinor: 900000,
        count: 1,
      },
      {
        date: '2026-12-11',
        dayLabel: 'Day 2',
        dayNumber: 2,
        amountMinor: 240000,
        cumulativeMinor: 1140000,
        count: 1,
      },
      {
        date: '2026-12-13',
        dayLabel: 'Day 4',
        dayNumber: 4,
        amountMinor: 120000,
        cumulativeMinor: 1260000,
        count: 1,
      },
    ]);

    expect(analytics.rawPairwiseDebtCount).toBe(7);
    expect(analytics.settlements).toEqual([
      {
        key: 'karan->aman:290000',
        fromMemberId: 'karan',
        fromName: 'Karan',
        toMemberId: 'aman',
        toName: 'Aman',
        toUpiId: null,
        amountMinor: 290000,
        status: 'pending',
        isPaid: false,
      },
      {
        key: 'riya->aman:170000',
        fromMemberId: 'riya',
        fromName: 'Riya',
        toMemberId: 'aman',
        toName: 'Aman',
        toUpiId: null,
        amountMinor: 170000,
        status: 'pending',
        isPaid: false,
      },
      {
        key: 'neha->aman:30000',
        fromMemberId: 'neha',
        fromName: 'Neha',
        toMemberId: 'aman',
        toName: 'Aman',
        toUpiId: null,
        amountMinor: 30000,
        status: 'pending',
        isPaid: false,
      },
    ]);

    const tripWithPaid = makeTrip(members, {
      settledTransferKeys: ['karan->aman:290000'],
    });
    const analyticsWithPaid = computeTripAnalytics(tripWithPaid, expenses);
    expect(analyticsWithPaid.settlements.find((s) => s.key === 'karan->aman:290000')?.isPaid).toBe(true);
    expect(analyticsWithPaid.settlements.find((s) => s.key === 'riya->aman:170000')?.isPaid).toBe(false);
  });
});

describe('Section 5 Edge Cases & Financial Invariants', () => {
  const aman = makeMember({ memberId: 'aman', name: 'Aman', role: 'admin', joinedAt: '2026-12-10' });
  const riya = makeMember({ memberId: 'riya', name: 'Riya', joinedAt: '2026-12-10' });
  const neha = makeMember({ memberId: 'neha', name: 'Neha', joinedAt: '2026-12-13' });
  const rohit = makeMember({
    memberId: 'rohit',
    name: 'Rohit',
    joinedAt: '2026-12-10',
    leftAt: '2026-12-12',
    isActive: false,
  });
  const members = [aman, riya, neha, rohit];

  it('enforces late-joiner eligibility and admin override rules (403 vs override)', () => {
    expect(isMemberEligibleForDate(neha, '2026-12-12')).toEqual({
      eligible: false,
      reason: 'late_joiner',
    });
    expect(isMemberEligibleForDate(neha, '2026-12-13')).toEqual({ eligible: true });

    // Non-admin cannot include late joiner even if passing adminOverrideMemberIds
    expect(() =>
      validateExpenseParticipants({
        actor: riya,
        members,
        expenseDate: '2026-12-11',
        participantMemberIds: ['aman', 'riya', 'neha'],
        adminOverrideMemberIds: ['neha'],
      })
    ).toThrow(FinanceAuthorizationError);

    try {
      validateExpenseParticipants({
        actor: riya,
        members,
        expenseDate: '2026-12-11',
        participantMemberIds: ['aman', 'riya', 'neha'],
      });
    } catch (err) {
      expect(err).toBeInstanceOf(FinanceAuthorizationError);
      const authErr = err as FinanceAuthorizationError;
      expect(authErr.statusCode).toBe(403);
      expect(authErr.code).toBe('LATE_JOINER_OR_EARLY_LEAVER_RESTRICTED');
      expect(authErr.message).toContain('Neha');
      expect(authErr.message).toContain('late_joiner');
    }

    // Admin without explicit override also gets 403
    expect(() =>
      validateExpenseParticipants({
        actor: aman,
        members,
        expenseDate: '2026-12-11',
        participantMemberIds: ['aman', 'neha'],
      })
    ).toThrow(FinanceAuthorizationError);

    // Admin with explicit override succeeds
    const validation = validateExpenseParticipants({
      actor: aman,
      members,
      expenseDate: '2026-12-11',
      participantMemberIds: ['aman', 'riya', 'neha'],
      adminOverrideMemberIds: ['neha'],
    });
    expect(validation.overridesApplied).toEqual(['neha']);

    const splits = computeSplits({
      amountMinor: 30000,
      splitType: 'equal',
      participantMemberIds: ['aman', 'riya', 'neha'],
      orderedTripMembers: members,
      adminOverrideMemberIds: validation.overridesApplied,
    });
    expect(splits).toEqual([
      { memberId: 'aman', amountMinor: 10000 },
      { memberId: 'riya', amountMinor: 10000 },
      { memberId: 'neha', amountMinor: 10000, isAdminOverride: true },
    ]);
  });

  it('enforces early-leaver eligibility strictly after leftAt', () => {
    expect(isMemberEligibleForDate(rohit, '2026-12-12')).toEqual({ eligible: true });
    expect(isMemberEligibleForDate(rohit, '2026-12-13')).toEqual({
      eligible: false,
      reason: 'early_leaver',
    });

    expect(() =>
      validateExpenseParticipants({
        actor: riya,
        members,
        expenseDate: '2026-12-13',
        participantMemberIds: ['aman', 'rohit'],
      })
    ).toThrow(FinanceAuthorizationError);

    const override = validateExpenseParticipants({
      actor: aman,
      members,
      expenseDate: '2026-12-13',
      participantMemberIds: ['aman', 'rohit'],
      adminOverrideMemberIds: ['rohit'],
    });
    expect(override.overridesApplied).toEqual(['rohit']);
  });

  it('throws FinanceValidationError (400) for invalid participants or split payloads', () => {
    expect(() =>
      validateExpenseParticipants({
        actor: aman,
        members,
        expenseDate: '2026-12-11',
        participantMemberIds: [],
      })
    ).toThrow(FinanceValidationError);

    expect(() =>
      validateExpenseParticipants({
        actor: aman,
        members,
        expenseDate: '2026-12-11',
        participantMemberIds: ['ghost-member'],
      })
    ).toThrow(FinanceValidationError);

    expect(() =>
      computeSplits({
        amountMinor: 1000,
        splitType: 'exact',
        participantMemberIds: ['aman', 'riya'],
        orderedTripMembers: members,
        exactSplits: [
          { memberId: 'aman', amountMinor: 600 },
          { memberId: 'riya', amountMinor: 300 },
        ],
      })
    ).toThrow(FinanceValidationError);

    expect(() =>
      computeSplits({
        amountMinor: 1000,
        splitType: 'exact',
        participantMemberIds: ['aman', 'riya'],
        orderedTripMembers: members,
        exactSplits: [
          { memberId: 'aman', amountMinor: 1001 },
          { memberId: 'riya', amountMinor: -1 },
        ],
      })
    ).toThrow(FinanceValidationError);
  });

  it('handles partial subset splits leaving excluded members at 0 and payer self-share', () => {
    const trip = makeTrip(members);
    const partialExpense: ExpenseItem = {
      expenseId: 'exp-partial',
      tripId: trip.tripId,
      title: 'Coffee for 2',
      amountMinor: 100000,
      category: 'food',
      expenseDate: '2026-12-10',
      isFixedCost: false,
      paidByMemberId: 'aman',
      splitType: 'equal',
      splits: computeSplits({
        amountMinor: 100000,
        splitType: 'equal',
        participantMemberIds: ['aman', 'riya'],
        orderedTripMembers: members,
      }),
      createdByMemberId: 'aman',
      createdAt: '2026-12-10T11:00:00.000Z',
    };

    const balances = computeMemberBalances(trip, [partialExpense]);
    const map = Object.fromEntries(balances.map((b) => [b.memberId, b]));
    expect(map.aman.paidMinor).toBe(100000);
    expect(map.aman.consumedMinor).toBe(50000);
    expect(map.aman.netMinor).toBe(50000);
    expect(map.riya.netMinor).toBe(-50000);
    expect(map.neha.consumedMinor).toBe(0);
    expect(map.neha.netMinor).toBe(0);
    expect(map.rohit.consumedMinor).toBe(0);
    expect(map.rohit.netMinor).toBe(0);
  });

  it('distributes uneven remainders deterministically for equal, exact, and Hamilton shares', () => {
    const sevenMembers = Array.from({ length: 7 }, (_, i) =>
      makeMember({ memberId: `m${i}`, name: `Member ${i}` })
    );

    // 10000 / 3 -> 3334 + 3333 + 3333
    const split3 = computeSplits({
      amountMinor: 10000,
      splitType: 'equal',
      participantMemberIds: ['m2', 'm0', 'm1', 'm0'], // out-of-order + duplicate
      orderedTripMembers: sevenMembers,
    });
    expect(split3).toEqual([
      { memberId: 'm0', amountMinor: 3334 },
      { memberId: 'm1', amountMinor: 3333 },
      { memberId: 'm2', amountMinor: 3333 },
    ]);
    expect(split3.reduce((s, x) => s + x.amountMinor, 0)).toBe(10000);

    // 1000 / 7 -> 6 * 143 + 142 = 1000
    const split7 = computeSplits({
      amountMinor: 1000,
      splitType: 'equal',
      participantMemberIds: sevenMembers.map((m) => m.memberId),
      orderedTripMembers: sevenMembers,
    });
    expect(split7.map((s) => s.amountMinor)).toEqual([143, 143, 143, 143, 143, 143, 142]);
    expect(split7.reduce((s, x) => s + x.amountMinor, 0)).toBe(1000);

    // JPY 0-decimal 100 / 3 -> 34 + 33 + 33
    const jpySplit = computeSplits({
      amountMinor: toMinorUnits(100, 'JPY'),
      splitType: 'equal',
      participantMemberIds: ['m0', 'm1', 'm2'],
      orderedTripMembers: sevenMembers,
    });
    expect(jpySplit.map((s) => s.amountMinor)).toEqual([34, 33, 33]);

    // Hamilton shares split (decimal weights avoiding float drift + exact integer sum)
    const shareSplits = computeSplits({
      amountMinor: 1000,
      splitType: 'shares',
      participantMemberIds: ['m0', 'm1', 'm2'],
      orderedTripMembers: sevenMembers,
      shareWeights: [
        { memberId: 'm0', weight: 0.1 },
        { memberId: 'm1', weight: 0.2 },
        { memberId: 'm2', weight: 0.3 },
      ],
    });
    expect(shareSplits.map((s) => s.amountMinor)).toEqual([167, 333, 500]);
    expect(shareSplits.reduce((s, x) => s + x.amountMinor, 0)).toBe(1000);

    const exact = computeSplits({
      amountMinor: 1000,
      splitType: 'exact',
      participantMemberIds: ['m0', 'm1'],
      orderedTripMembers: sevenMembers,
      exactSplits: [
        { memberId: 'm1', amountMinor: 250 },
        { memberId: 'm0', amountMinor: 750 },
      ],
    });
    expect(exact).toEqual([
      { memberId: 'm0', amountMinor: 750 },
      { memberId: 'm1', amountMinor: 250 },
    ]);
  });

  it('cancels circular debts A -> B -> C -> A down to 0 transactions', () => {
    const a = makeMember({ memberId: 'a', name: 'Alice' });
    const b = makeMember({ memberId: 'b', name: 'Bob' });
    const c = makeMember({ memberId: 'c', name: 'Carol' });
    const trip = makeTrip([a, b, c]);

    const circularExpenses: ExpenseItem[] = [
      {
        expenseId: 'c1',
        tripId: trip.tripId,
        title: 'A covers B',
        amountMinor: 50000,
        category: 'food',
        expenseDate: '2026-12-10',
        isFixedCost: false,
        paidByMemberId: 'a',
        splitType: 'exact',
        splits: [{ memberId: 'b', amountMinor: 50000 }],
        createdByMemberId: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
      },
      {
        expenseId: 'c2',
        tripId: trip.tripId,
        title: 'B covers C',
        amountMinor: 50000,
        category: 'food',
        expenseDate: '2026-12-10',
        isFixedCost: false,
        paidByMemberId: 'b',
        splitType: 'exact',
        splits: [{ memberId: 'c', amountMinor: 50000 }],
        createdByMemberId: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
      },
      {
        expenseId: 'c3',
        tripId: trip.tripId,
        title: 'C covers A',
        amountMinor: 50000,
        category: 'food',
        expenseDate: '2026-12-10',
        isFixedCost: false,
        paidByMemberId: 'c',
        splitType: 'exact',
        splits: [{ memberId: 'a', amountMinor: 50000 }],
        createdByMemberId: 'c',
        createdAt: '2026-12-10T12:00:00.000Z',
      },
    ];

    expect(countRawPairwiseDebts(circularExpenses)).toBe(3);
    const balances = computeMemberBalances(trip, circularExpenses);
    expect(balances.every((m) => m.netMinor === 0)).toBe(true);
    expect(simplifyDebts(balances)).toEqual([]);
  });

  it('uses Bitmask-DP to find optimal disjoint zero-sum subset decompositions', () => {
    const makeBalance = (id: string, netMinor: number): MemberBalanceSummary => ({
      memberId: id,
      memberName: id.toUpperCase(),
      avatarColor: '#4F46E5',
      role: 'member',
      isActive: true,
      joinedAt: '2026-12-10',
      leftAt: null,
      paidMinor: netMinor > 0 ? netMinor : 0,
      consumedMinor: netMinor < 0 ? -netMinor : 0,
      netMinor,
    });

    // Case 1: Two disjoint pairs (A=+500, B=-500, C=+200, D=-200) -> 2 transfers instead of 3
    const pairTransfers = simplifyDebts([
      makeBalance('a', 500),
      makeBalance('b', -500),
      makeBalance('c', 200),
      makeBalance('d', -200),
    ]);
    expect(pairTransfers).toHaveLength(2);
    expect(pairTransfers).toEqual([
      {
        key: 'b->a:500',
        fromMemberId: 'b',
        fromName: 'B',
        toMemberId: 'a',
        toName: 'A',
        toUpiId: null,
        amountMinor: 500,
        status: 'pending',
        isPaid: false,
      },
      {
        key: 'd->c:200',
        fromMemberId: 'd',
        fromName: 'D',
        toMemberId: 'c',
        toName: 'C',
        toUpiId: null,
        amountMinor: 200,
        status: 'pending',
        isPaid: false,
      },
    ]);

    // Case 2: Classic greedy trap {+600, -400, -200} + {+500, -500}
    // Naive greedy produces 4 transfers; Bitmask-DP produces the provable minimum 3 transfers!
    const optimalTransfers = simplifyDebts([
      makeBalance('a', 600),
      makeBalance('b', -400),
      makeBalance('c', -200),
      makeBalance('d', 500),
      makeBalance('e', -500),
    ]);
    expect(optimalTransfers).toHaveLength(3);
    expect(optimalTransfers.reduce((sum, t) => sum + t.amountMinor, 0)).toBe(1100);
  });

  it('falls back gracefully to deterministic greedy when m > 16', () => {
    const manyBalances: MemberBalanceSummary[] = Array.from({ length: 18 }, (_, idx) => ({
      memberId: `u${idx}`,
      memberName: `User ${idx}`,
      avatarColor: '#4F46E5',
      role: 'member',
      isActive: true,
      joinedAt: '2026-12-10',
      leftAt: null,
      paidMinor: idx % 2 === 0 ? 1000 + idx * 100 : 0,
      consumedMinor: idx % 2 === 1 ? 1000 + (idx - 1) * 100 : 0,
      netMinor: idx % 2 === 0 ? 1000 + idx * 100 : -(1000 + (idx - 1) * 100),
    }));

    const transfers = simplifyDebts(manyBalances);
    expect(transfers.length).toBeGreaterThan(0);
    expect(transfers.length).toBeLessThanOrEqual(17);

    // Verify transfers perfectly zero out every member's balance
    const netAfter = new Map(manyBalances.map((b) => [b.memberId, b.netMinor]));
    for (const t of transfers) {
      netAfter.set(t.fromMemberId, (netAfter.get(t.fromMemberId) ?? 0) + t.amountMinor);
      netAfter.set(t.toMemberId, (netAfter.get(t.toMemberId) ?? 0) - t.amountMinor);
    }
    for (const remaining of netAfter.values()) {
      expect(remaining).toBe(0);
    }
  });
});
