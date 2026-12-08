'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AtSign,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  Sparkles,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { LoginSchema, SignupSchema, type AuthUser } from '@/types/trip';

export type AuthModalTab = 'login' | 'signup';
export type DemoUsername = 'aman' | 'riya' | 'karan' | 'neha';

export interface AuthModalProps {
  isOpen: boolean;
  initialTab?: AuthModalTab;
  title?: string;
  subtitle?: string;
  onClose: () => void;
  onSuccess: (user: AuthUser) => void;
}

interface DemoAccountOption {
  username: DemoUsername;
  label: string;
  roleTag: string;
  dotColor: string;
}

const DEMO_ACCOUNTS: readonly DemoAccountOption[] = [
  {
    username: 'aman',
    label: 'Aman (Admin)',
    roleTag: 'Trip Host',
    dotColor: '#4F46E5',
  },
  {
    username: 'riya',
    label: 'Riya',
    roleTag: 'Member',
    dotColor: '#EA580C',
  },
  {
    username: 'karan',
    label: 'Karan',
    roleTag: 'Member',
    dotColor: '#0D9488',
  },
  {
    username: 'neha',
    label: 'Neha (Day 4)',
    roleTag: 'Late Joiner',
    dotColor: '#D94787',
  },
];

const USERNAME_CHAR_REGEX = /^[a-z0-9_.-]+$/;

function isAuthUser(value: unknown): value is AuthUser {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<AuthUser>;
  return (
    typeof candidate.userId === 'string' &&
    candidate.userId.length > 0 &&
    typeof candidate.username === 'string' &&
    candidate.username.length > 0 &&
    typeof candidate.fullName === 'string'
  );
}

/**
 * Safely extracts an `AuthUser` object from `{ user }`, `{ data: { user } }`,
 * or direct user payloads returned by TripSplit auth endpoints.
 */
export function extractAuthUser(payload: unknown): AuthUser | null {
  if (isAuthUser(payload)) {
    return payload;
  }
  if (!payload || typeof payload !== 'object') {
    return null;
  }
  const record = payload as { user?: unknown; data?: { user?: unknown } };
  if (isAuthUser(record.user)) {
    return record.user;
  }
  if (record.data && typeof record.data === 'object' && isAuthUser(record.data.user)) {
    return record.data.user;
  }
  return null;
}

async function submitAuthRequest(
  endpoint: '/api/auth/login' | '/api/auth/signup' | '/api/auth/demo',
  payload: Record<string, unknown>,
  fallbackError: string
): Promise<AuthUser> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    body: JSON.stringify(payload),
  });

  const body = (await response.json().catch(() => null)) as
    | (Record<string, unknown> & { error?: string; message?: string })
    | null;

  if (!response.ok) {
    throw new Error(body?.error || body?.message || fallbackError);
  }

  const user = extractAuthUser(body);
  if (!user) {
    throw new Error('Authentication succeeded, but account details were missing.');
  }

  return user;
}

