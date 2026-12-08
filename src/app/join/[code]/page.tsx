'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Lock,
  LogIn,
  MapPin,
  Shield,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { UserMenu } from '@/components/auth/UserMenu';
import { formatDisplayDate, getTripDayInfo } from '@/lib/export';
import { rememberRecentTrip, setStoredMemberId } from '@/lib/session';
import type { TripHydratedPayload, TripMember } from '@/types/trip';

function enumerateTripDays(startDate: string, endDate: string): { date: string; label: string }[] {
  const days: { date: string; label: string }[] = [];
  const [y1, m1, d1] = startDate.slice(0, 10).split('-').map(Number);
  const [y2, m2, d2] = endDate.slice(0, 10).split('-').map(Number);
  const startUtc = Date.UTC(y1, m1 - 1, d1);
  const endUtc = Date.UTC(y2, m2 - 1, d2);
  const totalDays = Math.min(31, Math.max(1, Math.round((endUtc - startUtc) / 86400000) + 1));

  for (let i = 0; i < totalDays; i++) {
    const dt = new Date(startUtc + i * 86400000).toISOString().slice(0, 10);
    days.push({ date: dt, label: `Day ${i + 1}` });
  }
  return days;
}

export default function JoinTripPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const code = decodeURIComponent(params.code || '').trim();
  const { user, openAuthModal } = useAuth();

  const [payload, setPayload] = useState<TripHydratedPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [joinedAt, setJoinedAt] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const existingMember = useMemo(() => {
    if (!payload || !user) return null;
    return payload.trip.members.find((m) => m.userId === user.userId) ?? null;
  }, [payload, user]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/trips/${encodeURIComponent(code)}`, {
          cache: 'no-store',
        });
        const json = (await res.json()) as TripHydratedPayload & { error?: string };
        if (!res.ok) {
          throw new Error(json.error || `Trip "${code}" not found`);
        }
        if (!active) return;
        setPayload(json);

        const today = new Date().toISOString().slice(0, 10);
        const start = json.trip.startDate.slice(0, 10);
        const end = json.trip.endDate.slice(0, 10);
        setJoinedAt(today >= start && today <= end ? today : start);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load trip invite');
      } finally {
        if (active) setLoading(false);
      }
    }
    if (code) load();
    return () => {
      active = false;
    };
  }, [code]);

  const tripDays = useMemo(() => {
    if (!payload) return [];
    return enumerateTripDays(payload.trip.startDate, payload.trip.endDate);
  }, [payload]);

  const handleJoinNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payload) return;
    if (!payload.trip.isDemo && !user) {
      openAuthModal({
        tab: 'signup',
        title: 'Sign in or create an account to join',
        subtitle:
          'Real trips bind your full name, @username, and receiving UPI ID to your member profile.',
      });
      return;
    }
    const effectiveName = user ? user.fullName : name.trim();
    if (!effectiveName) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch('/api/trips/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          joinCode: payload.trip.joinCode,
          name: effectiveName,
          joinedAt,
        }),
      });
      const json = (await res.json()) as TripHydratedPayload & {
        joinedMember?: TripMember;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || 'Could not join trip');
      }
      if (json.joinedMember) {
        setStoredMemberId(json.trip.tripId, json.joinedMember.memberId);
      }
      rememberRecentTrip(json.trip.tripId);
      router.push(`/trips/${json.trip.tripId}`);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to join trip');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReclaimMember = async (member: TripMember) => {
    if (!payload) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch('/api/trips/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          joinCode: payload.trip.joinCode,
          name: member.name,
          reclaimMemberId: member.memberId,
        }),
      });
      const json = (await res.json()) as TripHydratedPayload & {
        joinedMember?: TripMember;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || 'Could not enter trip');
      }
      setStoredMemberId(json.trip.tripId, member.memberId);
      rememberRecentTrip(json.trip.tripId);
      router.push(`/trips/${json.trip.tripId}`);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to reclaim profile');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFBF5]">
      <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2 text-sm font-semibold text-indigo-950">
            <img src="/images/logo-mark.svg" alt="TripSplit" className="h-8 w-8 rounded-lg" />
            <span>TripSplit</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-950"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All Trips
            </Link>
            <UserMenu compact />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        {loading ? (
          <div className="space-y-4">
            <div className="h-44 animate-pulse rounded-3xl border border-slate-200 bg-white p-6" />
            <div className="h-72 animate-pulse rounded-3xl border border-slate-200 bg-white p-6" />
          </div>
        ) : error || !payload ? (
          <div className="rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-soft">
            <img src="/images/empty-trips.svg" alt="Not found" className="mx-auto w-48 mb-4" />
            <h1 className="text-xl font-bold text-indigo-950">Invite Link Invalid or Expired</h1>
            <p className="mt-2 text-sm text-slate-600">{error || 'Could not locate this trip.'}</p>
            <Link
              href="/"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-950 px-5 py-2.5 text-sm font-semibold text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Return to TripSplit Home
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Trip Overview Card */}
            <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-soft">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-800">
                  <UserPlus className="h-3.5 w-3.5" />
                  Trip Invitation · {payload.trip.joinCode}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                    payload.trip.status === 'closed'
                      ? 'bg-indigo-100 text-indigo-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {payload.trip.status === 'closed' ? 'Closed Trip' : 'Ongoing Active Trip'}
                </span>
              </div>

              <h1 className="text-2xl font-extrabold text-indigo-950 sm:text-3xl">
                {payload.trip.name}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-600">
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-orange-500" />
                  <span>
                    {formatDisplayDate(payload.trip.startDate)} –{' '}
                    {formatDisplayDate(payload.trip.endDate)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-teal-600" />
                  <span>{payload.trip.members.length} members</span>
                </div>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                  {payload.trip.baseCurrency}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                {payload.trip.stops.map((stop, idx) => (
                  <React.Fragment key={stop.stopId}>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-indigo-950">
                      <MapPin className="h-3 w-3 text-orange-500" />
                      {stop.name}
                    </span>
                    {idx < payload.trip.stops.length - 1 && (
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </section>

            {/* Join / Reclaim Grid */}
            {!payload.trip.isDemo && !user ? (
              <section className="rounded-3xl border border-indigo-200 bg-white p-7 shadow-soft">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="max-w-xl">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-800">
                      <Lock className="h-3.5 w-3.5" />
                      Authenticated Member Invite
                    </span>
                    <h2 className="mt-3 text-xl font-bold text-indigo-950">
                      Log In or Sign Up to Join This Trip
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      Real trips bind your full name, <span className="font-mono font-semibold">@username</span>,
                      and optional receiving UPI ID to your member profile so expenses, reviews,
                      and debt clearance stay protected.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        openAuthModal({
                          tab: 'signup',
                          title: `Create an account to join ${payload.trip.name}`,
                          subtitle: 'Your full name, @username, and optional UPI ID will be linked.',
                        })
                      }
                      className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-orange-500 transition-colors"
                    >
                      <UserPlus className="h-4 w-4" />
                      Create Account
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openAuthModal({
                          tab: 'login',
                          title: `Log in to join ${payload.trip.name}`,
                          subtitle: 'Use your @username and password to enter this trip.',
                        })
                      }
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <LogIn className="h-4 w-4" />
                      Log In
                    </button>
                  </div>
                </div>
              </section>
            ) : user && existingMember ? (
              <section className="rounded-3xl border border-teal-200 bg-white p-7 shadow-soft">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-800">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Already a Member
                    </span>
                    <h2 className="mt-3 text-xl font-bold text-indigo-950">
                      You are already in this trip!
                    </h2>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-700">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
                        style={{ backgroundColor: existingMember.avatarColor }}
                      >
                        {existingMember.name.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="font-bold text-indigo-950">{existingMember.name}</span>
                      <span className="font-mono text-xs text-slate-500">@{user.username}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          existingMember.role === 'admin'
                            ? 'bg-indigo-950 text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {existingMember.role === 'admin' ? 'Trip Admin' : 'Member'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setStoredMemberId(payload.trip.tripId, existingMember.memberId);
                      rememberRecentTrip(payload.trip.tripId);
                      router.push(`/trips/${payload.trip.tripId}`);
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-950 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-900 transition-colors shrink-0"
                  >
                    Open Trip Workspace
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </section>
            ) : (
              <div className="grid gap-6 md:grid-cols-12">
                <section
                  className={`${
                    payload.trip.isDemo ? 'md:col-span-7' : 'md:col-span-12'
                  } rounded-3xl border border-slate-200 bg-white p-6 shadow-soft`}
                >
                  <h2 className="text-lg font-bold text-indigo-950 flex items-center gap-2">
                    <UserPlus className="h-5 w-5 text-orange-600" />
                    Join as a New Trip Member
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Your exact join timestamp is logged automatically. Any group expenses dated before your join date will exclude you by default.
                  </p>

                  <form onSubmit={handleJoinNew} className="mt-5 space-y-4">
                    {submitError && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                        {submitError}
                      </div>
                    )}

                    {user ? (
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Signed-In Member Profile
                        </label>
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-sm">
                          <span className="font-semibold text-indigo-950">
                            Joining as {user.fullName}{' '}
                            <span className="font-mono text-xs font-medium text-indigo-700">
                              @{user.username}
                            </span>
                          </span>
                          <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 border border-indigo-200">
                            Verified Account
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Your Name *
                        </label>
                        <input
                          required
                          minLength={1}
                          maxLength={60}
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="e.g., Neha"
                          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Joining From Date / Trip Day
                      </label>
                      <input
                        type="date"
                        value={joinedAt}
                        onChange={(e) => setJoinedAt(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                      {tripDays.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {tripDays.slice(0, 10).map((d) => (
                            <button
                              key={d.date}
                              type="button"
                              onClick={() => setJoinedAt(d.date)}
                              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                                joinedAt === d.date
                                  ? 'bg-indigo-950 text-white'
                                  : 'bg-slate-100 text-slate-700 hover:bg-orange-100 hover:text-orange-800'
                              }`}
                            >
                              {d.label}
                            </button>
                          ))}
                        </div>
                      )}
                      {joinedAt && (
                        <p className="mt-1.5 text-[11px] font-medium text-teal-700">
                          Effective from {getTripDayInfo(joinedAt, payload.trip.startDate).label} (
                          {formatDisplayDate(joinedAt)})
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || (!user && !name.trim())}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-orange-500 disabled:opacity-60 transition-colors"
                    >
                      {submitting ? 'Joining Trip...' : 'Join Trip & Open Workspace'}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </form>
                </section>

                {payload.trip.isDemo && (
                  <section className="md:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
                    <h2 className="text-lg font-bold text-indigo-950 flex items-center gap-2">
                      <UserCheck className="h-5 w-5 text-teal-600" />
                      Already in Group?
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Demo Sandbox: select a traveler profile to explore from this device.
                    </p>

                    <div className="mt-4 space-y-2.5">
                      {payload.trip.members.map((member) => (
                        <button
                          key={member.memberId}
                          type="button"
                          disabled={submitting}
                          onClick={() => handleReclaimMember(member)}
                          className="w-full flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 text-left hover:border-indigo-300 hover:bg-indigo-50/50 transition-all"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                              style={{ backgroundColor: member.avatarColor }}
                            >
                              {member.name.slice(0, 2).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate text-sm font-bold text-indigo-950">
                                  {member.name}
                                </span>
                                {member.role === 'admin' && (
                                  <Shield className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500">
                                Joined {getTripDayInfo(member.joinedAt, payload.trip.startDate).label}
                                {member.leftAt
                                  ? ` · Left ${getTripDayInfo(member.leftAt, payload.trip.startDate).label}`
                                  : ''}
                              </p>
                            </div>
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                        </button>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
