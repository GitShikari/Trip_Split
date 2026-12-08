import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getDbStatus, isMongoConfigured } from '@/lib/db';
import { FinanceAuthorizationError } from '@/lib/finance';
import { ActivityModel } from '@/lib/models/Activity';
import { ExpenseModel } from '@/lib/models/Expense';
import { TripModel } from '@/lib/models/Trip';
import { buildDemoTripsData } from '@/lib/seed';
import {
  AppError,
  addStop,
  createExpense,
  createTrip,
  deleteExpense,
  ensureSeeded,
  getTripHydrated,
  getTripSyncState,
  joinTrip,
  listTripSummaries,
  removeStop,
  reorderStops,
  toggleSettlement,
  updateExpense,
  updateMember,
  updateStop,
  updateTripSettings,
} from '@/lib/repository';

let tempDir = '';
let tempDbPath = '';
let previousMongoUri: string | undefined;
let previousLocalDbPath: string | undefined;

beforeEach(async () => {
  previousMongoUri = process.env.MONGODB_URI;
  previousLocalDbPath = process.env.TRIPSPLIT_LOCAL_DB_PATH;
  delete process.env.MONGODB_URI;

  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'tripsplit-repo-test-'));
  tempDbPath = path.join(tempDir, 'local-db.json');
  process.env.TRIPSPLIT_LOCAL_DB_PATH = tempDbPath;
});

afterEach(async () => {
  if (previousMongoUri !== undefined) {
    process.env.MONGODB_URI = previousMongoUri;
  } else {
    delete process.env.MONGODB_URI;
  }

  if (previousLocalDbPath !== undefined) {
    process.env.TRIPSPLIT_LOCAL_DB_PATH = previousLocalDbPath;
  } else {
    delete process.env.TRIPSPLIT_LOCAL_DB_PATH;
  }

  if (tempDir) {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => undefined);
  }
});

