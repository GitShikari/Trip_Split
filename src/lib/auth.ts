import crypto from 'crypto';
import type { NextRequest, NextResponse } from 'next/server';
import type { AuthUser } from '../types/trip';

export const SESSION_COOKIE_NAME = 'tripsplit_session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

interface SessionPayload {
  sub: string;
  fullName: string;
  username: string;
  avatarColor: string;
  upiId?: string | null;
  isDemoAccount?: boolean;
  createdAt: string;
  iat: number;
  exp: number;
}

/**
 * Hashes a plaintext password using pure Node.js `scryptSync` with a random 16-byte salt.
 */
export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

/**
 * Constant-time verification of a plaintext password against a stored `scrypt` hash.
 */
export function verifyPassword(plain: string, storedHash: string): boolean {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;

  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  try {
    const derived = crypto.scryptSync(plain, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function getAuthSecret(): string {
  const envSecret = process.env.AUTH_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  const fallbackSource =
    process.env.MONGODB_URI?.trim() || 'tripsplit-dev-fallback-secret-v1';
  return crypto.createHash('sha256').update(fallbackSource).digest('hex');
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac('sha256', getAuthSecret())
    .update(payloadB64)
    .digest('base64url');
}

/**
 * Creates an HMAC-SHA256 signed stateless session token containing safe user claims.
 */
export function createSessionToken(user: AuthUser): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    sub: user.userId,
    fullName: user.fullName,
    username: user.username,
    avatarColor: user.avatarColor,
    upiId: user.upiId ?? null,
    isDemoAccount: Boolean(user.isDemoAccount),
    createdAt: user.createdAt,
    iat: nowSec,
    exp: nowSec + SESSION_MAX_AGE_SECONDS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigB64 = signPayload(payloadB64);
  return `${payloadB64}.${sigB64}`;
}

/**
 * Verifies an HMAC-SHA256 session token and returns the AuthUser if valid and unexpired.
 */
export function verifySessionToken(token: string | undefined | null): AuthUser | null {
  if (!token || typeof token !== 'string') return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0 || dotIdx === token.length - 1) return null;

  const payloadB64 = token.slice(0, dotIdx);
  const sigB64 = token.slice(dotIdx + 1);
  if (!payloadB64 || !sigB64) return null;

  try {
    const expectedSig = signPayload(payloadB64);
    const sigBuf = Buffer.from(sigB64, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

    const decoded = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as Partial<SessionPayload>;

    if (
      !decoded ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.fullName !== 'string' ||
      typeof decoded.username !== 'string' ||
      typeof decoded.avatarColor !== 'string' ||
      typeof decoded.exp !== 'number'
    ) {
      return null;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (decoded.exp <= nowSec) {
      return null;
    }

    return {
      userId: decoded.sub,
      fullName: decoded.fullName,
      username: decoded.username,
      avatarColor: decoded.avatarColor,
      upiId: decoded.upiId ?? null,
      isDemoAccount: Boolean(decoded.isDemoAccount),
      createdAt:
        typeof decoded.createdAt === 'string'
          ? decoded.createdAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

/**
 * Extracts the session cookie token from a NextRequest (supporting both req.cookies and raw Cookie header).
 */
export function extractSessionToken(req: NextRequest): string | null {
  const fromCookies = req.cookies?.get(SESSION_COOKIE_NAME)?.value;
  if (fromCookies) return fromCookies;

  const rawCookieHeader = req.headers.get('cookie');
  if (!rawCookieHeader) return null;

  for (const part of rawCookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    if (key === SESSION_COOKIE_NAME) {
      const value = part.slice(eqIdx + 1).trim();
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    }
  }
  return null;
}

/**
 * Attaches an HttpOnly signed session cookie onto a NextResponse.
 */
export function applySessionCookie(res: NextResponse, user: AuthUser): NextResponse {
  const token = createSessionToken(user);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return res;
}

/**
 * Clears the session cookie on logout.
 */
export function clearSessionCookie(res: NextResponse): NextResponse {
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 0,
  });
  return res;
}
