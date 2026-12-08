'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Check, Sparkles, X } from 'lucide-react';

export type TourWorkspaceTab = 'route' | 'expenses' | 'members' | 'analytics';

interface TourStep {
  id: string;
  target: string;
  tab?: TourWorkspaceTab;
  title: string;
  description: string;
}

const DEMO_TOUR_STEPS: TourStep[] = [
  {
    id: 'sandbox',
    target: '[data-tour="demo-switcher"]',
    title: 'Switch Demo Perspectives',
    description:
      'Jump between Aman (Trip Admin), Riya, Karan, and Neha anytime to test role permissions and debtor vs. creditor views live.',
  },
  {
    id: 'balances',
    target: '[data-tour="live-balances"]',
    title: 'Live Running Balances',
    description:
      'Tracks Paid, Consumed, and Net balances for every traveler in exact integer minor units — zero floating-point drift.',
  },
  {
    id: 'route',
    tab: 'route',
    target: '[data-tour="route-workspace"]',
    title: 'Multi-Stop Route & Interactive Map',
    description:
      'Insert mid-trip stops in order, switch across 8 travel modes leg by leg, view live OSM/OSRM routing, and open AI or curated stop guides.',
  },
  {
    id: 'expenses',
    tab: 'expenses',
    target: '[data-tour="expenses-workspace"]',
    title: 'Smart Expenses & Late-Joiner Guard',
    description:
      'Split bills by Equal, Exact, or Shares weights. Travelers who join late or leave early are protected automatically unless the Admin explicitly overrides.',
  },
  {
    id: 'members',
    tab: 'members',
    target: '[data-tour="members-workspace"]',
    title: 'Members & Debt-Clearance Exit Guard',
    description:
      'Share QR/link invites and track [joinedAt, leftAt] dates. Nobody can leave a trip while owing pending or in-review settlements.',
  },
  {
    id: 'settlement',
    tab: 'analytics',
    target: '[data-tour="settlement-plan"]',
    title: 'UPI IDs & Two-Party Settlement Review',
    description:
      'Set your receiving UPI ID, see the minimal transfers, pay directly as the debtor (moving status to In Review), and confirm receipt on the recipient side.',
  },
];

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
  viewportWidth: number;
  viewportHeight: number;
}

interface DemoRoomTourProps {
  isOpen: boolean;
  tripName: string;
  onSelectTab: (tab: TourWorkspaceTab) => void;
  onClose: () => void;
}

