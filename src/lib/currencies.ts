import type { SupportedCurrency } from '@/types/trip';

export interface CurrencyMeta {
  code: SupportedCurrency;
  symbol: string;
  name: string;
  decimals: number;
  locale: string;
}

export const CURRENCY_META: Record<SupportedCurrency, CurrencyMeta> = {
  INR: {
    code: 'INR',
    symbol: '₹',
    name: 'Indian Rupee',
    decimals: 2,
    locale: 'en-IN',
  },
  USD: {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    decimals: 2,
    locale: 'en-US',
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    name: 'Euro',
    decimals: 2,
    locale: 'de-DE',
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    name: 'British Pound',
    decimals: 2,
    locale: 'en-GB',
  },
  JPY: {
    code: 'JPY',
    symbol: '¥',
    name: 'Japanese Yen',
    decimals: 0,
    locale: 'ja-JP',
  },
  AED: {
    code: 'AED',
    symbol: 'AED',
    name: 'UAE Dirham',
    decimals: 2,
    locale: 'en-AE',
  },
  SGD: {
    code: 'SGD',
    symbol: 'S$',
    name: 'Singapore Dollar',
    decimals: 2,
    locale: 'en-SG',
  },
};

/** Approximate offline FX rates expressed as 1 unit of currency in INR */
export const DEFAULT_FX_RATES_TO_INR: Record<SupportedCurrency, number> = {
  INR: 1,
  USD: 85,
  EUR: 92,
  GBP: 108,
  JPY: 0.56,
  AED: 23.15,
  SGD: 63.5,
};

