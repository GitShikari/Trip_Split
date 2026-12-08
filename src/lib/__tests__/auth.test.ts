import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  createSessionToken,
  hashPassword,
  verifyPassword,
  verifySessionToken,
} from '../auth';
import {
  AppError,
  authenticateUser,
  createExpense,
  createTrip,
  getUserById,
  joinTrip,
  listTripSummaries,
  loginDemoUser,
  registerUser,
  toggleSettlement,
  updateMember,
  updateUserProfile,
} from '../repository';
import { DEMO_USER_PASSWORD } from '../seed';

let tempDir = '';
let prevMongoUri: string | undefined;
let prevLocalDbPath: string | undefined;

beforeEach(async () => {
  prevMongoUri = process.env.MONGODB_URI;
  prevLocalDbPath = process.env.TRIPSPLIT_LOCAL_DB_PATH;
  delete process.env.MONGODB_URI;

  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'tripsplit-auth-test-'));
  process.env.TRIPSPLIT_LOCAL_DB_PATH = path.join(tempDir, 'local-db.json');
});

afterEach(async () => {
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
  if (tempDir) {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => undefined);
  }
});

describe('Auth crypto & session tokens', () => {
  it('hashes and verifies passwords with scrypt and timingSafeEqual', () => {
    const hash = hashPassword('MySecretPass#2026');
    expect(hash.startsWith('scrypt:')).toBe(true);
    expect(verifyPassword('MySecretPass#2026', hash)).toBe(true);
    expect(verifyPassword('WrongPass', hash)).toBe(false);
    expect(verifyPassword('MySecretPass#2026', 'invalid-hash')).toBe(false);
  });

  it('signs and verifies HMAC-SHA256 session tokens and rejects tampered tokens', () => {
    const token = createSessionToken({
      userId: 'usr-test-1',
      fullName: 'Rohan Singh',
      username: 'rohan',
      avatarColor: '#4F46E5',
      upiId: 'rohan@oksbi',
      createdAt: '2026-12-07T00:00:00.000Z',
    });

    const decoded = verifySessionToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.userId).toBe('usr-test-1');
    expect(decoded?.username).toBe('rohan');
    expect(decoded?.upiId).toBe('rohan@oksbi');

    const tampered = `${token.slice(0, -4)}AAAA`;
    expect(verifySessionToken(tampered)).toBeNull();
    expect(verifySessionToken('malformed')).toBeNull();
  });
});

