import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ZodError, z } from 'zod';
import * as dbModule from '@/lib/db';
import { FinanceAuthorizationError, FinanceValidationError } from '@/lib/finance';
import { AppError } from '@/lib/repository';
import { getActorMemberId, handleApiError } from '../_utils';
import { GET as getHealth } from '../health/route';
import { POST as signupRoute } from '../auth/signup/route';
import { POST as loginRoute } from '../auth/login/route';
import { POST as demoLoginRoute } from '../auth/demo/route';
import { POST as logoutRoute } from '../auth/logout/route';
import { GET as meRoute, PATCH as patchMeRoute } from '../auth/me/route';
import { GET as listTrips, POST as createTripRoute } from '../trips/route';
import { POST as joinTripRoute } from '../trips/join/route';
import { GET as getTripRoute, PATCH as patchTripRoute } from '../trips/[tripId]/route';
import { GET as syncTripRoute } from '../trips/[tripId]/sync/route';
import { PATCH as patchMemberRoute } from '../trips/[tripId]/members/[memberId]/route';
import {
  DELETE as deleteStopRoute,
  PATCH as patchStopRoute,
  POST as postStopRoute,
} from '../trips/[tripId]/stops/route';
import { POST as reorderStopsRoute } from '../trips/[tripId]/stops/reorder/route';
import { POST as postExpenseRoute } from '../trips/[tripId]/expenses/route';
import {
  DELETE as deleteExpenseRoute,
  PATCH as patchExpenseRoute,
} from '../trips/[tripId]/expenses/[expenseId]/route';
import { POST as postSettlementRoute } from '../trips/[tripId]/settlements/route';
import { GET as getSuggestionsRoute } from '../trips/[tripId]/suggestions/route';

let tempDir = '';
let tempDbPath = '';
let prevMongoUri: string | undefined;
let prevLocalDbPath: string | undefined;
let prevGeminiKey: string | undefined;

function makeReq(
  url: string,
  options?: {
    method?: string;
    body?: unknown;
    rawBody?: string;
    headers?: Record<string, string>;
  }
): NextRequest {
  const method = options?.method ?? 'GET';
  const headers = new Headers(options?.headers ?? {});
  let body: string | undefined;
  if (options?.rawBody !== undefined) {
    body = options.rawBody;
  } else if (options?.body !== undefined) {
    body = JSON.stringify(options.body);
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
  }
  return new NextRequest(url, {
    method,
    headers,
    ...(body !== undefined ? { body } : {}),
  });
}

beforeEach(async () => {
  prevMongoUri = process.env.MONGODB_URI;
  prevLocalDbPath = process.env.TRIPSPLIT_LOCAL_DB_PATH;
  prevGeminiKey = process.env.GEMINI_API_KEY;

  delete process.env.MONGODB_URI;
  delete process.env.GEMINI_API_KEY;

  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'tripsplit-api-test-'));
  tempDbPath = path.join(tempDir, 'local-db.json');
  process.env.TRIPSPLIT_LOCAL_DB_PATH = tempDbPath;
});

afterEach(async () => {
  vi.restoreAllMocks();

  if (prevMongoUri !== undefined) {
    process.env.MONGODB_URI = prevMongoUri;
  } else {
    delete process.env.MONGODB_URI;
  }

  if (prevLocalDbPath !== undefined) {
    process.env.TRIPSPLIT_LOCAL_DB_PATH = prevLocalDbPath;
  } else {
    delete process.env.TRIPSPLIT_LOCAL_DB_PATH;
  }

  if (prevGeminiKey !== undefined) {
    process.env.GEMINI_API_KEY = prevGeminiKey;
  } else {
    delete process.env.GEMINI_API_KEY;
  }

  if (tempDir) {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => undefined);
  }
});

function extractSessionCookieHeader(res: Response): string {
  const cookie = res.headers.get('set-cookie') ?? '';
  const firstPart = cookie.split(';')[0] ?? '';
  return firstPart;
}