const DECIMAL_INPUT_RE = /^([+-])?(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?$/;

/**
 * Converts a major-unit monetary value to integer minor units using exact
 * decimal string shifting so IEEE-754 inaccuracies (e.g. 19.99 * 100 = 1998.9999...)
 * never drop or add units.
 */
export function toMinorUnits(amountMajor: number | string, currency: SupportedCurrency): number {
  const meta = CURRENCY_META[currency];
  let raw: string;

  if (typeof amountMajor === 'number') {
    if (!Number.isFinite(amountMajor)) {
      throw new Error(`Invalid monetary amount: ${amountMajor}`);
    }
    raw = String(amountMajor);
  } else if (typeof amountMajor === 'string') {
    raw = amountMajor.trim().replace(/,/g, '');
  } else {
    throw new Error('Monetary amount must be a number or string');
  }

  const match = DECIMAL_INPUT_RE.exec(raw);
  if (!match) {
    throw new Error(`Invalid monetary amount: "${raw}"`);
  }

  const sign = match[1] === '-' ? -1 : 1;
  const intDigits = match[2] ?? '';
  const fracDigits = match[3] ?? match[4] ?? '';
  const exponent = match[5] ? parseInt(match[5], 10) : 0;

  const digits = intDigits + fracDigits;
  // Net decimal shift right when scaling from major units into 10^decimals minor units
  const shift = exponent + meta.decimals - fracDigits.length;

  let scaledIntStr: string;
  let firstDroppedDigit = '0';

  if (shift >= 0) {
    scaledIntStr = digits + '0'.repeat(shift);
  } else {
    const cut = digits.length + shift;
    if (cut > 0) {
      scaledIntStr = digits.slice(0, cut);
      firstDroppedDigit = digits[cut] ?? '0';
    } else if (cut === 0) {
      scaledIntStr = '0';
      firstDroppedDigit = digits[0] ?? '0';
    } else {
      scaledIntStr = '0';
      firstDroppedDigit = '0';
    }
  }

  let minorBigInt = BigInt(scaledIntStr || '0');
  if (firstDroppedDigit >= '5') {
    minorBigInt += 1n;
  }

  const unsignedMinor = Number(minorBigInt);
  if (!Number.isSafeInteger(unsignedMinor)) {
    throw new Error(`Monetary amount exceeds safe integer range: "${raw}"`);
  }

  if (unsignedMinor === 0) {
    return 0;
  }
  return sign * unsignedMinor;
}

/**
 * Converts integer minor units back to major decimal units for display/UI inputs.
 */
export function fromMinorUnits(minor: number, currency: SupportedCurrency): number {
  if (!Number.isFinite(minor)) {
    throw new Error(`Invalid minor unit amount: ${minor}`);
  }
  const meta = CURRENCY_META[currency];
  if (minor === 0) return 0;
  if (meta.decimals === 0) return minor;
  return minor / 10 ** meta.decimals;
}

export interface FormatMoneyOptions {
  showSign?: boolean;
  compact?: boolean;
  trimZeroDecimals?: boolean;
}

/**
 * Formats integer minor units cleanly with currency symbol and locale grouping.
 * Omits `.00` for whole major units unless `trimZeroDecimals === false`.
 */
export function formatMoney(
  minor: number,
  currency: SupportedCurrency,
  options?: FormatMoneyOptions
): string {
  const meta = CURRENCY_META[currency];
  const safeMinor = Number.isFinite(minor) ? Math.round(minor) : 0;
  const factor = 10 ** meta.decimals;
  const absMinor = Math.abs(safeMinor);
  const absMajor = absMinor / factor;
  const isWholeMajor = meta.decimals === 0 || absMinor % factor === 0;
  const trimZeros = options?.trimZeroDecimals !== false;

  let signPrefix = '';
  if (safeMinor < 0) {
    signPrefix = '-';
  } else if (safeMinor > 0 && options?.showSign) {
    signPrefix = '+';
  }

  const useCompact = Boolean(options?.compact) && absMajor >= 1000;

  let formattedNumber: string;
  if (useCompact) {
    formattedNumber = new Intl.NumberFormat(meta.locale, {
      notation: 'compact',
      minimumFractionDigits: 0,
      maximumFractionDigits: 1,
    }).format(absMajor);
  } else {
    const fractionDigits = isWholeMajor && trimZeros ? 0 : meta.decimals;
    formattedNumber = new Intl.NumberFormat(meta.locale, {
      style: 'decimal',
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(absMajor);
  }

  // Alphabetic currency codes like "AED" read better with a space before digits
  const spacer = /[A-Za-z]$/.test(meta.symbol) ? ' ' : '';
  return `${signPrefix}${meta.symbol}${spacer}${formattedNumber}`;
}

/**
 * Converts an integer minor amount from one currency to another using either
 * a caller-supplied major-unit FX rate or `DEFAULT_FX_RATES_TO_INR`.
 */
export function convertCurrencyMinor(
  amountMinor: number,
  fromCurrency: SupportedCurrency,
  toCurrency: SupportedCurrency,
  customRate?: number
): { convertedMinor: number; rateUsed: number } {
  if (!Number.isFinite(amountMinor)) {
    throw new Error(`Invalid minor unit amount: ${amountMinor}`);
  }

  if (customRate !== undefined && (!Number.isFinite(customRate) || customRate <= 0)) {
    throw new Error(`FX rate must be a positive finite number, received: ${customRate}`);
  }

  if (fromCurrency === toCurrency && customRate === undefined) {
    const rounded = Math.round(amountMinor);
    return {
      convertedMinor: rounded === 0 ? 0 : rounded,
      rateUsed: 1,
    };
  }

  const defaultRate =
    DEFAULT_FX_RATES_TO_INR[fromCurrency] / DEFAULT_FX_RATES_TO_INR[toCurrency];
  const rateUsed = customRate ?? defaultRate;

  const fromDecimals = CURRENCY_META[fromCurrency].decimals;
  const toDecimals = CURRENCY_META[toCurrency].decimals;

  let scaled: number;
  if (fromDecimals === toDecimals) {
    scaled = Math.round(amountMinor * rateUsed);
  } else {
    const major = amountMinor / 10 ** fromDecimals;
    scaled = Math.round(major * rateUsed * 10 ** toDecimals);
  }

  return {
    convertedMinor: scaled === 0 ? 0 : scaled,
    rateUsed,
  };
}
