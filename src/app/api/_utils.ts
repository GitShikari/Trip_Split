import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { FinanceAuthorizationError, FinanceValidationError } from '@/lib/finance';
import { AppError, getTripSyncState } from '@/lib/repository';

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