export function DemoRoomTour({
  isOpen,
  tripName,
  onSelectTab,
  onClose,
}: DemoRoomTourProps) {
  const [mounted, setMounted] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<SpotlightRect | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
    }
  }, [isOpen]);

  const currentStep = DEMO_TOUR_STEPS[stepIndex] ?? DEMO_TOUR_STEPS[0];

  const measureTarget = useCallback(
    (allowScroll: boolean) => {
      if (typeof window === 'undefined') return false;
      const el = document.querySelector(currentStep.target) as HTMLElement | null;
      if (!el) {
        setRect(null);
        return false;
      }

      const rawRect = el.getBoundingClientRect();
      if (rawRect.width === 0 && rawRect.height === 0) {
        setRect(null);
        return false;
      }

      if (allowScroll) {
        const outOfView =
          rawRect.top < 72 || rawRect.bottom > window.innerHeight - 72;
        if (outOfView) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        }
      }

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const pad = 8;
      const top = Math.max(12, rawRect.top - pad);
      const left = Math.max(12, rawRect.left - pad);
      const maxWidth = Math.max(120, vw - left - 12);
      const maxHeight = Math.min(vh * 0.46, 360);
      const width = Math.min(rawRect.width + pad * 2, maxWidth);
      const height = Math.max(40, Math.min(rawRect.height + pad * 2, maxHeight, vh - top - 16));

      setRect({
        top,
        left,
        width,
        height,
        viewportWidth: vw,
        viewportHeight: vh,
      });
      return true;
    },
    [currentStep.target]
  );

  useEffect(() => {
    if (!isOpen) return;

    if (currentStep.tab) {
      onSelectTab(currentStep.tab);
    }

    let cancelled = false;
    let rafId = 0;
    let settleTimer: ReturnType<typeof setTimeout> | null = null;
    let attempts = 0;

    const tryLocate = () => {
      if (cancelled) return;
      const found = measureTarget(true);
      if (!found && attempts < 12) {
        attempts += 1;
        rafId = requestAnimationFrame(tryLocate);
      } else {
        settleTimer = setTimeout(() => {
          if (!cancelled) measureTarget(false);
        }, 350);
      }
    };

    rafId = requestAnimationFrame(tryLocate);

    const handleReposition = () => {
      measureTarget(false);
    };

    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (settleTimer) clearTimeout(settleTimer);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen, stepIndex, currentStep.tab, measureTarget, onSelectTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (stepIndex >= DEMO_TOUR_STEPS.length - 1) {
          onClose();
        } else {
          setStepIndex((i) => i + 1);
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setStepIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, stepIndex, onClose]);

  const cardStyle = useMemo<React.CSSProperties>(() => {
    if (!rect) {
      return {
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
      };
    }

    const cardWidth = Math.min(360, rect.viewportWidth - 24);
    const spaceBelow = rect.viewportHeight - (rect.top + rect.height);
    const spaceAbove = rect.top;

    const maxLeft = Math.max(12, rect.viewportWidth - cardWidth - 12);
    const clampedLeft = Math.min(Math.max(12, rect.left), maxLeft);

    if (spaceBelow >= 240) {
      return {
        top: `${rect.top + rect.height + 14}px`,
        left: `${clampedLeft}px`,
      };
    }

    if (spaceAbove >= 240) {
      return {
        bottom: `${rect.viewportHeight - rect.top + 14}px`,
        left: `${clampedLeft}px`,
      };
    }

    return {
      bottom: '16px',
      left: `${Math.max(12, (rect.viewportWidth - cardWidth) / 2)}px`,
    };
  }, [rect]);

  if (!mounted || !isOpen) {
    return null;
  }

  const isLast = stepIndex === DEMO_TOUR_STEPS.length - 1;

  return createPortal(
    <div
      className="no-print fixed inset-0 z-[79]"
      role="dialog"
      aria-modal="true"
      aria-label={`${tripName} Interactive Demo Tour`}
    >
      {/* Dimmed backdrop when no target rect is resolved */}
      {!rect && <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]" />}

      {/* Spotlight Highlight Cutout */}
      {rect && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[80] rounded-2xl border-2 border-orange-400 transition-all duration-300 ease-out"
          style={{
            top: `${rect.top}px`,
            left: `${rect.left}px`,
            width: `${rect.width}px`,
            height: `${rect.height}px`,
            boxShadow:
              '0 0 0 9999px rgba(15, 23, 42, 0.62), 0 0 0 6px rgba(251, 146, 60, 0.25)',
          }}
        />
      )}

      {/* Walkthrough Card */}
      <div
        className="fixed z-[81] w-[min(360px,calc(100vw-24px))] rounded-2xl border border-indigo-200 bg-white p-5 shadow-2xl transition-all duration-300"
        style={cardStyle}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-bold text-orange-800">
            <Sparkles className="h-3 w-3" />
            Demo Tour · {stepIndex + 1} / {DEMO_TOUR_STEPS.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Skip demo tour"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h3 className="mt-3 text-base font-extrabold text-indigo-950">
          {currentStep.title}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
          {currentStep.description}
        </p>

        {/* Progress dots */}
        <div className="mt-4 flex items-center gap-1.5">
          {DEMO_TOUR_STEPS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStepIndex(idx)}
              aria-label={`Go to step ${idx + 1}: ${s.title}`}
              className={`h-1.5 rounded-full transition-all ${
                idx === stepIndex
                  ? 'w-6 bg-orange-500'
                  : idx < stepIndex
                  ? 'w-2.5 bg-indigo-400'
                  : 'w-2 bg-slate-200 hover:bg-slate-300'
              }`}
            />
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            Skip
          </button>

          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  onClose();
                } else {
                  setStepIndex((i) => i + 1);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-950 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-900"
            >
              {isLast ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Finish
                </>
              ) : (
                <>
                  Next
                  <ArrowRight className="h-3.5 w-3.5 text-orange-400" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default DemoRoomTour;