describe('User registration, login, UPI sync, two-party settlement & debt-exit guard', () => {
  it('registers users, prevents duplicate usernames, authenticates, and supports demo login', async () => {
    const rohan = await registerUser({
      fullName: 'Rohan Singh',
      username: 'Rohan_99',
      password: 'Password123',
      upiId: 'rohan@oksbi',
    });
    expect(rohan.username).toBe('rohan_99');
    expect(rohan.upiId).toBe('rohan@oksbi');

    await expect(
      registerUser({
        fullName: 'Another Rohan',
        username: 'rohan_99',
        password: 'Password123',
      })
    ).rejects.toThrowError(/already taken/i);

    const loggedIn = await authenticateUser({
      username: 'rohan_99',
      password: 'Password123',
    });
    expect(loggedIn.userId).toBe(rohan.userId);

    await expect(
      authenticateUser({
        username: 'rohan_99',
        password: 'wrong-password',
      })
    ).rejects.toThrowError(/invalid username or password/i);

    const demoAman = await loginDemoUser('aman');
    expect(demoAman.username).toBe('aman');
    expect(demoAman.upiId).toBe('aman.sharma@oksbi');

    const authAman = await authenticateUser({
      username: 'aman',
      password: DEMO_USER_PASSWORD,
    });
    expect(authAman.userId).toBe(demoAman.userId);

    const fetched = await getUserById(rohan.userId);
    expect(fetched?.fullName).toBe('Rohan Singh');
  });

  it('scopes listTripSummaries visibility to demo trips plus user-joined trips', async () => {
    const alice = await registerUser({
      fullName: 'Alice Sen',
      username: 'alicesen',
      password: 'Password123',
    });
    const bob = await registerUser({
      fullName: 'Bob Roy',
      username: 'bobroy',
      password: 'Password123',
    });

    const created = await createTrip(
      {
        name: 'Private Spiti Expedition',
        origin: 'Manali',
        destination: 'Kaza',
        startDate: '2026-12-10',
        endDate: '2026-12-15',
        baseCurrency: 'INR',
      },
      alice
    );

    const guestTrips = await listTripSummaries(null);
    expect(guestTrips.some((t) => t.tripId === created.trip.tripId)).toBe(false);
    expect(guestTrips.some((t) => t.tripId === 'trip-rajasthan-demo')).toBe(true);

    const bobTrips = await listTripSummaries(bob.userId);
    expect(bobTrips.some((t) => t.tripId === created.trip.tripId)).toBe(false);

    const aliceTrips = await listTripSummaries(alice.userId);
    const aliceTripCard = aliceTrips.find((t) => t.tripId === created.trip.tripId);
    expect(aliceTripCard).toBeDefined();
    expect(aliceTripCard?.isMember).toBe(true);
    expect(aliceTripCard?.myRole).toBe('admin');
  });

  it('enforces per-user UPI ID, two-party review settlement, and blocks leaving with unpaid/unconfirmed debts', async () => {
    const aman = await registerUser({
      fullName: 'Aman Host',
      username: 'amanhost',
      password: 'Password123',
      upiId: 'amanhost@oksbi',
    });
    const karan = await registerUser({
      fullName: 'Karan Rider',
      username: 'karanrider',
      password: 'Password123',
    });

    const created = await createTrip(
      {
        name: 'Ladakh Bike Loop',
        origin: 'Leh',
        destination: 'Nubra',
        startDate: '2026-12-10',
        endDate: '2026-12-14',
        baseCurrency: 'INR',
      },
      aman
    );
    const tripId = created.trip.tripId;
    const amanMemberId = created.trip.members[0].memberId;

    const joined = await joinTrip(
      { joinCode: created.trip.joinCode, joinedAt: '2026-12-10' },
      karan
    );
    const karanMemberId = joined.member.memberId;

    // Aman updates his UPI ID via profile and syncs across trips
    await updateUserProfile(aman.userId, { upiId: 'aman.new@okicici' });

    const withExpense = await createExpense(tripId, {
      actorMemberId: amanMemberId,
      title: 'Leh Homestay',
      amountMinor: 200000,
      category: 'stay',
      expenseDate: '2026-12-10',
      isFixedCost: true,
      paidByMemberId: amanMemberId,
      splitType: 'equal',
      participantMemberIds: [amanMemberId, karanMemberId],
    });

    const transfer = withExpense.analytics.settlements[0];
    expect(transfer.fromMemberId).toBe(karanMemberId);
    expect(transfer.toMemberId).toBe(amanMemberId);
    expect(transfer.toUpiId).toBe('aman.new@okicici');
    expect(transfer.status).toBe('pending');
    expect(transfer.isPaid).toBe(false);

    // 1. Karan cannot leave while debt is pending
    await expect(
      updateMember(tripId, karanMemberId, {
        actorMemberId: karanMemberId,
        leftAt: '2026-12-12',
        isActive: false,
      })
    ).rejects.toThrowError(/cannot leave the trip/i);

    // 2. Aman (creditor) cannot mark Karan's payment as paid for review
    await expect(
      toggleSettlement(tripId, {
        actorMemberId: amanMemberId,
        transferKey: transfer.key,
        action: 'mark_paid',
      })
    ).rejects.toBeInstanceOf(AppError);

    // 3. Karan marks paid -> enters in_review
    const inReview = await toggleSettlement(tripId, {
      actorMemberId: karanMemberId,
      transferKey: transfer.key,
      action: 'mark_paid',
    });
    expect(inReview.analytics.settlements[0].status).toBe('in_review');
    expect(inReview.analytics.settlements[0].isPaid).toBe(false);

    // 4. Karan CANNOT confirm receipt himself, and CANNOT leave while still in_review
    await expect(
      toggleSettlement(tripId, {
        actorMemberId: karanMemberId,
        transferKey: transfer.key,
        action: 'confirm_received',
      })
    ).rejects.toThrowError(/recipient/i);

    await expect(
      updateMember(tripId, karanMemberId, {
        actorMemberId: amanMemberId,
        leftAt: '2026-12-12',
        isActive: false,
      })
    ).rejects.toThrowError(/awaiting recipient confirmation/i);

    // 5. Aman confirms receipt -> settled!
    const settled = await toggleSettlement(tripId, {
      actorMemberId: amanMemberId,
      transferKey: transfer.key,
      action: 'confirm_received',
    });
    expect(settled.analytics.settlements[0].status).toBe('settled');
    expect(settled.analytics.settlements[0].isPaid).toBe(true);

    // 6. Now Karan can leave cleanly!
    const afterLeave = await updateMember(tripId, karanMemberId, {
      actorMemberId: karanMemberId,
      leftAt: '2026-12-12',
      isActive: false,
    });
    const karanAfter = afterLeave.trip.members.find((m) => m.memberId === karanMemberId);
    expect(karanAfter?.isActive).toBe(false);
    expect(karanAfter?.leftAt).toBe('2026-12-12');
  });
});
