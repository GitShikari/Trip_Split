import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { hasSeenDemoTour, markDemoTourSeen } from '../session';

describe('demo room tour storage helpers', () => {
  const originalWindow = globalThis.window;
  const originalLocalStorage = globalThis.localStorage;

  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      writable: true,
      value: {
        localStorage: {
          getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
          setItem: (k: string, v: string) => {
            store.set(k, v);
          },
          removeItem: (k: string) => {
            store.delete(k);
          },
        },
      },
    });
    // Sync global localStorage alias used by bare localStorage calls in browser code
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      writable: true,
      value: (globalThis.window as unknown as { localStorage: Storage }).localStorage,
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      writable: true,
      value: originalWindow,
    });
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      writable: true,
      value: originalLocalStorage,
    });
  });

  it('starts unseen and persists seen flag across reads', () => {
    expect(hasSeenDemoTour()).toBe(false);
    markDemoTourSeen();
    expect(hasSeenDemoTour()).toBe(true);
  });

  it('degrades gracefully when localStorage throws', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      writable: true,
      value: {
        getItem: () => {
          throw new Error('SecurityError');
        },
        setItem: () => {
          throw new Error('QuotaExceededError');
        },
      },
    });

    expect(hasSeenDemoTour()).toBe(false);
    expect(() => markDemoTourSeen()).not.toThrow();
  });
});