describe('db status & repository persistence', () => {
  it('reports local-fallback mode when MONGODB_URI is unset', async () => {
    expect(isMongoConfigured()).toBe(false);
    process.env.MONGODB_URI = '   ';
    expect(isMongoConfigured()).toBe(false);
    process.env.MONGODB_URI = 'mongodb+srv://user:secret@example.mongodb.net/tripsplit';
    expect(isMongoConfigured()).toBe(true);
    delete process.env.MONGODB_URI;

    const status = await getDbStatus();
    expect(status.mode).toBe('local-fallback');
    expect(status.connected).toBe(true);
    expect(status.message.length).toBeGreaterThan(0);

    // Verify all seeded records pass Mongoose schema validation without errors
    const seed = buildDemoTripsData();
    for (const trip of seed.trips) {
      expect(new TripModel(trip).validateSync()).toBeUndefined();
    }
    for (const expense of seed.expenses) {
      expect(new ExpenseModel(expense).validateSync()).toBeUndefined();
    }
    for (const activity of seed.activities) {
      expect(new ActivityModel(activity).validateSync()).toBeUndefined();
    }
  });

  it('auto-seeds both Rajasthan & Goa demo trips cleanly and idempotently', async () => {
    await ensureSeeded();
    await ensureSeeded();

    const summaries = await listTripSummaries();
    expect(summaries).toHaveLength(2);

    const rajSummary = summaries.find((s) => s.tripId === 'trip-rajasthan-demo');
    const goaSummary = summaries.find((s) => s.tripId === 'trip-goa-demo');

    expect(rajSummary).toMatchObject({
      joinCode: 'RAJ2026',
      status: 'active',
      memberCount: 4,
      stopCount: 5,
      expenseCount: 3,
      totalTripCostMinor: 1260000,
    });

    expect(goaSummary).toMatchObject({
      joinCode: 'GOA2026',
      status: 'closed',
      memberCount: 4,
      stopCount: 4,
      expenseCount: 9,
      totalTripCostMinor: 5400000,
    });

    const rajByCode = await getTripHydrated('raj2026');
    expect(rajByCode).not.toBeNull();
    expect(rajByCode!.trip.stops.map((s) => s.name)).toEqual([
      'Delhi',
      'Jaipur',
      'Ajmer',
      'Pushkar',
      'Udaipur',
    ]);
    expect(rajByCode!.analytics.totalTripCostMinor).toBe(1260000);
    expect(rajByCode!.analytics.settlements).toHaveLength(3);

    const aman = rajByCode!.analytics.memberBalances.find((m) => m.memberName === 'Aman');
    const neha = rajByCode!.analytics.memberBalances.find((m) => m.memberName === 'Neha');
    expect(aman?.netMinor).toBe(490000);
    expect(neha?.netMinor).toBe(-30000);

    const goaHydrated = await getTripHydrated('GOA2026');
    expect(goaHydrated).not.toBeNull();
    expect(goaHydrated!.trip.status).toBe('closed');
    expect(goaHydrated!.analytics.categoryBreakdown.every((c) => c.count > 0)).toBe(true);
    const meera = goaHydrated!.trip.members.find((m) => m.name === 'Meera');
    expect(meera?.isActive).toBe(false);
    expect(meera?.leftAt).toBe('2026-11-22');
  });

  it('creates a new trip, clones a demo trip independently, and handles joining/reclaiming', async () => {
    const created = await createTrip({
      name: 'Custom Himachal Loop',
      origin: 'Delhi',
      destination: 'Manali',
      startDate: '2026-12-20',
      endDate: '2026-12-25',
      baseCurrency: 'INR',
      creatorName: 'Aarav',
      initialTravelMode: 'bus',
    });

    expect(created.trip.members).toHaveLength(1);
    expect(created.trip.members[0].role).toBe('admin');
    expect(created.trip.stops).toHaveLength(2);
    expect(created.trip.stops[0].type).toBe('origin');
    expect(created.trip.stops[0].travelModeFromPrev).toBeNull();
    expect(created.trip.stops[0].lat).not.toBeNull();
    expect(created.trip.stops[1].type).toBe('destination');
    expect(created.trip.stops[1].travelModeFromPrev).toBe('bus');
    expect(created.trip.stops[1].distanceFromPrevKm).toBeGreaterThan(0);

    const joined = await joinTrip({
      joinCode: created.trip.joinCode,
      name: 'Priya',
      joinedAt: '2026-12-22',
    });
    expect(joined.alreadyMember).toBe(false);
    expect(joined.member.joinedAt).toBe('2026-12-22');
    expect(joined.member.systemJoinedAt).toBeTruthy();

    const duplicateJoin = await joinTrip({
      joinCode: created.trip.joinCode,
      name: 'priya',
    });
    expect(duplicateJoin.alreadyMember).toBe(true);
    expect(duplicateJoin.member.memberId).toBe(joined.member.memberId);

    const reclaimed = await joinTrip({
      joinCode: created.trip.joinCode,
      name: 'Someone',
      reclaimMemberId: created.trip.members[0].memberId,
    });
    expect(reclaimed.alreadyMember).toBe(true);
    expect(reclaimed.member.memberId).toBe(created.trip.members[0].memberId);

    const cloned = await createTrip({
      name: 'My Editable Rajasthan Clone',
      origin: 'Delhi',
      destination: 'Udaipur',
      startDate: '2026-12-10',
      endDate: '2026-12-15',
      baseCurrency: 'INR',
      creatorName: 'Aman',
      initialTravelMode: 'train',
      cloneDemoSlug: 'rajasthan',
    });

    expect(cloned.trip.tripId).not.toBe('trip-rajasthan-demo');
    expect(cloned.trip.joinCode).not.toBe('RAJ2026');
    expect(cloned.trip.isDemo).toBe(true);
    expect(cloned.trip.demoSlug).toBeUndefined();
    expect(cloned.trip.status).toBe('active');
    expect(cloned.expenses).toHaveLength(3);
    expect(cloned.analytics.totalTripCostMinor).toBe(1260000);
  });

  it('supports middle stop insertion via afterStopId, mode updates, reordering, and stop removal', async () => {
    const created = await createTrip({
      name: 'Golden Triangle Plus',
      origin: 'Delhi',
      destination: 'Udaipur',
      startDate: '2026-12-10',
      endDate: '2026-12-15',
      baseCurrency: 'INR',
      creatorName: 'Aman',
      initialTravelMode: 'train',
    });
    const adminId = created.trip.members[0].memberId;
    const delhiId = created.trip.stops[0].stopId;

    const withJaipur = await addStop(created.trip.tripId, {
      actorMemberId: adminId,
      name: 'Jaipur',
      afterStopId: delhiId,
      travelModeFromPrev: 'train',
      notes: 'Pink City',
    });
    const jaipurStop = withJaipur.trip.stops[1];
    expect(withJaipur.trip.stops.map((s) => s.name)).toEqual([
      'Delhi',
      'Jaipur',
      'Udaipur',
    ]);

    const withPushkar = await addStop(created.trip.tripId, {
      actorMemberId: adminId,
      name: 'Pushkar',
      afterStopId: jaipurStop.stopId,
      travelModeFromPrev: 'car',
      notes: '',
    });
    expect(withPushkar.trip.stops.map((s) => s.name)).toEqual([
      'Delhi',
      'Jaipur',
      'Pushkar',
      'Udaipur',
    ]);

    const withAjmer = await addStop(created.trip.tripId, {
      actorMemberId: adminId,
      name: 'Ajmer',
      afterStopId: jaipurStop.stopId,
      travelModeFromPrev: 'car',
      notes: 'Inserted between Jaipur and Pushkar',
    });
    expect(withAjmer.trip.stops.map((s) => s.name)).toEqual([
      'Delhi',
      'Jaipur',
      'Ajmer',
      'Pushkar',
      'Udaipur',
    ]);
    expect(withAjmer.trip.stops[2].type).toBe('intermediate');
    expect(withAjmer.trip.stops[2].order).toBe(2);
    expect(withAjmer.trip.stops[2].lat).not.toBeNull();

    const ajmerId = withAjmer.trip.stops[2].stopId;
    const modeUpdated = await updateStop(created.trip.tripId, {
      actorMemberId: adminId,
      stopId: ajmerId,
      travelModeFromPrev: 'bus',
    });
    expect(modeUpdated.trip.stops[2].travelModeFromPrev).toBe('bus');

    // Origin must keep travelModeFromPrev === null even if updateStop passes a mode
    const originUpdated = await updateStop(created.trip.tripId, {
      actorMemberId: adminId,
      stopId: delhiId,
      travelModeFromPrev: 'flight',
    });
    expect(originUpdated.trip.stops[0].travelModeFromPrev).toBeNull();

    // Reorder Pushkar before Ajmer
    const stops = originUpdated.trip.stops;
    const reordered = await reorderStops(created.trip.tripId, {
      actorMemberId: adminId,
      orderedStopIds: [
        stops[0].stopId,
        stops[1].stopId,
        stops[3].stopId,
        stops[2].stopId,
        stops[4].stopId,
      ],
    });
    expect(reordered.trip.stops.map((s) => s.name)).toEqual([
      'Delhi',
      'Jaipur',
      'Pushkar',
      'Ajmer',
      'Udaipur',
    ]);

    const afterRemove = await removeStop(created.trip.tripId, ajmerId, adminId);
    expect(afterRemove.trip.stops.map((s) => s.name)).toEqual([
      'Delhi',
      'Jaipur',
      'Pushkar',
      'Udaipur',
    ]);

    // Removing down to < 2 stops must fail
    const pushkarId = afterRemove.trip.stops[2].stopId;
    const jaipurOnly = await removeStop(created.trip.tripId, pushkarId, adminId);
    const jaipurOnlyId = jaipurOnly.trip.stops[1].stopId;
    const twoStops = await removeStop(created.trip.tripId, jaipurOnlyId, adminId);
    await expect(
      removeStop(created.trip.tripId, twoStops.trip.stops[1].stopId, adminId)
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('enforces admin member lifecycle controls, early-leaver checks, and expense CRUD', async () => {
    const created = await createTrip({
      name: 'Coastal Crew',
      origin: 'Mumbai',
      destination: 'Goa',
      startDate: '2026-12-10',
      endDate: '2026-12-15',
      baseCurrency: 'INR',
      creatorName: 'Vikram',
      initialTravelMode: 'flight',
    });
    const tripId = created.trip.tripId;
    const adminId = created.trip.members[0].memberId;

    const { member: bob } = await joinTrip({
      joinCode: created.trip.joinCode,
      name: 'Bob',
      joinedAt: '2026-12-10',
    });
    const { member: carol } = await joinTrip({
      joinCode: created.trip.joinCode,
      name: 'Carol',
      joinedAt: '2026-12-10',
    });

    // Non-admin cannot mark a member left
    await expect(
      updateMember(tripId, carol.memberId, {
        actorMemberId: bob.memberId,
        leftAt: '2026-12-12',
        isActive: false,
      })
    ).rejects.toMatchObject({ statusCode: 403 });

    // Cannot demote the last admin
    await expect(
      updateMember(tripId, adminId, {
        actorMemberId: adminId,
        role: 'member',
      })
    ).rejects.toBeInstanceOf(AppError);

    // Admin marks Carol left early on Day 3 (2026-12-12)
    const afterLeave = await updateMember(tripId, carol.memberId, {
      actorMemberId: adminId,
      leftAt: '2026-12-12',
      isActive: false,
    });
    const updatedCarol = afterLeave.trip.members.find(
      (m) => m.memberId === carol.memberId
    );
    expect(updatedCarol?.isActive).toBe(false);
    expect(updatedCarol?.leftAt).toBe('2026-12-12');

    // Non-admin trying to include early leaver Carol on Day 4 expense gets 403
    await expect(
      createExpense(tripId, {
        actorMemberId: bob.memberId,
        title: 'Day 4 Dinner',
        amountMinor: 30000,
        category: 'food',
        expenseDate: '2026-12-13',
        isFixedCost: false,
        paidByMemberId: bob.memberId,
        splitType: 'equal',
        participantMemberIds: [adminId, bob.memberId, carol.memberId],
        adminOverrideMemberIds: [],
      })
    ).rejects.toBeInstanceOf(FinanceAuthorizationError);

    // Admin overriding Carol's inclusion succeeds
    const withOverride = await createExpense(tripId, {
      actorMemberId: adminId,
      title: 'Shared Villa Booking',
      amountMinor: 30000,
      category: 'stay',
      expenseDate: '2026-12-13',
      isFixedCost: true,
      paidByMemberId: adminId,
      splitType: 'equal',
      participantMemberIds: [adminId, bob.memberId, carol.memberId],
      adminOverrideMemberIds: [carol.memberId],
    });
    const exp = withOverride.expenses[0];
    expect(exp.splits.find((s) => s.memberId === carol.memberId)?.isAdminOverride).toBe(
      true
    );

    // Bob (not creator, not admin) cannot edit or delete Vikram's expense
    await expect(
      updateExpense(tripId, exp.expenseId, {
        actorMemberId: bob.memberId,
        title: 'Hacked Title',
      })
    ).rejects.toMatchObject({ statusCode: 403 });

    await expect(
      deleteExpense(tripId, exp.expenseId, bob.memberId)
    ).rejects.toMatchObject({ statusCode: 403 });

    // Two-party settlement: debtor marks paid (in_review), creditor confirms receipt (settled)
    const transferKey = withOverride.analytics.settlements[0].key;
    const inReview = await toggleSettlement(tripId, {
      actorMemberId: bob.memberId,
      transferKey,
      isPaid: true,
    });
    expect(inReview.analytics.settlements[0].status).toBe('in_review');
    expect(inReview.analytics.settlements[0].isPaid).toBe(false);

    const settled = await toggleSettlement(tripId, {
      actorMemberId: adminId,
      transferKey,
      action: 'confirm_received',
    });
    expect(settled.analytics.settlements[0].status).toBe('settled');
    expect(settled.analytics.settlements[0].isPaid).toBe(true);

    const closed = await updateTripSettings(tripId, {
      actorMemberId: adminId,
      status: 'closed',
    });
    expect(closed.trip.status).toBe('closed');
    expect(closed.trip.closedAt).not.toBeNull();

    const reopened = await updateTripSettings(tripId, {
      actorMemberId: adminId,
      status: 'active',
    });
    expect(reopened.trip.status).toBe('active');
    expect(reopened.trip.closedAt).toBeNull();

    const sync = await getTripSyncState(tripId);
    expect(sync).not.toBeNull();
    expect(sync!.revision).toBe(reopened.trip.revision);

    // Admin updates and then deletes the expense cleanly
    const afterUpdate = await updateExpense(tripId, exp.expenseId, {
      actorMemberId: adminId,
      title: 'Updated Villa Booking',
      amountMinor: 45000,
    });
    expect(afterUpdate.expenses[0].title).toBe('Updated Villa Booking');
    expect(afterUpdate.expenses[0].amountMinor).toBe(45000);
    expect(afterUpdate.expenses[0].isFixedCost).toBe(true);
    expect(
      afterUpdate.expenses[0].splits.find((s) => s.memberId === carol.memberId)
        ?.isAdminOverride
    ).toBe(true);
    expect(afterUpdate.analytics.totalTripCostMinor).toBe(45000);

    const afterDelete = await deleteExpense(tripId, exp.expenseId, adminId);
    expect(afterDelete.expenses).toHaveLength(0);
  });

  it('persists ALL 8 concurrent createExpense + 2 concurrent addStop mutations under Promise.all with zero lost writes', async () => {
    const created = await createTrip({
      name: 'Concurrency Stress Trip',
      origin: 'Delhi',
      destination: 'Udaipur',
      startDate: '2026-12-10',
      endDate: '2026-12-15',
      baseCurrency: 'INR',
      creatorName: 'Aman',
      initialTravelMode: 'train',
    });
    const tripId = created.trip.tripId;
    const amanId = created.trip.members[0].memberId;
    const delhiId = created.trip.stops[0].stopId;
    const { member: riya } = await joinTrip({
      joinCode: created.trip.joinCode,
      name: 'Riya',
      joinedAt: '2026-12-10',
    });
    const { member: karan } = await joinTrip({
      joinCode: created.trip.joinCode,
      name: 'Karan',
      joinedAt: '2026-12-10',
    });

    const beforeSync = await getTripSyncState(tripId);
    const initialRevision = beforeSync!.revision;

    const expensePayloads = Array.from({ length: 8 }, (_, idx) => ({
      actorMemberId: idx % 2 === 0 ? amanId : riya.memberId,
      title: `Concurrent Expense #${idx + 1}`,
      amountMinor: 10000 + idx * 100,
      category: 'food' as const,
      expenseDate: '2026-12-11',
      isFixedCost: false,
      paidByMemberId: idx % 3 === 0 ? amanId : idx % 3 === 1 ? riya.memberId : karan.memberId,
      splitType: 'equal' as const,
      participantMemberIds: [amanId, riya.memberId, karan.memberId],
      adminOverrideMemberIds: [],
    }));

    const results = await Promise.all([
      ...expensePayloads.map((payload) => createExpense(tripId, payload)),
      addStop(tripId, {
        actorMemberId: amanId,
        name: 'Jaipur',
        afterStopId: delhiId,
        travelModeFromPrev: 'train',
        notes: 'Concurrent stop 1',
      }),
      addStop(tripId, {
        actorMemberId: riya.memberId,
        name: 'Pushkar',
        afterStopId: delhiId,
        travelModeFromPrev: 'car',
        notes: 'Concurrent stop 2',
      }),
    ]);

    expect(results).toHaveLength(10);

    // Verify disk file is valid JSON and final state has all 8 expenses + 4 stops
    const rawJson = await fs.readFile(tempDbPath, 'utf8');
    expect(() => JSON.parse(rawJson)).not.toThrow();

    const finalTrip = await getTripHydrated(tripId);
    expect(finalTrip).not.toBeNull();
    expect(finalTrip!.expenses).toHaveLength(8);
    expect(finalTrip!.trip.stops).toHaveLength(4);
    expect(finalTrip!.trip.revision).toBe(initialRevision + 10);

    const stopNames = finalTrip!.trip.stops.map((s) => s.name);
    expect(stopNames).toContain('Jaipur');
    expect(stopNames).toContain('Pushkar');
    expect(finalTrip!.trip.stops[0].type).toBe('origin');
    expect(finalTrip!.trip.stops[0].travelModeFromPrev).toBeNull();
    expect(finalTrip!.trip.stops[3].type).toBe('destination');

    const expectedTotal = expensePayloads.reduce((sum, p) => sum + p.amountMinor, 0);
    expect(finalTrip!.analytics.totalTripCostMinor).toBe(expectedTotal);

    const netSum = finalTrip!.analytics.memberBalances.reduce(
      (sum, m) => sum + m.netMinor,
      0
    );
    expect(netSum).toBe(0);
  });
});