describe('API error helpers & actor resolution', () => {
  it('maps AppError, Finance errors, ZodError, SyntaxError, and generic errors cleanly', async () => {
    const appRes = handleApiError(new AppError('Conflict error', 409));
    expect(appRes.status).toBe(409);
    expect(await appRes.json()).toEqual({ error: 'Conflict error' });

    const authRes = handleApiError(new FinanceAuthorizationError('Late joiner restricted'));
    expect(authRes.status).toBe(403);
    expect(await authRes.json()).toEqual({ error: 'Late joiner restricted' });

    const valRes = handleApiError(new FinanceValidationError('Bad exact split'));
    expect(valRes.status).toBe(400);
    expect(await valRes.json()).toEqual({ error: 'Bad exact split' });

    let zodErr!: ZodError;
    try {
      z.object({ count: z.number() }).parse({ count: 'abc' });
    } catch (e) {
      zodErr = e as ZodError;
    }
    const zodRes = handleApiError(zodErr);
    expect(zodRes.status).toBe(400);
    const zodJson = await zodRes.json();
    expect(zodJson.error).toContain('count:');

    const syntaxRes = handleApiError(new SyntaxError('Unexpected token'));
    expect(syntaxRes.status).toBe(400);
    expect(await syntaxRes.json()).toEqual({ error: 'Invalid JSON request body' });

    const errRes = handleApiError(
      new Error('Failed mongodb+srv://admin:supersecret@cluster.mongodb.net/db')
    );
    expect(errRes.status).toBe(500);
    const errJson = await errRes.json();
    expect(errJson.error).not.toContain('supersecret');
    expect(errJson.error).toContain('mongodb+srv://[redacted]');
  });

  it('resolves actorMemberId from body, x-member-id header, or query string', () => {
    const req1 = makeReq('http://localhost/api/test?actorMemberId=mem-query', {
      headers: { 'x-member-id': 'mem-header' },
    });
    expect(getActorMemberId(req1, { actorMemberId: 'mem-body' })).toBe('mem-body');
    expect(getActorMemberId(req1, {})).toBe('mem-header');

    const req2 = makeReq('http://localhost/api/test?actorMemberId=mem-query');
    expect(getActorMemberId(req2, {})).toBe('mem-query');
    expect(getActorMemberId(makeReq('http://localhost/api/test'), {})).toBeUndefined();
  });
});

