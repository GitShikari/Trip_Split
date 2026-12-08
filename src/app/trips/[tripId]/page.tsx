'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  Lock,
  LogIn,
  MapPin,
  Plus,
  Receipt,
  RefreshCw,
  Share2,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { SettlementAnalyticsTab } from '@/components/analytics/SettlementAnalyticsTab';
import { useAuth } from '@/components/auth/AuthProvider';
import { UserMenu } from '@/components/auth/UserMenu';
import { DemoRoomTour } from '@/components/demo/DemoRoomTour';
import { ExpensesTab } from '@/components/expenses/ExpensesTab';
import { LiveBalancesBar } from '@/components/expenses/LiveBalancesBar';
import { InviteModal } from '@/components/members/InviteModal';
import { MembersTab } from '@/components/members/MembersTab';
import { RoutePlannerTab } from '@/components/route/RoutePlannerTab';
import { formatMoney } from '@/lib/currencies';
import { formatDisplayDate } from '@/lib/export';
import {
  getStoredMemberId,
  hasSeenDemoTour,
  markDemoTourSeen,
  rememberRecentTrip,
  resolveActiveMember,
  setStoredMemberId,
} from '@/lib/session';
import type { TripHydratedPayload } from '@/types/trip';

type WorkspaceTab = 'route' | 'expenses' | 'members' | 'analytics';

interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export default function TripWorkspacePage() {
  const params = useParams<{ tripId: string }>();
  const tripId = decodeURIComponent(params.tripId || '').trim();
  const { user, loading: authLoading, openAuthModal } = useAuth();

  const [payload, setPayload] = useState<TripHydratedPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('route');
  const [preferredMemberId, setPreferredMemberId] = useState<string | null>(null);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [quickAddSignal, setQuickAddSignal] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [isTourOpen, setIsTourOpen] = useState(false);

  const toastCounterRef = useRef(1);
  const payloadRef = useRef<TripHydratedPayload | null>(null);
  const initialTabSetRef = useRef(false);
  const lastAuthUserRef = useRef<string | null | undefined>(undefined);
  const tourAutoCheckedRef = useRef(false);
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    payloadRef.current = payload;
  }, [payload]);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'info') => {
      const id = toastCounterRef.current++;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const fetchFullTrip = useCallback(
    async (silent = false) => {
      if (!tripId) return;
      if (!silent) setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/trips/${encodeURIComponent(tripId)}`, {
          cache: 'no-store',
        });
        const json = (await res.json()) as TripHydratedPayload & { error?: string };
        if (!res.ok) {
          throw new Error(json.error || 'Could not load trip');
        }
        setPayload(json);
        rememberRecentTrip(json.trip.tripId);

        const stored = getStoredMemberId(json.trip.tripId);
        setPreferredMemberId((prev) => prev ?? stored);

        if (!initialTabSetRef.current) {
          initialTabSetRef.current = true;
          if (json.trip.status === 'closed') {
            setActiveTab('analytics');
          }
        }
      } catch (err) {
        if (!silent) {
          setError(err instanceof Error ? err.message : 'Unable to load trip');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [tripId]
  );

  useEffect(() => {
    fetchFullTrip(false);
  }, [fetchFullTrip]);

  useEffect(() => {
    if (authLoading) return;
    const nextUserId = user?.userId ?? null;
    if (lastAuthUserRef.current === undefined) {
      lastAuthUserRef.current = nextUserId;
      return;
    }
    if (lastAuthUserRef.current !== nextUserId) {
      lastAuthUserRef.current = nextUserId;
      fetchFullTrip(Boolean(payloadRef.current));
    }
  }, [authLoading, user?.userId, fetchFullTrip]);

  const syncNow = useCallback(async () => {
    const current = payloadRef.current;
    if (!current) return;
    setSyncing(true);
    try {
      const res = await fetch(
        `/api/trips/${encodeURIComponent(current.trip.tripId)}/sync?sinceRev=${current.trip.revision}`,
        { cache: 'no-store' }
      );
      if (!res.ok) return;
      const data = (await res.json()) as {
        changed: boolean;
        revision: number;
        payload?: TripHydratedPayload;
      };
      if (data.changed && data.payload) {
        const prevStatus = current.trip.status;
        setPayload(data.payload);
        if (prevStatus === 'active' && data.payload.trip.status === 'closed') {
          setActiveTab('analytics');
          showToast('Trip was closed by Admin — showing End-of-Trip Settlement.', 'info');
        }
      }
    } catch {
      // Ignore transient background sync hiccups
    } finally {
      setSyncing(false);
    }
  }, [showToast]);

  // BroadcastChannel instant multi-tab sync + 2.5s server revision polling
  useEffect(() => {
    if (!payload?.trip.tripId) return;
    const canonicalId = payload.trip.tripId;

    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(`tripsplit_${canonicalId}`);
      channelRef.current = bc;
      bc.onmessage = (event: MessageEvent<{ revision?: number }>) => {
        const currentRev = payloadRef.current?.trip.revision ?? 0;
        if (event.data?.revision && event.data.revision > currentRev) {
          syncNow();
        }
      };
    }

    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        syncNow();
      }
    }, 2500);

    return () => {
      clearInterval(timer);
      if (channelRef.current) {
        channelRef.current.close();
        channelRef.current = null;
      }
    };
  }, [payload?.trip.tripId, syncNow]);

  const activeMember = useMemo(() => {
    if (!payload) return null;
    if (!payload.trip.isDemo) {
      if (!user) return null;
      return payload.trip.members.find((m) => m.userId === user.userId) ?? null;
    }
    if (preferredMemberId) {
      return resolveActiveMember(payload.trip.members, preferredMemberId);
    }
    if (user) {
      const matched = payload.trip.members.find((m) => m.userId === user.userId);
      if (matched) return matched;
    }
    return resolveActiveMember(payload.trip.members, null);
  }, [payload, user, preferredMemberId]);

  useEffect(() => {
    if (loading || !payload || !activeMember || !payload.trip.isDemo) return;
    if (tourAutoCheckedRef.current) return;
    tourAutoCheckedRef.current = true;
    if (!hasSeenDemoTour()) {
      const timer = setTimeout(() => {
        setIsTourOpen(true);
      }, 450);
      return () => clearTimeout(timer);
    }
  }, [loading, payload, activeMember]);

  const handleCloseTour = useCallback(() => {
    markDemoTourSeen();
    setIsTourOpen(false);
  }, []);

  const handleTripUpdated = useCallback(
    (nextPayload: TripHydratedPayload) => {
      const prevStatus = payloadRef.current?.trip.status;
      setPayload(nextPayload);
      if (prevStatus === 'active' && nextPayload.trip.status === 'closed') {
        setActiveTab('analytics');
      }
      try {
        channelRef.current?.postMessage({ revision: nextPayload.trip.revision });
      } catch {
        // Ignore closed channel
      }
    },
    []
  );

  const handleSwitchActiveMember = useCallback(
    (memberId: string) => {
      if (!payload) return;
      setPreferredMemberId(memberId);
      setStoredMemberId(payload.trip.tripId, memberId);
      const found = payload.trip.members.find((m) => m.memberId === memberId);
      if (found) {
        showToast(`Switched active view to ${found.name} (${found.role})`, 'info');
      }
    },
    [payload, showToast]
  );

  const handleQuickExpense = () => {
    if (payload?.trip.status === 'closed') {
      showToast('Reopen the trip in Analysis & Settle to add new expenses.', 'info');
      return;
    }
    setActiveTab('expenses');
    setQuickAddSignal((n) => n + 1);
  };

  if (loading || (payload && !payload.trip.isDemo && authLoading)) {
    return (
      <div className="min-h-screen bg-[#FFFBF5] p-4 sm:p-6">
        <div className="mx-auto max-w-7xl space-y-5">
          <div className="h-20 animate-pulse rounded-2xl bg-white border border-slate-200" />
          <div className="h-28 animate-pulse rounded-2xl bg-white border border-slate-200" />
          <div className="h-96 animate-pulse rounded-3xl bg-white border border-slate-200" />
        </div>
      </div>
    );
  }

  if (error || !payload) {
    return (
      <div className="min-h-screen bg-[#FFFBF5] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-soft">
          <img src="/images/empty-trips.svg" alt="Trip not found" className="mx-auto w-44 mb-4" />
          <h1 className="text-xl font-bold text-indigo-950">Trip Not Found</h1>
          <p className="mt-2 text-sm text-slate-600">
            {error || 'This trip could not be loaded or may have been deleted.'}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-950 px-5 py-2.5 text-sm font-semibold text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
            <button
              type="button"
              onClick={() => fetchFullTrip(false)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!activeMember) {
    return (
      <div className="min-h-screen bg-[#FFFBF5] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl border border-indigo-200 bg-white p-8 text-center shadow-soft">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-indigo-950">
            {user ? `You are not a member of ${payload.trip.name}` : 'Sign in to access this trip'}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {user
              ? `Signed in as ${user.fullName} (@${user.username}). Join with the trip invite code to add expenses and view member permissions.`
              : `Members on ${payload.trip.name} sign in with their @username and password so roles, payments, and settlements stay locked to each person.`}
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            {!user ? (
              <button
                type="button"
                onClick={() =>
                  openAuthModal({
                    tab: 'login',
                    title: `Sign in to open ${payload.trip.name}`,
                    subtitle: 'Use your @username and password, or create an account first.',
                    onSuccess: () => fetchFullTrip(false),
                  })
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-500 transition-colors"
              >
                <LogIn className="h-4 w-4" />
                Log In / Sign Up
              </button>
            ) : (
              <div className="flex justify-center">
                <UserMenu />
              </div>
            )}
            <Link
              href={`/join/${payload.trip.joinCode}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-900 transition-colors"
            >
              Join via Invite Code ({payload.trip.joinCode})
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { trip, expenses, activities, analytics } = payload;

  return (
    <div className="min-h-screen bg-[#FFFBF5] pb-24 md:pb-12">
      {/* Workspace Header */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Brand + Title */}
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href="/"
                title="Back to All Trips"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-indigo-50 hover:text-indigo-950 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <img
                src="/images/logo-mark.svg"
                alt="TripSplit"
                className="hidden h-9 w-9 shrink-0 rounded-xl sm:block"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-base font-extrabold text-indigo-950 sm:text-lg">
                    {trip.name}
                  </h1>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      trip.status === 'closed'
                        ? 'bg-indigo-100 text-indigo-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {trip.status === 'closed' ? 'Closed' : 'Active'}
                  </span>
                  <span
                    title="Live collaborative sync active"
                    className="hidden sm:inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        syncing ? 'bg-orange-500 animate-ping' : 'bg-emerald-500'
                      }`}
                    />
                    Rev #{trip.revision}
                  </span>
                </div>

                <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                    <MapPin className="h-3.5 w-3.5 text-orange-500" />
                    {trip.origin} → {trip.destination} ({trip.stops.length} stops)
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDisplayDate(trip.startDate)} – {formatDisplayDate(trip.endDate)}
                  </span>
                  <span className="font-money font-semibold text-teal-700">
                    Total: {formatMoney(analytics.totalTripCostMinor, trip.baseCurrency)}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Controls */}
            <div className="flex flex-wrap items-center gap-2">
              {trip.isDemo ? (
                /* Demo Sandbox Switcher + Tour Replay */
                <div className="flex items-center gap-1.5">
                  <div
                    data-tour="demo-switcher"
                    className="relative"
                    title="Demo Sandbox: switch member perspectives"
                  >
                    <label className="sr-only" htmlFor="active-member-select">
                      Active member view
                    </label>
                    <div className="flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50/60 px-2.5 py-1.5 text-xs">
                      <span className="hidden xl:inline rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-orange-800">
                        Demo Sandbox
                      </span>
                      <span
                        className="h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0"
                        style={{ backgroundColor: activeMember.avatarColor }}
                      >
                        {activeMember.name.slice(0, 1).toUpperCase()}
                      </span>
                      <select
                        id="active-member-select"
                        value={activeMember.memberId}
                        onChange={(e) => handleSwitchActiveMember(e.target.value)}
                        className="bg-transparent pr-4 font-semibold text-indigo-950 focus:outline-none appearance-none cursor-pointer"
                      >
                        {trip.members.map((m) => (
                          <option key={m.memberId} value={m.memberId}>
                            {m.name} ({m.role === 'admin' ? 'Admin' : 'Member'}
                            {!m.isActive ? ' · Left' : ''})
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400 pointer-events-none -ml-4" />
                      {activeMember.role === 'admin' && (
                        <span title="Trip Admin permissions">
                          <Shield className="h-3.5 w-3.5 text-indigo-600 ml-1" />
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsTourOpen(true)}
                    title="Replay Demo Walkthrough"
                    className="inline-flex items-center gap-1 rounded-xl border border-orange-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-orange-700 hover:bg-orange-50 transition-colors"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Tour</span>
                  </button>
                </div>
              ) : (
                /* Locked Authenticated Member Identity */
                <div className="flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-2.5 py-1.5 text-xs">
                  <span
                    className="h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0"
                    style={{ backgroundColor: activeMember.avatarColor }}
                  >
                    {activeMember.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="font-semibold text-indigo-950">{activeMember.name}</span>
                  {activeMember.username && (
                    <span className="hidden sm:inline font-mono text-[11px] text-indigo-700">
                      @{activeMember.username}
                    </span>
                  )}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                      activeMember.role === 'admin'
                        ? 'bg-indigo-950 text-white'
                        : 'bg-white text-slate-700 border border-slate-200'
                    }`}
                  >
                    {activeMember.role === 'admin' ? 'Admin' : 'Member'}
                  </span>
                  {activeMember.role === 'admin' && (
                    <span title="Trip Admin permissions">
                      <Shield className="h-3.5 w-3.5 text-indigo-600" />
                    </span>
                  )}
                </div>
              )}

              <UserMenu compact />

              <button
                type="button"
                onClick={syncNow}
                title="Sync latest changes"
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
              >
                <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin text-orange-600' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => setIsInviteOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs font-semibold text-indigo-950 hover:bg-indigo-100 transition-colors"
              >
                <Share2 className="h-3.5 w-3.5 text-indigo-600" />
                <span>Invite</span>
                <span className="hidden sm:inline font-mono text-[11px] bg-white px-1.5 py-0.5 rounded border border-indigo-200">
                  {trip.joinCode}
                </span>
              </button>

              <button
                type="button"
                onClick={handleQuickExpense}
                disabled={trip.status === 'closed'}
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-orange-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Add Expense</span>
                <span className="sm:hidden">Expense</span>
              </button>
            </div>
          </div>

          {/* Desktop Navigation Tabs */}
          <nav
            aria-label="Trip sections"
            className="mt-3 hidden md:flex items-center gap-2 border-t border-slate-100 pt-2.5"
          >
            {(
              [
                {
                  id: 'route',
                  label: 'Route & Map',
                  icon: MapPin,
                  count: `${trip.stops.length} stops`,
                },
                {
                  id: 'expenses',
                  label: 'Expenses',
                  icon: Receipt,
                  count: `${expenses.length}`,
                },
                {
                  id: 'members',
                  label: 'Group & Timeline',
                  icon: Users,
                  count: `${trip.members.length}`,
                },
                {
                  id: 'analytics',
                  label: 'Analysis & Settle',
                  icon: BarChart3,
                  count:
                    trip.status === 'closed'
                      ? `${analytics.settlements.length} transfers`
                      : 'Preview',
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-indigo-950 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-indigo-950'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${isActive ? 'text-orange-400' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      isActive ? 'bg-white/15 text-orange-200' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 space-y-6">
        {/* Always-Visible Running Net Balances Strip (Section 4.4) */}
        <section data-tour="live-balances" className="no-print">
          <LiveBalancesBar
            balances={analytics.memberBalances}
            currency={trip.baseCurrency}
            activeMemberId={activeMember.memberId}
          />
        </section>

        {/* Active Tab Workspace */}
        {activeTab === 'route' && (
          <div data-tour="route-workspace">
            <RoutePlannerTab
              trip={trip}
              activeMember={activeMember}
              onTripUpdated={handleTripUpdated}
              onToast={showToast}
            />
          </div>
        )}

        {activeTab === 'expenses' && (
          <div data-tour="expenses-workspace">
            <ExpensesTab
              trip={trip}
              expenses={expenses}
              analytics={analytics}
              activeMember={activeMember}
              onTripUpdated={handleTripUpdated}
              onToast={showToast}
              openQuickAddSignal={quickAddSignal}
            />
          </div>
        )}

        {activeTab === 'members' && (
          <div data-tour="members-workspace">
            <MembersTab
              trip={trip}
              activities={activities}
              analytics={analytics}
              activeMember={activeMember}
              onTripUpdated={handleTripUpdated}
              onOpenInvite={() => setIsInviteOpen(true)}
              onSwitchActiveMember={handleSwitchActiveMember}
              onNavigateToSettle={() => setActiveTab('analytics')}
              onToast={showToast}
            />
          </div>
        )}

        {activeTab === 'analytics' && (
          <SettlementAnalyticsTab
            payload={payload}
            activeMember={activeMember}
            onTripUpdated={handleTripUpdated}
            onToast={showToast}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile trip navigation"
        className="no-print fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-4">
          {(
            [
              { id: 'route', label: 'Route', icon: MapPin },
              { id: 'expenses', label: 'Expenses', icon: Receipt },
              { id: 'members', label: 'Group', icon: Users },
              { id: 'analytics', label: 'Settle', icon: BarChart3 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold ${
                  isActive ? 'text-orange-600' : 'text-slate-500'
                }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? 'text-orange-600' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Invite Modal */}
      <InviteModal
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        trip={trip}
        onToast={showToast}
      />

      {/* Toast Notifications */}
      <div className="no-print fixed bottom-20 right-4 z-50 flex flex-col gap-2 md:bottom-5">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-semibold shadow-elevated backdrop-blur-md ${
              toast.type === 'error'
                ? 'border-rose-200 bg-rose-50/95 text-rose-800'
                : toast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50/95 text-emerald-800'
                : 'border-indigo-200 bg-white/95 text-indigo-950'
            }`}
          >
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Once-Per-Device Demo Room Spotlight Tour */}
      <DemoRoomTour
        isOpen={Boolean(isTourOpen && trip.isDemo)}
        tripName={trip.name}
        onSelectTab={setActiveTab}
        onClose={handleCloseTour}
      />
    </div>
  );
}
