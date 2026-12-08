'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Banknote,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Crown,
  Eye,
  Lock,
  MapPin,
  Pencil,
  Receipt,
  RotateCcw,
  Settings,
  ShieldCheck,
  Trash2,
  Unlock,
  UserCheck,
  UserCog,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { formatMoney } from '@/lib/currencies';
import { formatDisplayDate, getTripDayInfo } from '@/lib/export';
import type {
  ActivityItem,
  ActivityType,
  TripAnalytics,
  TripHydratedPayload,
  TripMember,
  TripRecord,
} from '@/types/trip';
import {
  formatIsoTimestamp,
  generateTripDays,
  getMemberInitials,
  readHydratedResponse,
} from '../expenses/shared';

export interface MembersTabProps {
  trip: TripRecord;
  activities: ActivityItem[];
  analytics?: TripAnalytics;
  activeMember: TripMember;
  onTripUpdated: (payload: TripHydratedPayload) => void;
  onOpenInvite: () => void;
  onSwitchActiveMember: (memberId: string) => void;
  onNavigateToSettle?: () => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const ACTIVITY_STYLE_MAP: Record<
  ActivityType,
  { icon: React.ComponentType<{ className?: string }>; badgeClass: string }
> = {
  trip_created: {
    icon: Compass,
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  trip_updated: {
    icon: Settings,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  trip_closed: {
    icon: Lock,
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-300',
  },
  trip_reopened: {
    icon: Unlock,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  member_joined: {
    icon: UserPlus,
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  member_left: {
    icon: UserMinus,
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  member_updated: {
    icon: UserCog,
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  stop_added: {
    icon: MapPin,
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  stop_updated: {
    icon: MapPin,
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  stop_removed: {
    icon: Trash2,
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  stops_reordered: {
    icon: ArrowUpDown,
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  expense_added: {
    icon: Receipt,
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  expense_updated: {
    icon: Pencil,
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  expense_deleted: {
    icon: Trash2,
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  settlement_updated: {
    icon: Banknote,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
};

export function MembersTab({
  trip,
  activities,
  analytics,
  activeMember,
  onTripUpdated,
  onOpenInvite,
  onSwitchActiveMember,
  onNavigateToSettle,
  onToast,
}: MembersTabProps) {
  const [inlineEditor, setInlineEditor] = useState<{
    memberId: string;
    mode: 'left' | 'join';
    dateValue: string;
  } | null>(null);
  const [mutatingMemberId, setMutatingMemberId] = useState<string | null>(null);

  const isAdmin = activeMember.role === 'admin';
  const adminCount = useMemo(
    () => trip.members.filter((m) => m.role === 'admin').length,
    [trip.members]
  );
  const activeCount = useMemo(
    () => trip.members.filter((m) => m.isActive).length,
    [trip.members]
  );
  const tripDays = useMemo(
    () => generateTripDays(trip.startDate, trip.endDate),
    [trip.startDate, trip.endDate]
  );

  const memberColorMap = useMemo(
    () => new Map(trip.members.map((m) => [m.memberId, m.avatarColor])),
    [trip.members]
  );

  const sortedActivities = useMemo(
    () => [...activities].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [activities]
  );

  const patchMember = async (
    targetMember: TripMember,
    patchBody: Record<string, unknown>,
    successMsg: string
  ) => {
    setMutatingMemberId(targetMember.memberId);
    try {
      const res = await fetch(
        `/api/trips/${encodeURIComponent(trip.tripId)}/members/${encodeURIComponent(
          targetMember.memberId
        )}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            actorMemberId: activeMember.memberId,
            ...patchBody,
          }),
        }
      );

      const hydrated = await readHydratedResponse(
        res,
        `Failed to update ${targetMember.name}.`
      );
      onTripUpdated(hydrated);
      onToast(successMsg, 'success');
      setInlineEditor(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update member.';
      onToast(msg, 'error');
    } finally {
      setMutatingMemberId(null);
    }
  };

  const openEarlyExitEditor = (member: TripMember) => {
    const today = new Date().toISOString().slice(0, 10);
    const joinDay = member.joinedAt.slice(0, 10);
    const endDay = trip.endDate.slice(0, 10);
    const defaultLeft =
      today >= joinDay && today <= endDay
        ? today
        : endDay >= joinDay
          ? endDay
          : joinDay;

    setInlineEditor({
      memberId: member.memberId,
      mode: 'left',
      dateValue: defaultLeft,
    });
  };

  const openJoinDateEditor = (member: TripMember) => {
    setInlineEditor({
      memberId: member.memberId,
      mode: 'join',
      dateValue: member.joinedAt.slice(0, 10),
    });
  };

  const handleSaveInlineEditor = async (member: TripMember) => {
    if (!inlineEditor || inlineEditor.memberId !== member.memberId) return;
    const pickedDate = inlineEditor.dateValue.slice(0, 10);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(pickedDate)) {
      onToast('Please pick a valid YYYY-MM-DD date.', 'error');
      return;
    }

    if (inlineEditor.mode === 'left') {
      if (pickedDate < member.joinedAt.slice(0, 10)) {
        onToast('Exit date cannot be earlier than the member’s join date.', 'error');
        return;
      }
      const dayLabel = getTripDayInfo(pickedDate, trip.startDate).label;
      await patchMember(
        member,
        { leftAt: pickedDate, isActive: false },
        `Marked ${member.name} as left effective ${dayLabel}`
      );
      return;
    }

    if (member.leftAt && pickedDate > member.leftAt.slice(0, 10)) {
      onToast('Join date cannot be later than the member’s exit date.', 'error');
      return;
    }
    const dayLabel = getTripDayInfo(pickedDate, trip.startDate).label;
    await patchMember(
      member,
      { joinedAt: pickedDate },
      `Updated ${member.name}'s effective join date to ${dayLabel}`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-soft">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-brand-indigo" />
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                Trip Members &amp; Timeline
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              <strong className="text-slate-700">{activeCount}</strong> active ·{' '}
              <strong className="text-slate-700">{trip.members.length}</strong> total members ·
              Viewing as <strong className="text-indigo-700">{activeMember.name}</strong> (
              {isAdmin ? 'Trip Admin' : 'Member'})
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenInvite}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-indigo px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-950 transition-colors shrink-0"
          >
            <UserPlus className="h-4 w-4" />
            Invite Member
          </button>
        </div>
      </div>

      {/* Member Cards Grid */}
      <section aria-label="Trip members" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {trip.members.map((member) => {
          const isYou = member.memberId === activeMember.memberId;
          const isMemberAdmin = member.role === 'admin';
          const isBusy = mutatingMemberId === member.memberId;
          const isLastAdmin = isMemberAdmin && adminCount <= 1;
          const memberUnpaidDebts =
            analytics?.settlements.filter(
              (s) => s.fromMemberId === member.memberId && s.status !== 'settled'
            ) ?? [];
          const unpaidMinorTotal = memberUnpaidDebts.reduce(
            (sum, s) => sum + s.amountMinor,
            0
          );
          const hasDebtInReview = memberUnpaidDebts.some((s) => s.status === 'in_review');
          const canTriggerExit = isAdmin || isYou;

          const joinDayInfo = getTripDayInfo(member.joinedAt, trip.startDate);
          const leftDayInfo = member.leftAt
            ? getTripDayInfo(member.leftAt, trip.startDate)
            : null;

          const isEditorOpen = inlineEditor?.memberId === member.memberId;

          return (
            <article
              key={member.memberId}
              className={`rounded-2xl border p-4 transition-all shadow-soft flex flex-col justify-between gap-3.5 ${
                isYou
                  ? 'bg-white border-indigo-300 ring-2 ring-indigo-500/15'
                  : member.isActive
                    ? 'bg-white border-slate-200/90'
                    : 'bg-slate-50/90 border-slate-200'
              }`}
            >
              <div className="space-y-3">
                {/* Top row: Avatar, Name, Role, View-as button */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative shrink-0">
                      <div
                        className="h-11 w-11 rounded-full flex items-center justify-center text-sm font-bold text-white shadow-sm ring-2 ring-white"
                        style={{ backgroundColor: member.avatarColor || '#4F46E5' }}
                        aria-hidden="true"
                      >
                        {getMemberInitials(member.name)}
                      </div>
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white ${
                          member.isActive ? 'bg-emerald-500' : 'bg-slate-400'
                        }`}
                        title={member.isActive ? 'Active' : 'Left / Inactive'}
                      />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-base font-bold text-slate-900 truncate">
                          {member.name}
                        </h3>
                        {member.username && (
                          <span className="font-mono text-xs text-slate-500">
                            @{member.username}
                          </span>
                        )}
                        {isYou && (
                          <span className="inline-flex items-center rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            (You)
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                        {isMemberAdmin ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                            <Crown className="h-3 w-3" />
                            Trip Admin
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                            <UserCheck className="h-3 w-3" />
                            Member
                          </span>
                        )}

                        {leftDayInfo ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                            <UserMinus className="h-3 w-3" />
                            Left from {leftDayInfo.label}
                          </span>
                        ) : !member.isActive ? (
                          <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                            Inactive
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {/* View as Member quick-switch button (Demo Trips only) */}
                  {trip.isDemo && (
                    <button
                      type="button"
                      onClick={() => onSwitchActiveMember(member.memberId)}
                      disabled={isYou}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        isYou
                          ? 'border-indigo-200 bg-indigo-50 text-indigo-700 cursor-default'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-800'
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {isYou ? 'Viewing Now' : 'View as Member'}
                    </button>
                  )}
                </div>

                {/* Timestamps & Effective Dates */}
                <div className="rounded-xl bg-slate-50/80 border border-slate-100 p-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 text-slate-500">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      Effective Join Date
                    </span>
                    <span className="font-semibold text-slate-800">
                      <span className="inline-flex items-center rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[11px] font-bold text-amber-800 mr-1.5">
                        {joinDayInfo.label}
                      </span>
                      {formatDisplayDate(member.joinedAt)}
                    </span>
                  </div>

                  {member.leftAt && (
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1.5 text-slate-500">
                        <UserMinus className="h-3.5 w-3.5 text-rose-400" />
                        Effective Exit Date
                      </span>
                      <span className="font-semibold text-rose-700">
                        {leftDayInfo ? `${leftDayInfo.label} · ` : ''}
                        {formatDisplayDate(member.leftAt)}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-slate-200/70">
                    <span className="inline-flex items-center gap-1.5 text-slate-500">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      Joined System At
                    </span>
                    <span className="font-mono text-[11px] text-slate-600">
                      {formatIsoTimestamp(member.systemJoinedAt)}
                    </span>
                  </div>

                  {member.upiId && (
                    <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-slate-200/70">
                      <span className="text-slate-500">Receiving UPI ID</span>
                      <span className="font-mono text-[11px] font-semibold text-indigo-800">
                        {member.upiId}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Member Exit Guard & Admin Controls */}
              {(isAdmin || (isYou && member.isActive)) && (
                <div className="pt-2 border-t border-slate-100 space-y-2.5">
                  {member.isActive && memberUnpaidDebts.length > 0 && canTriggerExit && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-[11px] text-amber-900">
                      <span>
                        Clear{' '}
                        <strong className="font-mono">
                          {formatMoney(unpaidMinorTotal, trip.baseCurrency)}
                        </strong>{' '}
                        {hasDebtInReview ? '(awaiting recipient confirmation)' : 'in unpaid debts'}{' '}
                        before leaving.
                      </span>
                      {onNavigateToSettle && (
                        <button
                          type="button"
                          onClick={onNavigateToSettle}
                          className="font-bold text-indigo-800 hover:underline shrink-0"
                        >
                          Settle Debts →
                        </button>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-2 flex-wrap">
                    {member.isActive ? (
                      <button
                        type="button"
                        disabled={isBusy || memberUnpaidDebts.length > 0 || (isMemberAdmin && adminCount <= 1 && isYou && !isAdmin)}
                        title={
                          memberUnpaidDebts.length > 0
                            ? 'Pay and confirm all outstanding debts before leaving this trip'
                            : undefined
                        }
                        onClick={() =>
                          isEditorOpen && inlineEditor?.mode === 'left'
                            ? setInlineEditor(null)
                            : openEarlyExitEditor(member)
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/70 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                        {isYou && !isAdmin ? 'Leave Trip' : 'Mark Left / Early Exit'}
                      </button>
                    ) : isAdmin ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          patchMember(
                            member,
                            { leftAt: null, isActive: true },
                            `Reactivated ${member.name}`
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors disabled:opacity-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reactivate
                      </button>
                    ) : null}

                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            isEditorOpen && inlineEditor?.mode === 'join'
                              ? setInlineEditor(null)
                              : openJoinDateEditor(member)
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
                        >
                          <Calendar className="h-3.5 w-3.5 text-slate-500" />
                          Adjust Join Date
                        </button>

                        <button
                          type="button"
                          disabled={isBusy || isLastAdmin}
                          title={
                            isLastAdmin
                              ? 'Cannot demote the last remaining trip admin'
                              : isMemberAdmin
                                ? 'Demote to regular member'
                                : 'Promote to Trip Admin'
                          }
                          onClick={() =>
                            patchMember(
                              member,
                              { role: isMemberAdmin ? 'member' : 'admin' },
                              isMemberAdmin
                                ? `${member.name} is now a Member`
                                : `${member.name} is now a Trip Admin`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50/70 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          {isMemberAdmin ? 'Make Member' : 'Make Admin'}
                        </button>
                      </>
                    )}
                  </div>

                  {/* Inline Date Popover for Mark Left / Adjust Join Date */}
                  {isEditorOpen && inlineEditor && (
                    <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-indigo-950">
                          {inlineEditor.mode === 'left'
                            ? `Set Early Exit Date for ${member.name}`
                            : `Adjust Join Date for ${member.name}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => setInlineEditor(null)}
                          aria-label="Close date editor"
                          className="rounded p-0.5 text-slate-500 hover:text-slate-800"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {tripDays.length > 0 && (
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                          {tripDays.map((day) => {
                            const selected = inlineEditor.dateValue === day.date;
                            const invalidForExit =
                              inlineEditor.mode === 'left' &&
                              day.date < member.joinedAt.slice(0, 10);
                            return (
                              <button
                                key={day.date}
                                type="button"
                                disabled={invalidForExit}
                                onClick={() =>
                                  setInlineEditor((prev) =>
                                    prev ? { ...prev, dateValue: day.date } : prev
                                  )
                                }
                                className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors disabled:opacity-40 ${
                                  selected
                                    ? 'border-brand-indigo bg-brand-indigo text-white'
                                    : 'border-indigo-200 bg-white text-indigo-800 hover:bg-indigo-50'
                                }`}
                              >
                                {day.label}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <div className="flex items-center gap-2 flex-wrap">
                        <input
                          type="date"
                          value={inlineEditor.dateValue}
                          min={
                            inlineEditor.mode === 'left'
                              ? member.joinedAt.slice(0, 10)
                              : undefined
                          }
                          max={
                            inlineEditor.mode === 'join' && member.leftAt
                              ? member.leftAt.slice(0, 10)
                              : undefined
                          }
                          onChange={(e) =>
                            setInlineEditor((prev) =>
                              prev ? { ...prev, dateValue: e.target.value } : prev
                            )
                          }
                          aria-label={
                            inlineEditor.mode === 'left'
                              ? 'Early exit date'
                              : 'Effective join date'
                          }
                          className="flex-1 min-w-[150px] rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
                        />

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSaveInlineEditor(member)}
                          className="inline-flex items-center gap-1 rounded-lg bg-brand-indigo px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-950 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {isBusy ? 'Saving...' : 'Apply'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </section>

      {/* Collaborative Activity Timeline */}
      <section
        aria-label="Collaborative activity timeline"
        className="rounded-3xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-soft space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
              Collaborative Activity Timeline
            </h3>
            <p className="text-xs text-slate-500">
              Audit trail of joins, early exits, route edits, expenses, and settlements.
            </p>
          </div>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600">
            {sortedActivities.length} {sortedActivities.length === 1 ? 'event' : 'events'}
          </span>
        </div>

        {sortedActivities.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
            No activity recorded yet for this trip.
          </div>
        ) : (
          <ol className="relative space-y-3 border-l-2 border-slate-100 ml-3 pl-5">
            {sortedActivities.map((act) => {
              const styleMeta = ACTIVITY_STYLE_MAP[act.type] ?? ACTIVITY_STYLE_MAP.trip_updated;
              const ActIcon = styleMeta.icon;
              const actorColor = memberColorMap.get(act.actorMemberId) ?? '#4F46E5';

              return (
                <li key={act.activityId} className="relative">
                  <span
                    className={`absolute -left-[31px] top-1 flex h-6 w-6 items-center justify-center rounded-full border shadow-sm ${styleMeta.badgeClass}`}
                    aria-hidden="true"
                  >
                    <ActIcon className="h-3 w-3" />
                  </span>

                  <div className="rounded-2xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: actorColor }}
                          aria-hidden="true"
                        />
                        <span className="text-xs font-bold text-slate-900">
                          {act.actorName}
                        </span>
                      </div>
                      <time
                        dateTime={act.createdAt}
                        className="font-mono text-[11px] text-slate-400"
                      >
                        {formatIsoTimestamp(act.createdAt)}
                      </time>
                    </div>
                    <p className="mt-1 text-xs sm:text-sm text-slate-700 leading-snug">
                      {act.message}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}

export default MembersTab;