describe('API route handlers end-to-end', () => {
  it('GET /api/health returns 200 in local-fallback and 503 when Mongo disconnected', async () => {
    const resOk = await getHealth();
    expect(resOk.status).toBe(200);
    const okBody = await resOk.json();
    expect(okBody).toMatchObject({
      ok: true,
      database: 'local-fallback',
      connected: true,
    });
    expect(typeof okBody.timestamp).toBe('string');

    vi.spyOn(dbModule, 'getDbStatus').mockResolvedValueOnce({
      mode: 'mongodb',
      connected: false,
      message: 'MongoDB unreachable',
    });
    const resDown = await getHealth();
    expect(resDown.status).toBe(503);
    expect(await resDown.json()).toMatchObject({
      ok: false,
      database: 'mongodb',
      connected: false,
      message: 'MongoDB unreachable',
    });
  });

  it('GET/POST /api/trips, auth signup/login/me/logout, anti-impersonation, and GET /sync', async () => {
    // Guest sees only the 2 demo trips
    const guestListRes = await listTrips(makeReq('http://localhost/api/trips'));
    expect(guestListRes.status).toBe(200);
    const guestListData = await guestListRes.json();
    expect(guestListData.trips).toHaveLength(2);

    // Guest cannot create a real trip (401)
    const unauthCreateRes = await createTripRoute(
      makeReq('http://localhost/api/trips', {
        method: 'POST',
        body: {
          name: 'Blocked Guest Trip',
          origin: 'Kochi',
          destination: 'Alleppey',
          startDate: '2026-12-20',
          endDate: '2026-12-24',
          baseCurrency: 'INR',
        },
      })
    );
    expect(unauthCreateRes.status).toBe(401);

    // Signup Vikram & Ananya
    const vikramSignup = await signupRoute(
      makeReq('http://localhost/api/auth/signup', {
        method: 'POST',
        body: {
          fullName: 'Vikram Rao',
          username: 'vikramrao',
          password: 'Password123',
          upiId: 'vikramrao@oksbi',
        },
      })
    );
    expect(vikramSignup.status).toBe(201);
    const vikramCookie = extractSessionCookieHeader(vikramSignup);
    expect(vikramCookie).toContain('tripsplit_session=');

    const meVikram = await meRoute(
      makeReq('http://localhost/api/auth/me', {
        headers: { cookie: vikramCookie },
      })
    );
    expect(meVikram.status).toBe(200);
    expect((await meVikram.json()).user.username).toBe('vikramrao');

    const badJsonRes = await createTripRoute(
      makeReq('http://localhost/api/trips', {
        method: 'POST',
        rawBody: '{not-json',
        headers: { cookie: vikramCookie },
      })
    );
    expect(badJsonRes.status).toBe(400);

    const createRes = await createTripRoute(
      makeReq('http://localhost/api/trips', {
        method: 'POST',
        headers: { cookie: vikramCookie },
        body: {
          name: 'Kerala Backwaters',
          origin: 'Kochi',
          destination: 'Alleppey',
          startDate: '2026-12-20',
          endDate: '2026-12-24',
          baseCurrency: 'INR',
          initialTravelMode: 'ferry',
        },
      })
    );
    expect(createRes.status).toBe(201);
    const created = await createRes.json();
    expect(created.trip.name).toBe('Kerala Backwaters');
    expect(created.trip.members[0].username).toBe('vikramrao');
    expect(created.trip.members[0].upiId).toBe('vikramrao@oksbi');
    const tripId = created.trip.tripId as string;
    const adminId = created.trip.members[0].memberId as string;

    // Guest clone creates a demo sandbox copy; logged-in clone creates a private real trip
    const guestCloneRes = await createTripRoute(
      makeReq('http://localhost/api/trips', {
        method: 'POST',
        body: { cloneDemoSlug: 'rajasthan' },
      })
    );
    expect(guestCloneRes.status).toBe(201);
    const guestCloned = await guestCloneRes.json();
    expect(guestCloned.trip.isDemo).toBe(true);
    expect(guestCloned.trip.stops.length).toBe(5);

    // Unauthenticated join to a real trip is rejected with 401
    const unauthJoinRes = await joinTripRoute(
      makeReq('http://localhost/api/trips/join', {
        method: 'POST',
        body: {
          joinCode: created.trip.joinCode,
          name: 'Guest Intruder',
        },
      })
    );
    expect(unauthJoinRes.status).toBe(401);

    const ananyaSignup = await signupRoute(
      makeReq('http://localhost/api/auth/signup', {
        method: 'POST',
        body: {
          fullName: 'Ananya Sen',
          username: 'ananyasen',
          password: 'Password123',
        },
      })
    );
    expect(ananyaSignup.status).toBe(201);
    const ananyaCookie = extractSessionCookieHeader(ananyaSignup);

    // Ananya updates her UPI ID via PATCH /api/auth/me
    const upiUpdateRes = await patchMeRoute(
      makeReq('http://localhost/api/auth/me', {
        method: 'PATCH',
        headers: { cookie: ananyaCookie },
        body: { upiId: 'ananya@ybl' },
      })
    );
    expect(upiUpdateRes.status).toBe(200);
    expect((await upiUpdateRes.json()).user.upiId).toBe('ananya@ybl');

    const joinRes = await joinTripRoute(
      makeReq('http://localhost/api/trips/join', {
        method: 'POST',
        headers: { cookie: ananyaCookie },
        body: {
          joinCode: created.trip.joinCode,
          joinedAt: '2026-12-21',
        },
      })
    );
    expect(joinRes.status).toBe(200);
    const joined = await joinRes.json();
    expect(joined.alreadyMember).toBe(false);
    expect(joined.joinedMember.name).toBe('Ananya Sen');
    expect(joined.joinedMember.upiId).toBe('ananya@ybl');
    const ananyaId = joined.joinedMember.memberId as string;

    // Visibility scoping: Ananya sees Kerala Backwaters, guest does NOT
    const ananyaList = await listTrips(
      makeReq('http://localhost/api/trips', { headers: { cookie: ananyaCookie } })
    );
    expect(
      (await ananyaList.json()).trips.some((t: { tripId: string }) => t.tripId === tripId)
    ).toBe(true);

    const missingTripRes = await getTripRoute(
      makeReq('http://localhost/api/trips/does-not-exist'),
      { params: Promise.resolve({ tripId: 'does-not-exist' }) }
    );
    expect(missingTripRes.status).toBe(404);

    const getRes = await getTripRoute(
      makeReq(`http://localhost/api/trips/${tripId}`),
      { params: Promise.resolve({ tripId }) }
    );
    expect(getRes.status).toBe(200);
    const fetched = await getRes.json();
    const revBeforePatch = fetched.trip.revision as number;

    const syncSameRes = await syncTripRoute(
      makeReq(`http://localhost/api/trips/${tripId}/sync?sinceRev=${revBeforePatch}`),
      { params: Promise.resolve({ tripId }) }
    );
    expect(syncSameRes.status).toBe(200);
    const syncSame = await syncSameRes.json();
    expect(syncSame).toMatchObject({
      changed: false,
      revision: revBeforePatch,
    });
    expect(syncSame.payload).toBeUndefined();

    // Anti-impersonation: Ananya passing Admin's x-member-id is blocked with 403
    const impersonatePatch = await patchTripRoute(
      makeReq(`http://localhost/api/trips/${tripId}`, {
        method: 'PATCH',
        headers: { cookie: ananyaCookie, 'x-member-id': adminId },
        body: { name: 'Impersonated' },
      }),
      { params: Promise.resolve({ tripId }) }
    );
    expect(impersonatePatch.status).toBe(403);

    const nonAdminPatch = await patchTripRoute(
      makeReq(`http://localhost/api/trips/${tripId}`, {
        method: 'PATCH',
        headers: { cookie: ananyaCookie, 'x-member-id': ananyaId },
        body: { name: 'Should Fail' },
      }),
      { params: Promise.resolve({ tripId }) }
    );
    expect(nonAdminPatch.status).toBe(403);

    const adminPatch = await patchTripRoute(
      makeReq(`http://localhost/api/trips/${tripId}`, {
        method: 'PATCH',
        headers: { cookie: vikramCookie },
        body: { name: 'Kerala Backwaters Deluxe' },
      }),
      { params: Promise.resolve({ tripId }) }
    );
    expect(adminPatch.status).toBe(200);
    const patched = await adminPatch.json();
    expect(patched.trip.name).toBe('Kerala Backwaters Deluxe');

    const syncChangedRes = await syncTripRoute(
      makeReq(`http://localhost/api/trips/${tripId}/sync?sinceRev=${revBeforePatch}`),
      { params: Promise.resolve({ tripId }) }
    );
    expect(syncChangedRes.status).toBe(200);
    const syncChanged = await syncChangedRes.json();
    expect(syncChanged.changed).toBe(true);
    expect(syncChanged.revision).toBe(revBeforePatch + 1);
    expect(syncChanged.payload.trip.name).toBe('Kerala Backwaters Deluxe');

    // Demo login, login, and logout smoke test
    const demoRes = await demoLoginRoute(
      makeReq('http://localhost/api/auth/demo', {
        method: 'POST',
        body: { username: 'aman' },
      })
    );
    expect(demoRes.status).toBe(200);
    expect((await demoRes.json()).user.username).toBe('aman');

    const loginRes = await loginRoute(
      makeReq('http://localhost/api/auth/login', {
        method: 'POST',
        body: { username: 'vikramrao', password: 'Password123' },
      })
    );
    expect(loginRes.status).toBe(200);

    const logoutRes = await logoutRoute();
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers.get('set-cookie')).toContain('Max-Age=0');
  });

  it('handles members, stops, expenses (closed check + auth), settlements, and suggestions', async () => {
    const tripId = 'trip-rajasthan-demo';
    const amanId = 'mem-raj-aman';
    const nehaId = 'mem-raj-neha';

    // Member PATCH
    const memberRes = await patchMemberRoute(
      makeReq(`http://localhost/api/trips/${tripId}/members/${nehaId}`, {
        method: 'PATCH',
        headers: { 'x-member-id': amanId },
        body: { joinedAt: '2026-12-13' },
      }),
      { params: Promise.resolve({ tripId, memberId: nehaId }) }
    );
    expect(memberRes.status).toBe(200);

    // Stops POST -> PATCH -> REORDER -> DELETE
    const addStopRes = await postStopRoute(
      makeReq(`http://localhost/api/trips/${tripId}/stops`, {
        method: 'POST',
        body: {
          actorMemberId: amanId,
          name: 'Jodhpur',
          afterStopId: 'stop-raj-pushkar',
          travelModeFromPrev: 'car',
        },
      }),
      { params: Promise.resolve({ tripId }) }
    );
    expect(addStopRes.status).toBe(201);
    const withJodhpur = await addStopRes.json();
    const jodhpur = withJodhpur.trip.stops.find((s: { name: string }) => s.name === 'Jodhpur');
    expect(jodhpur).toBeTruthy();

    const patchStopRes = await patchStopRoute(
      makeReq(`http://localhost/api/trips/${tripId}/stops`, {
        method: 'PATCH',
        body: {
          actorMemberId: amanId,
          stopId: jodhpur.stopId,
          travelModeFromPrev: 'train',
        },
      }),
      { params: Promise.resolve({ tripId }) }
    );
    expect(patchStopRes.status).toBe(200);

    const reversedIds = withJodhpur.trip.stops.map((s: { stopId: string }) => s.stopId);
    const reorderRes = await reorderStopsRoute(
      makeReq(`http://localhost/api/trips/${tripId}/stops/reorder`, {
        method: 'POST',
        body: {
          actorMemberId: amanId,
          orderedStopIds: reversedIds,
        },
      }),
      { params: Promise.resolve({ tripId }) }
    );
    expect(reorderRes.status).toBe(200);

    const deleteStopRes = await deleteStopRoute(
      makeReq(
        `http://localhost/api/trips/${tripId}/stops?stopId=${encodeURIComponent(
          jodhpur.stopId
        )}`,
        {
          method: 'DELETE',
          headers: { 'x-member-id': amanId },
        }
      ),
      { params: Promise.resolve({ tripId }) }
    );
    expect(deleteStopRes.status).toBe(200);

    // Closed trip rejects expense POST / PATCH / DELETE with 400
    const closedPost = await postExpenseRoute(
      makeReq('http://localhost/api/trips/trip-goa-demo/expenses', {
        method: 'POST',
        body: {
          actorMemberId: 'mem-goa-kabir',
          title: 'Late Ice Cream',
          amountMinor: 50000,
          category: 'food',
          expenseDate: '2026-11-21',
          paidByMemberId: 'mem-goa-kabir',
          splitType: 'equal',
          participantMemberIds: ['mem-goa-kabir'],
        },
      }),
      { params: Promise.resolve({ tripId: 'trip-goa-demo' }) }
    );
    expect(closedPost.status).toBe(400);
    expect((await closedPost.json()).error).toContain('Trip is closed');

    const closedPatch = await patchExpenseRoute(
      makeReq('http://localhost/api/trips/trip-goa-demo/expenses/exp-goa-1', {
        method: 'PATCH',
        body: { actorMemberId: 'mem-goa-kabir', title: 'Edited' },
      }),
      { params: Promise.resolve({ tripId: 'trip-goa-demo', expenseId: 'exp-goa-1' }) }
    );
    expect(closedPatch.status).toBe(400);

    const closedDelete = await deleteExpenseRoute(
      makeReq(
        'http://localhost/api/trips/trip-goa-demo/expenses/exp-goa-1?actorMemberId=mem-goa-kabir',
        { method: 'DELETE' }
      ),
      { params: Promise.resolve({ tripId: 'trip-goa-demo', expenseId: 'exp-goa-1' }) }
    );
    expect(closedDelete.status).toBe(400);

    // Late joiner restriction returns 403
    const lateJoinerPost = await postExpenseRoute(
      makeReq(`http://localhost/api/trips/${tripId}/expenses`, {
        method: 'POST',
        body: {
          actorMemberId: amanId,
          title: 'Jaipur Breakfast',
          amountMinor: 100000,
          category: 'food',
          expenseDate: '2026-12-10',
          paidByMemberId: amanId,
          splitType: 'equal',
          participantMemberIds: [amanId, nehaId],
        },
      }),
      { params: Promise.resolve({ tripId }) }
    );
    expect(lateJoinerPost.status).toBe(403);

    // Valid expense POST -> PATCH -> DELETE
    const validExpPost = await postExpenseRoute(
      makeReq(`http://localhost/api/trips/${tripId}/expenses`, {
        method: 'POST',
        body: {
          actorMemberId: amanId,
          title: 'Udaipur Boat Ride',
          amountMinor: 200000,
          category: 'activities',
          expenseDate: '2026-12-14',
          paidByMemberId: amanId,
          splitType: 'equal',
          participantMemberIds: [amanId, nehaId],
        },
      }),
      { params: Promise.resolve({ tripId }) }
    );
    expect(validExpPost.status).toBe(201);
    const afterAddExp = await validExpPost.json();
    const createdExp = afterAddExp.expenses.find(
      (e: { title: string }) => e.title === 'Udaipur Boat Ride'
    );
    expect(createdExp).toBeTruthy();

    const patchExpRes = await patchExpenseRoute(
      makeReq(`http://localhost/api/trips/${tripId}/expenses/${createdExp.expenseId}`, {
        method: 'PATCH',
        body: { actorMemberId: amanId, title: 'Udaipur Sunset Boat' },
      }),
      { params: Promise.resolve({ tripId, expenseId: createdExp.expenseId }) }
    );
    expect(patchExpRes.status).toBe(200);

    const deleteExpRes = await deleteExpenseRoute(
      makeReq(
        `http://localhost/api/trips/${tripId}/expenses/${createdExp.expenseId}?actorMemberId=${amanId}`,
        { method: 'DELETE' }
      ),
      { params: Promise.resolve({ tripId, expenseId: createdExp.expenseId }) }
    );
    expect(deleteExpRes.status).toBe(200);

    // Two-party settlement on Rajasthan demo: debtor marks paid (in_review), recipient confirms (settled)
    const firstTransfer = afterAddExp.analytics.settlements[0];
    const transferKey = firstTransfer.key as string;
    const debtorId = firstTransfer.fromMemberId as string;
    const creditorId = firstTransfer.toMemberId as string;

    const inReviewRes = await postSettlementRoute(
      makeReq(`http://localhost/api/trips/${tripId}/settlements`, {
        method: 'POST',
        body: {
          actorMemberId: debtorId,
          transferKey,
          action: 'mark_paid',
        },
      }),
      { params: Promise.resolve({ tripId }) }
    );
    expect(inReviewRes.status).toBe(200);
    const inReviewData = await inReviewRes.json();
    expect(inReviewData.trip.inReviewTransferKeys).toContain(transferKey);
    expect(inReviewData.analytics.settlements[0].status).toBe('in_review');

    // Debtor cannot self-confirm receipt
    const selfConfirmRes = await postSettlementRoute(
      makeReq(`http://localhost/api/trips/${tripId}/settlements`, {
        method: 'POST',
        body: {
          actorMemberId: debtorId,
          transferKey,
          action: 'confirm_received',
        },
      }),
      { params: Promise.resolve({ tripId }) }
    );
    expect(selfConfirmRes.status).toBe(403);

    // Debtor cannot leave while in_review
    const blockedLeaveRes = await patchMemberRoute(
      makeReq(`http://localhost/api/trips/${tripId}/members/${debtorId}`, {
        method: 'PATCH',
        headers: { 'x-member-id': debtorId },
        body: { leftAt: '2026-12-14', isActive: false },
      }),
      { params: Promise.resolve({ tripId, memberId: debtorId }) }
    );
    expect(blockedLeaveRes.status).toBe(400);

    // Creditor confirms receipt -> settled!
    const settleRes = await postSettlementRoute(
      makeReq(`http://localhost/api/trips/${tripId}/settlements`, {
        method: 'POST',
        body: {
          actorMemberId: creditorId,
          transferKey,
          action: 'confirm_received',
        },
      }),
      { params: Promise.resolve({ tripId }) }
    );
    expect(settleRes.status).toBe(200);
    const settledData = await settleRes.json();
    expect(settledData.trip.settledTransferKeys).toContain(transferKey);
    expect(settledData.analytics.settlements[0].status).toBe('settled');

    // Suggestions GET
    const badSug = await getSuggestionsRoute(
      makeReq(`http://localhost/api/trips/${tripId}/suggestions`),
      { params: Promise.resolve({ tripId }) }
    );
    expect(badSug.status).toBe(400);

    const unknownStopSug = await getSuggestionsRoute(
      makeReq(`http://localhost/api/trips/${tripId}/suggestions?stopId=stop-missing`),
      { params: Promise.resolve({ tripId }) }
    );
    expect(unknownStopSug.status).toBe(404);

    const sugRes = await getSuggestionsRoute(
      makeReq(`http://localhost/api/trips/${tripId}/suggestions?stopId=stop-raj-jaipur`),
      { params: Promise.resolve({ tripId }) }
    );
    expect(sugRes.status).toBe(200);
    const sugData = await sugRes.json();
    expect(sugData.stopName).toBe('Jaipur');
    expect(sugData.estimatedLegFromPrev?.fromName).toBe('Delhi');

    const sugByNameRes = await getSuggestionsRoute(
      makeReq(`http://localhost/api/trips/${tripId}/suggestions?stopName=Udaipur`),
      { params: Promise.resolve({ tripId }) }
    );
    expect(sugByNameRes.status).toBe(200);
    const sugByNameData = await sugByNameRes.json();
    expect(sugByNameData.stopName).toBe('Udaipur');
  });
});
