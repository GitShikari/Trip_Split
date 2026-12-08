import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { extractSessionToken, verifySessionToken } from '@/lib/auth';
import { FinanceAuthorizationError, FinanceValidationError } from '@/lib/finance';
import {
  AppError,
  getTripHydrated,
  getTripSyncState,
  getUserById,
} from '@/lib/repository';
import type { AuthUser } from '@/types/trip';

function sanitizeErrorMessage(message: string): string {
  return message
    .replace(/mongodb(\+srv)?:\/\/[^\s@]+@/gi, 'mongodb$1://***@')
    .replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, 'mongodb$1://[redacted]');
}

/**
 * Normalizes application, finance, Zod, JSON syntax, and unexpected errors
 * into structured `{ error: string }` JSON responses with exact HTTP statuses.
 */
export function handleApiError(err: unknown): NextResponse {
  if (err instanceof AppError) {
    const status =
      err.statusCode >= 400 && err.statusCode < 600 ? err.statusCode : 500;
    return NextResponse.json(
      { error: sanitizeErrorMessage(err.message || 'Request failed') },
      { status }
    );
  }

  if (err instanceof FinanceAuthorizationError) {
    return NextResponse.json(
      { error: sanitizeErrorMessage(err.message) },
      { status: 403 }
    );
  }

  if (err instanceof FinanceValidationError) {
    return NextResponse.json(
      { error: sanitizeErrorMessage(err.message) },
      { status: 400 }
    );
  }

  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    const field = firstIssue?.path?.length ? `${firstIssue.path.join('.')}: ` : '';
    const message = `${field}${firstIssue?.message ?? 'Invalid request payload'}`;
    return NextResponse.json({ error: message }, { status: 400 });
  }

  if (err instanceof SyntaxError) {
    return NextResponse.json(
      { error: 'Invalid JSON request body' },
      { status: 400 }
    );
  }

  const fallbackMessage =
    err instanceof Error && err.message
      ? sanitizeErrorMessage(err.message)
      : 'Internal server error';

  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}

/**
 * Safely returns URL search parameters for both NextRequest and standard Request.
 */
export function getSearchParams(req: NextRequest): URLSearchParams {
  return req.nextUrl?.searchParams ?? new URL(req.url).searchParams;
}

/**
 * Parses a required JSON object request body, throwing HTTP 400 on empty or malformed JSON.
 */
export async function readJsonBody(
  req: NextRequest
): Promise<Record<string, unknown>> {
  let raw: string;
  try {
    raw = await req.text();
  } catch {
    throw new AppError('Unable to read request body', 400);
  }

  if (!raw.trim()) {
    throw new AppError('Request body is required and must be valid JSON', 400);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new AppError('Invalid JSON request body', 400);
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new AppError('Request body must be a JSON object', 400);
  }

  return parsed as Record<string, unknown>;
}

/**
 * Parses an optional JSON object request body (returning `{}` when empty,
 * while still rejecting malformed non-empty JSON with HTTP 400).
 */
export async function readOptionalJsonBody(
  req: NextRequest
): Promise<Record<string, unknown>> {
  let raw: string;
  try {
    raw = await req.text();
  } catch {
    return {};
  }

  if (!raw.trim()) {
    return {};
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new AppError('Invalid JSON request body', 400);
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new AppError('Request body must be a JSON object', 400);
  }

  return parsed as Record<string, unknown>;
}

/**
 * Resolves the acting trip member ID from JSON body, `x-member-id` header,
 * or `actorMemberId` query parameter.
 */
export function getActorMemberId(
  req: NextRequest,
  body?: Record<string, unknown> | null
): string | undefined {
  const fromBody =
    body && typeof body.actorMemberId === 'string'
      ? body.actorMemberId.trim()
      : '';
  if (fromBody) return fromBody;

  const fromHeader = req.headers.get('x-member-id')?.trim() ?? '';
  if (fromHeader) return fromHeader;

  const fromQuery = getSearchParams(req).get('actorMemberId')?.trim() ?? '';
  if (fromQuery) return fromQuery;

  return undefined;
}

/**
 * Injects resolved `actorMemberId` into a parsed request body when available.
 */
export function withActorMemberId(
  req: NextRequest,
  body: Record<string, unknown>
): Record<string, unknown> {
  const actorMemberId = getActorMemberId(req, body);
  if (actorMemberId === undefined) {
    return body;
  }
  return {
    ...body,
    actorMemberId,
  };
}

/**
 * Resolves the signed-in user from the HttpOnly session cookie, confirming the
 * user still exists in persistence. Returns null when unauthenticated.
 */
export async function getOptionalAuthUser(
  req: NextRequest
): Promise<AuthUser | null> {
  const token = extractSessionToken(req);
  if (!token) return null;
  const claims = verifySessionToken(token);
  if (!claims) return null;

  const dbUser = await getUserById(claims.userId);
  return dbUser ?? null;
}

/**
 * Requires an authenticated user session, throwing HTTP 401 otherwise.
 */
export async function requireAuthUser(req: NextRequest): Promise<AuthUser> {
  const user = await getOptionalAuthUser(req);
  if (!user) {
    throw new AppError('Authentication required. Please log in or sign up.', 401);
  }
  return user;
}

/**
 * Resolves and authorizes the acting `memberId` for a trip mutation:
 * - On real trips (`!trip.isDemo`): requires login (`401`), requires membership (`403`),
 *   and prevents impersonating another member (`403`).
 * - On demo trips (`trip.isDemo`): allows Demo Sandbox switching via explicit
 *   `actorMemberId`, or falls back to the signed-in demo member.
 */
export async function resolveAuthorizedTripActor(
  req: NextRequest,
  tripId: string,
  body?: Record<string, unknown> | null
): Promise<string> {
  const hydrated = await getTripHydrated(tripId);
  if (!hydrated) {
    throw new AppError('Trip not found', 404);
  }

  const requestedActorId = getActorMemberId(req, body);
  const user = await getOptionalAuthUser(req);

  if (!hydrated.trip.isDemo) {
    if (!user) {
      throw new AppError('Authentication required. Please log in or sign up.', 401);
    }
    const boundMember = hydrated.trip.members.find(
      (m) => m.userId === user.userId
    );
    if (!boundMember) {
      throw new AppError('You must join this trip before making changes.', 403);
    }
    if (requestedActorId && requestedActorId !== boundMember.memberId) {
      throw new AppError(
        'Cannot impersonate or act on behalf of another trip member.',
        403
      );
    }
    return boundMember.memberId;
  }

  if (requestedActorId) {
    return requestedActorId;
  }
  if (user) {
    const matched = hydrated.trip.members.find((m) => m.userId === user.userId);
    if (matched) return matched.memberId;
  }
  throw new AppError('actorMemberId is required', 400);
}

/**
 * Ensures the target trip exists and is not closed before mutating expenses.
 */
export async function ensureTripOpenForExpenses(
  tripId: string,
  closedMessage: string
): Promise<void> {
  const state = await getTripSyncState(tripId);
  if (!state) {
    throw new AppError('Trip not found', 404);
  }
  if (state.status === 'closed') {
    throw new AppError(closedMessage, 400);
  }
}
