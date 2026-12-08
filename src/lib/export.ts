import { TripHydratedPayload, SupportedCurrency } from '../types/trip';

/**
 * Calculates the integer calendar day offset between dateStr and tripStartDate
 * using UTC midnight math (Date.UTC) to avoid timezone off-by-one bugs.
 */
export function getTripDayInfo(dateStr: string, tripStartDate: string): { dayNumber: number; label: string } {
  const cleanDate = dateStr.slice(0, 10);
  const cleanStart = tripStartDate.slice(0, 10);

  const [y1, m1, d1] = cleanDate.split('-').map(Number);
  const [y2, m2, d2] = cleanStart.split('-').map(Number);

  const targetUtc = Date.UTC(y1, m1 - 1, d1);
  const startUtc = Date.UTC(y2, m2 - 1, d2);

  const diffMs = targetUtc - startUtc;
  const offset = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (offset >= 0) {
    const dayNumber = offset + 1;
    return { dayNumber, label: `Day ${dayNumber}` };
  } else {
    return { dayNumber: offset, label: `Pre-Trip (${offset}d)` };
  }
}

/**
 * Formats a date string (e.g., "2026-12-10") into a readable format like "10 Dec 2026".
 */
export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '';
  const clean = dateStr.slice(0, 10);
  const [y, m, d] = clean.split('-').map(Number);
  if (!y || !m || !d) return clean;

  const dateObj = new Date(Date.UTC(y, m - 1, d));
  if (isNaN(dateObj.getTime())) return clean;

  return dateObj.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Builds a UPI deep link string or null if currency is not INR or amount <= 0.
 */
export function buildUpiDeepLink(params: {
  payeeName: string;
  amountMajor: number;
  currency: SupportedCurrency;
  note: string;
  payeeUpiId?: string | null;
}): string | null {
  const { payeeName, amountMajor, currency, note, payeeUpiId } = params;
  if (currency !== 'INR' || amountMajor <= 0) {
    return null;
  }

  const upiId = payeeUpiId ? payeeUpiId.trim() : '';
  if (!upiId) {
    return null;
  }
  const amountStr = amountMajor.toFixed(2);

  return `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}&am=${amountStr}&cu=INR&tn=${encodeURIComponent(note)}`;
}

/**
 * Builds a clean, emoji-structured WhatsApp message with Trip Name, Route chain,
 * Total Spend, Per-Person Summary, and Minimal Settlement Transfers.
 */
export function buildWhatsAppSettlementSummary(
  payload: TripHydratedPayload,
  formatAmount: (minor: number) => string
): string {
  const { trip, expenses, analytics } = payload;
  const routeStops = trip.stops && trip.stops.length > 0 ? trip.stops : [];
  const routeChain = routeStops.length > 0 ? routeStops.map((s) => s.name).join(' → ') : `${trip.origin} → ${trip.destination}`;

  const lines: string[] = [];
  lines.push(`🌍 *TripSplit: ${trip.name}*`);
  lines.push(`📍 Route: ${routeChain}`);
  lines.push(`📅 Dates: ${formatDisplayDate(trip.startDate)} - ${formatDisplayDate(trip.endDate)}`);
  lines.push(`💰 *Total Spend:* ${formatAmount(analytics.totalTripCostMinor)} (${expenses.length} expenses)`);
  lines.push('');

  lines.push(`👥 *Per-Person Summary:*`);
  analytics.memberBalances.forEach((m) => {
    const statusMark = m.isActive ? '' : ' *(Inactive)*';
    lines.push(`• *${m.memberName}*${statusMark}`);
    lines.push(`  Paid: ${formatAmount(m.paidMinor)} | Share: ${formatAmount(m.consumedMinor)} | Net: ${formatAmount(m.netMinor)}`);
  });
  lines.push('');

  lines.push(`💸 *Suggested Settlements:*`);
  if (analytics.settlements.length === 0) {
    lines.push(`✨ All settled up! No transfers pending.`);
  } else {
    analytics.settlements.forEach((st) => {
      const isSettled = st.status === 'settled' || Boolean(trip.settledTransferKeys?.includes(st.key));
      const isInReview = !isSettled && (st.status === 'in_review' || Boolean(trip.inReviewTransferKeys?.includes(st.key)));
      const prefix = isSettled ? '✅ ' : isInReview ? '⏳ ' : '';
      const suffix = isInReview ? ' _(In Review)_' : '';
      const strikeStart = isSettled ? '~' : '';
      const strikeEnd = isSettled ? '~' : '';
      lines.push(`${prefix}${strikeStart}*${st.fromName}* pays *${st.toName}* : ${formatAmount(st.amountMinor)}${strikeEnd}${suffix}`);
    });
  }

  lines.push('');
  lines.push(`_Generated via TripSplit 🚀_`);

  return lines.join('\n');
}

/**
 * Generates an RFC-4180 compliant CSV string for trip expenses.
 */
export function buildExpenseCsv(payload: TripHydratedPayload, divisor: number = 100): string {
  const { trip, expenses } = payload;
  
  // Create member name lookup
  const memberMap = new Map<string, string>();
  trip.members.forEach((m) => {
    memberMap.set(m.memberId, m.name);
  });

  const headers = [
    'Date',
    'Day',
    'Title',
    'Category',
    'Fixed Cost',
    'Paid By',
    'Amount',
    'Currency',
    'Split Type',
    'Participants',
    'Notes',
  ];

  const rows: string[][] = [];
  rows.push(headers);

  expenses.forEach((exp) => {
    const dateStr = exp.expenseDate.slice(0, 10);
    const dayInfo = getTripDayInfo(dateStr, trip.startDate);
    const dayLabel = dayInfo.label;

    const title = exp.title || '';
    const category = exp.category || 'other';
    const isFixed = exp.isFixedCost ? 'Yes' : 'No';
    const paidByName = memberMap.get(exp.paidByMemberId) || exp.paidByMemberId;
    
    const majorAmount = (exp.amountMinor / divisor).toFixed(2);
    const currency = exp.originalCurrency || trip.baseCurrency;
    const splitType = exp.splitType || 'equal';

    const participantNames = (exp.splits || [])
      .map((s) => memberMap.get(s.memberId) || s.memberId)
      .join('; ');

    const notes = exp.notes || '';

    rows.push([
      dateStr,
      dayLabel,
      title,
      category,
      isFixed,
      paidByName,
      majorAmount,
      currency,
      splitType,
      participantNames,
      notes,
    ]);
  });

  // RFC-4180 escaping
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const str = cell == null ? '' : String(cell);
          if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
            return `"${str.replace(/"/g, '""')}"`;
          }
          return str;
        })
        .join(',')
    )
    .join('\r\n');
}