export function AuthModal({
  isOpen,
  initialTab = 'login',
  title,
  subtitle,
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [activeTab, setActiveTab] = useState<AuthModalTab>(initialTab);

  // Login form state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Sign up form state
  const [signupFullName, setSignupFullName] = useState('');
  const [signupUsername, setSignupUsername] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupUpiId, setSignupUpiId] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [demoLoadingUsername, setDemoLoadingUsername] = useState<DemoUsername | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setError(null);
    setSubmitting(false);
    setDemoLoadingUsername(null);
    setShowLoginPassword(false);
    setShowSignupPassword(false);
    setLoginPassword('');
    setSignupPassword('');
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const normalizedSignupUsername = useMemo(
    () => signupUsername.trim().toLowerCase(),
    [signupUsername]
  );

  const isUsernameFormatValid = useMemo(
    () =>
      normalizedSignupUsername.length >= 3 &&
      USERNAME_CHAR_REGEX.test(normalizedSignupUsername),
    [normalizedSignupUsername]
  );

  const isBusy = submitting || demoLoadingUsername !== null;

  const switchTab = (nextTab: AuthModalTab) => {
    setActiveTab(nextTab);
    setError(null);
  };

  const handleLoginSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const parsed = LoginSchema.safeParse({
      username: loginUsername,
      password: loginPassword,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please enter your username and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await submitAuthRequest(
        '/api/auth/login',
        parsed.data,
        'Invalid username or password.'
      );
      onSuccess(user);
      setLoginUsername('');
      setLoginPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to log in right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignupSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const parsed = SignupSchema.safeParse({
      fullName: signupFullName,
      username: signupUsername,
      password: signupPassword,
      upiId: signupUpiId,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check your sign up details.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await submitAuthRequest(
        '/api/auth/signup',
        parsed.data,
        'Could not create account.'
      );
      onSuccess(user);
      setSignupFullName('');
      setSignupUsername('');
      setSignupPassword('');
      setSignupUpiId('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (username: DemoUsername) => {
    setError(null);
    setDemoLoadingUsername(username);
    try {
      const user = await submitAuthRequest(
        '/api/auth/demo',
        { username },
        `Could not sign in as @${username}.`
      );
      onSuccess(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed.');
    } finally {
      setDemoLoadingUsername(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-slate-200 bg-white shadow-elevated overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-orange-100/80 bg-[#FFFBF5] px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1E1B4B] text-white shadow-sm">
              <KeyRound className="h-5 w-5 text-[#F97316]" />
            </div>
            <div className="min-w-0">
              <h2
                id="auth-modal-title"
                className="text-base sm:text-lg font-extrabold tracking-tight text-[#1E1B4B] truncate"
              >
                {activeTab === 'login' ? 'Log in to TripSplit' : 'Create your TripSplit account'}
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Sync trips, claim your role, and split cleanly
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="max-h-[82vh] overflow-y-auto px-5 py-5">
          {/* Optional Contextual Banner */}
          {(title || subtitle) && (
            <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-orange-200/80 bg-orange-50/80 px-3.5 py-3">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#F97316]" />
              <div className="min-w-0">
                {title && (
                  <p className="text-xs sm:text-sm font-bold text-[#1E1B4B] leading-snug">
                    {title}
                  </p>
                )}
                {subtitle && (
                  <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Tab Toggle */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1 mb-4"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'login'}
              onClick={() => switchTab('login')}
              disabled={isBusy}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs sm:text-sm font-bold transition-all ${
                activeTab === 'login'
                  ? 'bg-white text-[#1E1B4B] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              Log In
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'signup'}
              onClick={() => switchTab('signup')}
              disabled={isBusy}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs sm:text-sm font-bold transition-all ${
                activeTab === 'signup'
                  ? 'bg-white text-[#1E1B4B] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Sign Up
            </button>
          </div>

          {/* Inline Error Alert */}
          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {activeTab === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-3.5" noValidate>
              <div>
                <label
                  htmlFor="auth-login-username"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Username
                </label>
                <div className="relative">
                  <AtSign className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="auth-login-username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    required
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder="e.g., aman"
                    disabled={isBusy}
                    className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-login-password"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="auth-login-password"
                    name="password"
                    type={showLoginPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    disabled={isBusy}
                    className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="mt-1 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E1B4B] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-900 active:scale-[0.99] transition-all disabled:opacity-60"
              >
                {submitting && !demoLoadingUsername ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Logging in...
                  </>
                ) : (
                  <>
                    <LogIn className="h-4 w-4 text-[#F97316]" />
                    Log In
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSignupSubmit} className="space-y-3.5" noValidate>
              <div>
                <label
                  htmlFor="auth-signup-fullname"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="auth-signup-fullname"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={60}
                    value={signupFullName}
                    onChange={(e) => setSignupFullName(e.target.value)}
                    placeholder="e.g., Rohan Singh"
                    disabled={isBusy}
                    className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor="auth-signup-username"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Username
                  </label>
                  <span
                    className="inline-flex items-center rounded-full border border-indigo-100 bg-indigo-50/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#1E1B4B]"
                    title="Auto-lowercased handle preview"
                  >
                    @{normalizedSignupUsername || 'username'}
                  </span>
                </div>
                <div className="relative">
                  <AtSign className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="auth-signup-username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    required
                    minLength={3}
                    maxLength={30}
                    value={signupUsername}
                    onChange={(e) => setSignupUsername(e.target.value.toLowerCase())}
                    placeholder="e.g., rohan_singh"
                    disabled={isBusy}
                    className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
                  />
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-500">Letters, numbers, _, ., -</span>
                  {isUsernameFormatValid && (
                    <span className="inline-flex items-center gap-1 font-medium text-[#0D9488]">
                      <CheckCircle2 className="h-3 w-3" />
                      Valid handle
                    </span>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-signup-password"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="auth-signup-password"
                    name="password"
                    type={showSignupPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    maxLength={128}
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    disabled={isBusy}
                    className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignupPassword((prev) => !prev)}
                    aria-label={showSignupPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    {showSignupPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">At least 6 characters</p>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor="auth-signup-upi"
                    className="text-xs font-semibold text-slate-700"
                  >
                    UPI ID
                  </label>
                  <span className="text-[11px] text-slate-400">Optional · editable on Settle page</span>
                </div>
                <input
                  id="auth-signup-upi"
                  name="upiId"
                  type="text"
                  value={signupUpiId}
                  onChange={(e) => setSignupUpiId(e.target.value)}
                  placeholder="e.g., rohan@oksbi"
                  disabled={isBusy}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
                />
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="mt-1 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-orange-600 active:scale-[0.99] transition-all disabled:opacity-60"
              >
                {submitting && !demoLoadingUsername ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating account...
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    Create Account
                  </>
                )}
              </button>
            </form>
          )}

          {/* 1-Click Evaluator Demo Accounts */}
          <div className="mt-5">
            <div className="relative mb-3.5">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-white px-2.5 text-center text-[11px] font-medium text-slate-500">
                  Or try instant demo accounts (password:{' '}
                  <span className="font-mono font-semibold text-slate-700">Demo@2026</span>)
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((account) => {
                const isThisLoading = demoLoadingUsername === account.username;
                return (
                  <button
                    key={account.username}
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDemoLogin(account.username)}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FFFBF5]/80 px-3 py-2 text-left transition-all hover:border-indigo-300 hover:bg-indigo-50/60 disabled:opacity-60"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isThisLoading ? (
                        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#1E1B4B]" />
                      ) : (
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-white shadow-sm"
                          style={{ backgroundColor: account.dotColor }}
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-[#1E1B4B] group-hover:text-indigo-950">
                          {account.label}
                        </div>
                        <div className="truncate font-mono text-[10px] text-slate-500">
                          @{account.username}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AuthModal;
