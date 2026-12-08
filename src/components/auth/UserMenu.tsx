'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { getMemberInitials } from '../expenses/shared';
import { useAuth } from './AuthProvider';

export interface UserMenuProps {
  compact?: boolean;
}

export function UserMenu({ compact = false }: UserMenuProps) {
  const { user, loading, logout, openAuthModal } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [user?.userId]);

  useEffect(() => {
    if (!menuOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setMenuOpen(false);
    try {
      await logout();
    } finally {
      setSigningOut(false);
    }
  };

  if (loading) {
    return (
      <div
        aria-label="Loading account"
        className={`inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/85 shadow-sm animate-pulse ${
          compact ? 'px-2 py-1' : 'px-3 py-1.5'
        }`}
      >
        <span
          className={`rounded-full bg-slate-200 ${
            compact ? 'h-6 w-6' : 'h-7 w-7'
          }`}
        />
        <span
          className={`rounded-full bg-slate-200 ${
            compact ? 'h-3 w-16' : 'h-3.5 w-24'
          }`}
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="inline-flex items-center gap-2">
        <button
          type="button"
          onClick={() => openAuthModal({ tab: 'login' })}
          className={`inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white font-semibold text-[#1E1B4B] shadow-sm hover:border-indigo-300 hover:bg-indigo-50/70 transition-colors ${
            compact ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-xs sm:text-sm'
          }`}
        >
          <LogIn className="h-3.5 w-3.5 text-indigo-700" />
          Log In
        </button>
        <button
          type="button"
          onClick={() => openAuthModal({ tab: 'signup' })}
          className={`inline-flex items-center gap-1.5 rounded-xl bg-[#F97316] font-semibold text-white shadow-sm hover:bg-orange-600 active:scale-[0.99] transition-all ${
            compact ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-xs sm:text-sm'
          }`}
        >
          <UserPlus className="h-3.5 w-3.5" />
          Sign Up
        </button>
      </div>
    );
  }

  const initials = getMemberInitials(user.fullName || user.username);
  const avatarBg = user.avatarColor || '#4F46E5';

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <div
        className={`inline-flex items-center rounded-2xl border border-slate-200 bg-white/95 shadow-sm ${
          compact ? 'p-0.5' : 'gap-1.5 p-1'
        }`}
      >
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          className="inline-flex items-center gap-2 rounded-xl px-2 py-1 text-left transition-colors hover:bg-slate-50"
        >
          <span
            className={`flex shrink-0 items-center justify-center rounded-full font-bold text-white shadow-sm ring-1 ring-black/10 ${
              compact ? 'h-6 w-6 text-[10px]' : 'h-7 w-7 text-[11px]'
            }`}
            style={{ backgroundColor: avatarBg }}
            aria-hidden="true"
          >
            {initials}
          </span>

          <span className="flex items-center gap-1.5 min-w-0">
            <span
              className={`font-bold text-[#1E1B4B] truncate ${
                compact
                  ? 'max-w-[92px] text-xs'
                  : 'max-w-[110px] sm:max-w-[150px] text-xs sm:text-sm'
              }`}
            >
              {user.fullName}
            </span>

            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
              @{user.username}
            </span>

            {user.isDemoAccount && (
              <span className="inline-flex items-center gap-0.5 rounded-full border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                <Sparkles className="h-2.5 w-2.5 text-[#F97316]" />
                Demo
              </span>
            )}
          </span>

          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${
              menuOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {!compact && (
          <>
            <span className="h-5 w-px bg-slate-200" aria-hidden="true" />
            <button
              type="button"
              onClick={handleLogout}
              disabled={signingOut}
              className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700 transition-colors disabled:opacity-60"
            >
              {signingOut ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LogOut className="h-3.5 w-3.5" />
              )}
              <span>Sign Out</span>
            </button>
          </>
        )}
      </div>

      {menuOpen && (
        <div
          role="menu"
          aria-label="Account options"
          className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-elevated"
        >
          <div className="rounded-xl bg-[#FFFBF5] border border-orange-100/80 px-3 py-2.5 mb-1.5">
            <div className="flex items-center gap-2.5">
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm ring-1 ring-black/10"
                style={{ backgroundColor: avatarBg }}
                aria-hidden="true"
              >
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-[#1E1B4B]">
                  {user.fullName}
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[11px] font-medium text-slate-600">
                    @{user.username}
                  </span>
                  {user.isDemoAccount && (
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                      Demo
                    </span>
                  )}
                </div>
                {user.upiId && (
                  <p className="mt-1 truncate font-mono text-[10px] text-teal-700">
                    UPI: {user.upiId}
                  </p>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              openAuthModal({
                tab: 'login',
                title: 'Switch TripSplit account',
                subtitle: 'Log in with another account or pick a 1-click demo traveler.',
              });
            }}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-indigo-50/70 hover:text-[#1E1B4B] transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#0D9488]" />
            Switch Account
          </button>

          {compact && (
            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              disabled={signingOut}
              className="mt-0.5 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors disabled:opacity-60"
            >
              {signingOut ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LogOut className="h-3.5 w-3.5" />
              )}
              Sign Out
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default UserMenu;
