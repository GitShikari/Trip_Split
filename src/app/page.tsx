'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Copy,
  Database,
  GitBranch,
  MapPin,
  Plus,
  RefreshCw,
  Route,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { CURRENCY_META, formatMoney } from '@/lib/currencies';
import { formatDisplayDate } from '@/lib/export';
import { getRecentTripIds, rememberRecentTrip, setStoredMemberId } from '@/lib/session';
import {
  SUPPORTED_CURRENCIES,
  TRAVEL_MODE_META,
  TRAVEL_MODES,
  type SupportedCurrency,
  type TravelMode,
  type TripHydratedPayload,
  type TripSummaryCard,
} from '@/types/trip';
import { useAuth } from '@/components/auth/AuthProvider';
import { UserMenu } from '@/components/auth/UserMenu';

interface HealthStatus {
  ok: boolean;
  database: 'mongodb' | 'local-fallback';
  connected: boolean;
  message: string;
}

function getDefaultDates() {
  const start = new Date();
  const end = new Date(start.getTime() + 4 * 24 * 60 * 60 * 1000);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
}

export default function HomePage() {
  const router = useRouter();
  const { user, openAuthModal } = useAuth();
  const [trips, setTrips] = useState<TripSummaryCard[]>([]);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'mine' | 'active' | 'closed' | 'recent'>('all');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [cloningSlug, setCloningSlug] = useState<string | null>(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const defaultDates = useMemo(() => getDefaultDates(), []);
  const [formName, setFormName] = useState('');
  const [formCreator, setFormCreator] = useState('');
  const [formOrigin, setFormOrigin] = useState('');
  const [formDestination, setFormDestination] = useState('');
  const [formStartDate, setFormStartDate] = useState(defaultDates.startDate);
  const [formEndDate, setFormEndDate] = useState(defaultDates.endDate);
  const [formCurrency, setFormCurrency] = useState<SupportedCurrency>('INR');
  const [formMode, setFormMode] = useState<TravelMode>('train');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const loadTrips = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tripsRes, healthRes] = await Promise.all([
        fetch('/api/trips', { cache: 'no-store' }),
        fetch('/api/health', { cache: 'no-store' }),
      ]);
      if (!tripsRes.ok) {
        const body = (await tripsRes.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || 'Failed to load trips');
      }
      const tripsJson = (await tripsRes.json()) as { trips?: TripSummaryCard[] };
      setTrips(tripsJson.trips ?? []);

      if (healthRes.ok) {
        const healthJson = (await healthRes.json()) as HealthStatus;
        setHealth(healthJson);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach TripSplit server');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setRecentIds(getRecentTripIds());
    loadTrips();
  }, [loadTrips, user?.userId]);

  useEffect(() => {
    if (user?.fullName && isCreateOpen) {
      setFormCreator(user.fullName);
    }
  }, [user?.fullName, isCreateOpen]);

  const handleOpenCreateTrip = () => {
    if (!user) {
      openAuthModal({
        tab: 'signup',
        title: 'Sign in or create an account to host a trip',
        subtitle: 'Your full name and @username become your Trip Admin identity.',
        onSuccess: () => setIsCreateOpen(true),
      });
      return;
    }
    setFormCreator(user.fullName);
    setIsCreateOpen(true);
  };

  const filteredTrips = useMemo(() => {
    if (filter === 'mine') return trips.filter((t) => t.isMember);
    if (filter === 'active') return trips.filter((t) => t.status === 'active');
    if (filter === 'closed') return trips.filter((t) => t.status === 'closed');
    if (filter === 'recent') return trips.filter((t) => recentIds.includes(t.tripId));
    return trips;
  }, [trips, filter, recentIds]);

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCodeInput.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/join/${encodeURIComponent(cleaned)}`);
  };

  const handleCreateTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setCreating(true);
    try {
      const res = await fetch('/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formName.trim(),
          creatorName: (user?.fullName ?? formCreator).trim(),
          origin: formOrigin.trim(),
          destination: formDestination.trim(),
          startDate: formStartDate,
          endDate: formEndDate,
          baseCurrency: formCurrency,
          initialTravelMode: formMode,
        }),
      });
      const json = (await res.json()) as TripHydratedPayload & { error?: string };
      if (!res.ok) {
        throw new Error(json.error || 'Could not create trip');
      }
      const creatorMember = json.trip.members[0];
      if (creatorMember) {
        setStoredMemberId(json.trip.tripId, creatorMember.memberId);
      }
      rememberRecentTrip(json.trip.tripId);
      router.push(`/trips/${json.trip.tripId}`);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create trip');
    } finally {
      setCreating(false);
    }
  };

  const handleCloneDemo = async (demo: TripSummaryCard) => {
    if (!demo.demoSlug) return;
    setCloningSlug(demo.demoSlug);
    try {
      const res = await fetch('/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `${demo.name} (Copy)`,
          origin: demo.origin,
          destination: demo.destination,
          startDate: demo.startDate,
          endDate: demo.endDate,
          baseCurrency: demo.baseCurrency,
          creatorName: 'Aman',
          initialTravelMode: 'car',
          cloneDemoSlug: demo.demoSlug,
        }),
      });
      const json = (await res.json()) as TripHydratedPayload & { error?: string };
      if (!res.ok) {
        throw new Error(json.error || 'Could not clone demo trip');
      }
      const admin = json.trip.members.find((m) => m.role === 'admin') ?? json.trip.members[0];
      if (admin) {
        setStoredMemberId(json.trip.tripId, admin.memberId);
      }
      rememberRecentTrip(json.trip.tripId);
      router.push(`/trips/${json.trip.tripId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clone demo trip');
    } finally {
      setCloningSlug(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-[#FFFBF5]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <img
              src="/images/logo-mark.svg"
              alt="TripSplit"
              className="h-9 w-9 rounded-xl shadow-sm transition-transform group-hover:scale-105"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-extrabold tracking-tight text-indigo-950">
                  TripSplit
                </span>
                <span className="hidden rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-semibold text-orange-700 sm:inline-block">
                  Multi-Stop & Smart Settle
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Plan together · Split fairly · Settle cleanly
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            <form onSubmit={handleJoinSubmit} className="hidden md:flex items-center">
              <div className="flex items-center rounded-xl border border-slate-300 bg-white pl-3 pr-1 py-1 shadow-sm focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20">
                <input
                  type="text"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value)}
                  placeholder="Join code (RAJ2026)"
                  aria-label="Trip join code"
                  className="w-36 bg-transparent text-xs font-medium uppercase tracking-wider text-slate-800 placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-indigo-950 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
                >
                  Join
                </button>
              </div>
            </form>

            <UserMenu />
            <button
              type="button"
              onClick={handleOpenCreateTrip}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-950 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-900 active:scale-[0.99] transition-all"
            >
              <Plus className="h-4 w-4 text-orange-400" />
              New Trip
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-orange-100/80 bg-gradient-to-b from-[#FFFBF5] via-orange-50/40 to-[#FFFBF5]">
          <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:py-14">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-orange-700 shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-orange-500" />
                Built for Real Group Trips · Zero Floating-Point Drift
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight text-indigo-950 sm:text-5xl sm:leading-[1.1]">
                Plan multi-stop trips.{' '}
                <span className="bg-gradient-to-r from-orange-600 to-amber-500 bg-clip-text text-transparent">
                  Split every rupee fairly.
                </span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Build shared multi-stop routes with trains, cabs, flights, and scooters. Automatically protect late joiners and early leavers, and close with mathematically minimized settlements.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleOpenCreateTrip}
                  className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white shadow-soft hover:bg-orange-500 active:scale-[0.99] transition-all"
                >
                  <Plus className="h-4 w-4" />
                  Create a Trip
                </button>

                <Link
                  href="/trips/trip-rajasthan-demo"
                  className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-white px-5 py-3 text-sm font-semibold text-indigo-950 shadow-sm hover:border-indigo-300 hover:bg-indigo-50/60 transition-all"
                >
                  Open Live Rajasthan Demo
                  <ArrowRight className="h-4 w-4 text-orange-600" />
                </Link>
              </div>

              {/* Mobile join box */}
              <form onSubmit={handleJoinSubmit} className="flex md:hidden items-center gap-2 pt-1">
                <input
                  type="text"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value)}
                  placeholder="Enter join code (e.g. RAJ2026)"
                  aria-label="Trip join code"
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm uppercase tracking-wider text-slate-900 placeholder:normal-case placeholder:tracking-normal focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-950 px-4 py-2.5 text-sm font-semibold text-white"
                >
                  Join
                </button>
              </form>

              <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
                {[
                  { icon: Route, label: 'Mid-Route Stops' },
                  { icon: Users, label: 'Late-Joiner Safe' },
                  { icon: ShieldCheck, label: 'Exact Paise Math' },
                  { icon: GitBranch, label: 'Bitmask-DP Settle' },
                ].map((feat) => (
                  <div
                    key={feat.label}
                    className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white/80 px-3 py-2 text-xs font-semibold text-slate-700"
                  >
                    <feat.icon className="h-4 w-4 shrink-0 text-teal-600" />
                    <span className="truncate">{feat.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-3xl border border-orange-100 bg-white p-2.5 shadow-elevated">
                <img
                  src="/images/hero-journey.svg"
                  alt="TripSplit multi-stop journey and smart settlement visualization"
                  className="w-full h-auto rounded-2xl"
                />
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="font-semibold text-slate-800">Pre-seeded Walkthroughs Ready</span>
                  </div>
                  <span className="font-mono text-[11px] text-indigo-700">
                    Code: RAJ2026 · GOA2026
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Trips & Demos Directory */}
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-indigo-950">
                Collaborative Trips & Live Demos
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Jump into a pre-filled scenario, join by invite code, or clone a fresh editable copy.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {health && (
                <div
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                    health.database === 'mongodb' && health.connected
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-indigo-200 bg-indigo-50 text-indigo-700'
                  }`}
                >
                  <Database className="h-3.5 w-3.5" />
                  {health.database === 'mongodb' ? 'MongoDB Atlas Live' : 'Local Persistent Store'}
                </div>
              )}

              <button
                type="button"
                onClick={loadTrips}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2 mb-6">
            {(
              [
                { id: 'all', label: `All Trips (${trips.length})` },
                ...(user
                  ? [
                      {
                        id: 'mine' as const,
                        label: `My Trips (${trips.filter((t) => t.isMember).length})`,
                      },
                    ]
                  : []),
                {
                  id: 'active',
                  label: `Active (${trips.filter((t) => t.status === 'active').length})`,
                },
                {
                  id: 'closed',
                  label: `Settled & Closed (${trips.filter((t) => t.status === 'closed').length})`,
                },
                {
                  id: 'recent',
                  label: `My Recent (${trips.filter((t) => recentIds.includes(t.tripId)).length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                  filter === tab.id
                    ? 'bg-indigo-950 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Error State */}
          {error && (
            <div className="mb-6 flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              <span>{error}</span>
              <button
                type="button"
                onClick={loadTrips}
                className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-rose-700 border border-rose-200 hover:bg-rose-100"
              >
                Retry
              </button>
            </div>
          )}

          {/* Loading Skeleton */}
          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div className="h-5 w-24 rounded bg-slate-200 mb-4" />
                  <div className="h-6 w-3/4 rounded bg-slate-200 mb-3" />
                  <div className="h-4 w-1/2 rounded bg-slate-100 mb-8" />
                  <div className="grid grid-cols-3 gap-2">
                    <div className="h-12 rounded-xl bg-slate-100" />
                    <div className="h-12 rounded-xl bg-slate-100" />
                    <div className="h-12 rounded-xl bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredTrips.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <img
                src="/images/empty-trips.svg"
                alt="No trips found"
                className="w-56 h-auto mb-4"
              />
              <h3 className="text-lg font-bold text-indigo-950">No trips match this filter</h3>
              <p className="mt-1 max-w-md text-sm text-slate-500">
                Create your own multi-stop group trip in seconds or switch back to All Trips to explore the pre-filled Rajasthan & Goa journeys.
              </p>
              <div className="mt-5 flex gap-3">
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Show All Trips
                </button>
                <button
                  type="button"
                  onClick={handleOpenCreateTrip}
                  className="rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-500"
                >
                  Create Trip
                </button>
              </div>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredTrips.map((trip) => (
                <article
                  key={trip.tripId}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-soft hover:border-indigo-300 hover:shadow-elevated transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            trip.status === 'closed'
                              ? 'bg-indigo-100 text-indigo-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          {trip.status === 'closed' ? 'Closed & Settled' : 'Active Trip'}
                        </span>
                        {trip.isDemo && (
                          <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-semibold text-orange-800">
                            Demo
                          </span>
                        )}
                        {trip.isMember && (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              trip.myRole === 'admin'
                                ? 'bg-indigo-950 text-white'
                                : 'bg-teal-100 text-teal-800'
                            }`}
                          >
                            {trip.myRole === 'admin' ? 'Admin' : 'Member'}
                          </span>
                        )}
                      </div>
                      <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                        {trip.joinCode}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-indigo-950 group-hover:text-orange-600 transition-colors">
                      {trip.name}
                    </h3>

                    <div className="mt-2 flex items-center gap-1.5 text-sm font-medium text-slate-700">
                      <MapPin className="h-4 w-4 shrink-0 text-orange-500" />
                      <span className="truncate">
                        {trip.origin} → {trip.destination}
                      </span>
                      <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                        {trip.stopCount} stops
                      </span>
                    </div>

                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
                      <Calendar className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {formatDisplayDate(trip.startDate)} – {formatDisplayDate(trip.endDate)}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
                      <div>
                        <p className="text-[11px] font-medium text-slate-500">Members</p>
                        <p className="mt-0.5 text-sm font-bold text-indigo-950">
                          {trip.memberCount}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-medium text-slate-500">Expenses</p>
                        <p className="mt-0.5 text-sm font-bold text-indigo-950">
                          {trip.expenseCount}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-medium text-slate-500">Total Spend</p>
                        <p className="mt-0.5 font-money text-sm font-bold text-teal-700">
                          {formatMoney(trip.totalTripCostMinor, trip.baseCurrency)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    <Link
                      href={`/trips/${trip.tripId}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-900 transition-colors"
                    >
                      Open Workspace
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>

                    <Link
                      href={`/join/${trip.joinCode}`}
                      className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Join Link
                    </Link>

                    {trip.demoSlug && (
                      <button
                        type="button"
                        disabled={cloningSlug === trip.demoSlug}
                        onClick={() => handleCloneDemo(trip)}
                        title="Create an isolated fresh editable copy of this demo trip"
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50/70 px-3 py-1.5 text-xs font-semibold text-orange-800 hover:bg-orange-100 disabled:opacity-60 transition-colors"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        {cloningSlug === trip.demoSlug
                          ? 'Cloning Fresh Copy...'
                          : 'Clone Fresh Editable Copy'}
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* How TripSplit Works Strip */}
        <section className="border-t border-slate-200/80 bg-white/80 py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <h2 className="text-lg font-bold text-indigo-950 mb-5">
              Engineered for Real-World Group Trip Edge Cases
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: Route,
                  title: 'Dynamic Multi-Stop Routes',
                  desc: 'Insert intermediate stops anywhere between origin and destination, reorder stops, and choose from 8 travel modes per leg.',
                },
                {
                  icon: Users,
                  title: 'Mid-Trip Join & Early Exit',
                  desc: 'Late joiners are protected from earlier bills by default; departing members skip future expenses unless Admin overrides.',
                },
                {
                  icon: Wallet,
                  title: 'Exact Minor-Unit Splits',
                  desc: 'Equal, Exact, and Shares splits run in integer paise/cents so ₹100 / 3 always adds up to ₹100.00 to the last unit.',
                },
                {
                  icon: CheckCircle2,
                  title: 'Bitmask-DP Debt Minimization',
                  desc: 'Cancels circular debts (A→B→C→A) and decomposes zero-sum groups to guarantee minimal settlement transfers.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200/80 bg-[#FFFBF5] p-4"
                >
                  <item.icon className="h-5 w-5 text-orange-600 mb-2" />
                  <h3 className="text-sm font-bold text-indigo-950">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Create Trip Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-elevated">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold text-indigo-950">Create a Collaborative Trip</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  You will start as Trip Admin and get a shareable invite link right away.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                aria-label="Close modal"
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTrip} className="mt-5 space-y-4">
              {createError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {createError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Trip Name *
                  </label>
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g., Rajasthan Winter Circuit"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Trip Admin Account
                  </label>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-sm">
                    <span className="font-semibold text-indigo-950">
                      Hosting as {user?.fullName ?? formCreator}
                      {user?.username ? (
                        <span className="ml-1.5 font-mono text-xs font-medium text-indigo-700">
                          @{user.username}
                        </span>
                      ) : null}
                    </span>
                    <span className="rounded-full bg-indigo-950 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      Trip Admin
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Origin City *
                  </label>
                  <input
                    required
                    minLength={2}
                    value={formOrigin}
                    onChange={(e) => setFormOrigin(e.target.value)}
                    placeholder="e.g., Delhi"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Destination City *
                  </label>
                  <input
                    required
                    minLength={2}
                    value={formDestination}
                    onChange={(e) => setFormDestination(e.target.value)}
                    placeholder="e.g., Udaipur"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Start Date *
                  </label>
                  <input
                    required
                    type="date"
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    End Date *
                  </label>
                  <input
                    required
                    type="date"
                    min={formStartDate}
                    value={formEndDate}
                    onChange={(e) => setFormEndDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Base Currency
                  </label>
                  <select
                    value={formCurrency}
                    onChange={(e) => setFormCurrency(e.target.value as SupportedCurrency)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    {SUPPORTED_CURRENCIES.map((code) => (
                      <option key={code} value={code}>
                        {code} ({CURRENCY_META[code].symbol}) — {CURRENCY_META[code].name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Initial Travel Mode
                  </label>
                  <select
                    value={formMode}
                    onChange={(e) => setFormMode(e.target.value as TravelMode)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    {TRAVEL_MODES.map((mode) => (
                      <option key={mode} value={mode}>
                        {TRAVEL_MODE_META[mode].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-500 disabled:opacity-60"
                >
                  {creating ? 'Creating Trip...' : 'Launch Trip Workspace'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
