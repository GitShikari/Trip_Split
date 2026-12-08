import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { z } from 'zod';
import {
  ActivityItem,
  ActivityType,
  AuthUser,
  CreateExpenseSchema,
  CreateStopSchema,
  CreateTripSchema,
  DemoLoginSchema,
  ExpenseItem,
  JoinTripSchema,
  LoginSchema,
  ReorderStopsSchema,
  RouteStop,
  SettlementAction,
  SignupSchema,
  StoredUserRecord,
  TRAVEL_MODE_META,
  ToggleSettlementSchema,
  TravelMode,
  TripHydratedPayload,
  TripMember,
  TripRecord,
  TripStatus,
  TripSummaryCard,
  UpdateExpenseSchema,
  UpdateMemberSchema,
  UpdateProfileSchema,
  UpdateStopSchema,
  UpdateTripSchema,
} from '../types/trip';
import { hashPassword, verifyPassword } from './auth';
import { connectToMongo, isMongoConfigured } from './db';
import { lookupOfflineCoords } from './destinations';
import {
  computeSplits,
  computeTripAnalytics,
  validateExpenseParticipants,
} from './finance';
import { ActivityModel } from './models/Activity';
import { ExpenseModel } from './models/Expense';
import { TripModel } from './models/Trip';
import { UserModel } from './models/User';
import { buildDemoTripsData, buildDemoUsersData } from './seed';

export class AppError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

interface LocalDbState {
  users: StoredUserRecord[];
  trips: TripRecord[];
  expenses: ExpenseItem[];
  activities: ActivityItem[];
}

declare global {
  // eslint-disable-next-line no-var
  var __tripsplitMongoSeededPromise: Promise<void> | null | undefined;
}

declare global {
  // eslint-disable-next-line no-var
  var __tripsplitLocalMutexQueue: Promise<void> | undefined;
}

const AVATAR_COLORS = [
  '#EA580C',
  '#4F46E5',
  '#0D9488',
  '#D97706',
  '#0284C7',
  '#7C3AED',
  '#D94787',
  '#16A34A',
];

const JOIN_CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function shortId(): string {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 10);
}

function makeId(prefix: string): string {
  return `${prefix}-${shortId()}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function todayYmd(): string {
  return new Date().toISOString().slice(0, 10);
}

function pickAvatarColor(index: number): string {
  return AVATAR_COLORS[index % AVATAR_COLORS.length];
}

function generateRandomJoinCode(length = 6): string {
  let code = '';
  const bytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i++) {
    code += JOIN_CODE_CHARS[bytes[i] % JOIN_CODE_CHARS.length];
  }
  return code;
}

function parseSchema<S extends z.ZodTypeAny>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const field = firstIssue?.path?.length ? `${firstIssue.path.join('.')}: ` : '';
    throw new AppError(`${field}${firstIssue?.message ?? 'Invalid request payload'}`, 400);
  }
  return result.data;
}

function getLocalDbPath(): string {
  const override = process.env.TRIPSPLIT_LOCAL_DB_PATH?.trim();
  return override && override.length > 0
    ? override
    : path.join(process.cwd(), 'data', 'local-db.json');
}

/**
 * Serializes asynchronous operations against the local JSON database using a
 * global promise queue so concurrent Promise.all writes never corrupt data.
 */
export function withLocalMutex<T>(fn: () => Promise<T>): Promise<T> {
  const prev = globalThis.__tripsplitLocalMutexQueue ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  globalThis.__tripsplitLocalMutexQueue = prev.then(
    () => current,
    () => current
  );

  return prev.then(async () => {
    try {
      return await fn();
    } finally {
      release();
    }
  });
}

async function readLocalDb(): Promise<LocalDbState> {
  const dbPath = getLocalDbPath();
  try {
    const raw = await fs.readFile(dbPath, 'utf8');
    if (!raw.trim()) {
      return { users: [], trips: [], expenses: [], activities: [] };
    }
    const parsed = JSON.parse(raw) as Partial<LocalDbState>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      trips: Array.isArray(parsed.trips) ? parsed.trips : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
    };
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') {
      return { users: [], trips: [], expenses: [], activities: [] };
    }
    throw err;
  }
}

async function writeLocalDb(state: LocalDbState): Promise<void> {
  const dbPath = getLocalDbPath();
  const dir = path.dirname(dbPath);
  await fs.mkdir(dir, { recursive: true });

  const tmpPath = `${dbPath}.${process.pid}.${shortId()}.tmp`;
  const payload = JSON.stringify(state, null, 2);
  await fs.writeFile(tmpPath, payload, 'utf8');
  try {
    await fs.rename(tmpPath, dbPath);
  } catch {
    // Fallback on Windows if target is temporarily locked
    await fs.writeFile(dbPath, payload, 'utf8');
    await fs.unlink(tmpPath).catch(() => undefined);
  }
}

function stripMongoInternal<T extends Record<string, unknown>>(doc: T): T {
  const clone = { ...doc };
  delete clone._id;
  return clone;
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function computeLegMetrics(
  prevStop: RouteStop,
  currStop: RouteStop,
  mode: TravelMode
): { distanceFromPrevKm: number | null; durationFromPrevMin: number | null } {
  if (
    prevStop.lat === null ||
    prevStop.lng === null ||
    currStop.lat === null ||
    currStop.lng === null
  ) {
    return { distanceFromPrevKm: null, durationFromPrevMin: null };
  }
  const straightKm = haversineKm(prevStop.lat, prevStop.lng, currStop.lat, currStop.lng);
  const speed = TRAVEL_MODE_META[mode]?.avgSpeedKmh ?? 50;
  const distanceFromPrevKm = Math.max(1, Math.round(straightKm));
  const durationFromPrevMin = Math.max(5, Math.round((straightKm / speed) * 60));
  return { distanceFromPrevKm, durationFromPrevMin };
}

/**
 * Normalizes stop ordering, StopType (`origin` / `intermediate` / `destination`),
 * leg travel modes (`index === 0` always `null`), offline coordinates, and leg estimates.
 */
function normalizeStops(rawStops: RouteStop[]): RouteStop[] {
  const total = rawStops.length;
  const normalized: RouteStop[] = rawStops.map((stop, index) => {
    let lat = stop.lat;
    let lng = stop.lng;
    if (lat === null || lat === undefined || lng === null || lng === undefined) {
      const coords = lookupOfflineCoords(stop.name);
      lat = coords ? coords.lat : null;
      lng = coords ? coords.lng : null;
    }

    const type: RouteStop['type'] =
      index === 0 ? 'origin' : index === total - 1 ? 'destination' : 'intermediate';

    const travelModeFromPrev: TravelMode | null =
      index === 0 ? null : stop.travelModeFromPrev ?? 'car';

    return {
      ...stop,
      order: index,
      type,
      travelModeFromPrev,
      notes: stop.notes ?? '',
      lat,
      lng,
      distanceFromPrevKm: index === 0 ? null : stop.distanceFromPrevKm ?? null,
      durationFromPrevMin: index === 0 ? null : stop.durationFromPrevMin ?? null,
    };
  });

  for (let i = 0; i < normalized.length; i++) {
    if (i === 0) {
      normalized[i].distanceFromPrevKm = null;
      normalized[i].durationFromPrevMin = null;
      continue;
    }
    const mode = normalized[i].travelModeFromPrev ?? 'car';
    const metrics = computeLegMetrics(normalized[i - 1], normalized[i], mode);
    normalized[i].distanceFromPrevKm = metrics.distanceFromPrevKm;
    normalized[i].durationFromPrevMin = metrics.durationFromPrevMin;
  }

  return normalized;
}

function buildActivity(
  tripId: string,
  actor: Pick<TripMember, 'memberId' | 'name'>,
  type: ActivityType,
  message: string,
  createdAt = nowIso()
): ActivityItem {
  return {
    activityId: makeId('act'),
    tripId,
    actorMemberId: actor.memberId,
    actorName: actor.name,
    type,
    message,
    createdAt,
  };
}

function requireMember(trip: TripRecord, memberId: string): TripMember {
  const member = trip.members.find((m) => m.memberId === memberId);
  if (!member) {
    throw new AppError('Actor is not a member of this trip', 403);
  }
  return member;
}

function requireActiveOrAdminMember(trip: TripRecord, memberId: string): TripMember {
  const member = requireMember(trip, memberId);
  if (!member.isActive && member.role !== 'admin') {
    throw new AppError('Inactive members cannot modify trip route or settings', 403);
  }
  return member;
}

function requireAdmin(trip: TripRecord, memberId: string): TripMember {
  const member = requireMember(trip, memberId);
  if (member.role !== 'admin') {
    throw new AppError('Only trip admins can perform this action', 403);
  }
  return member;
}

async function generateUniqueJoinCode(existingCodes: Set<string>): Promise<string> {
  for (let attempt = 0; attempt < 25; attempt++) {
    const candidate = generateRandomJoinCode(6);
    if (!existingCodes.has(candidate)) {
      return candidate;
    }
  }
  return `${generateRandomJoinCode(4)}${Date.now().toString(36).slice(-2).toUpperCase()}`;
}

async function getExistingJoinCodesMongo(): Promise<Set<string>> {
  const docs = await TripModel.find(
    { tripId: { $type: 'string' } },
    { joinCode: 1, _id: 0 }
  ).lean();
  return new Set(
    docs
      .map((d) => (typeof d.joinCode === 'string' ? d.joinCode.toUpperCase() : ''))
      .filter(Boolean)
  );
}

async function mongoMutateTripWithRetry(
  tripId: string,
  mutator: (trip: TripRecord) => {
    updatedTrip: TripRecord;
    activity?: ActivityItem;
  }
): Promise<TripRecord> {
  const maxRetries = 6;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const doc = await TripModel.findOne({ tripId }).lean();
    if (!doc) {
      throw new AppError('Trip not found', 404);
    }
    const current = stripMongoInternal(doc as unknown as Record<string, unknown>) as unknown as TripRecord;
    const { updatedTrip, activity } = mutator(structuredClone(current));

    const nextRevision = current.revision + 1;
    const saved = await TripModel.findOneAndUpdate(
      { tripId, revision: current.revision },
      {
        $set: {
          name: updatedTrip.name,
          origin: updatedTrip.origin,
          destination: updatedTrip.destination,
          startDate: updatedTrip.startDate,
          endDate: updatedTrip.endDate,
          status: updatedTrip.status,
          closedAt: updatedTrip.closedAt ?? null,
          members: updatedTrip.members,
          stops: updatedTrip.stops,
          settledTransferKeys: updatedTrip.settledTransferKeys,
          inReviewTransferKeys: updatedTrip.inReviewTransferKeys ?? [],
          updatedAt: updatedTrip.updatedAt,
          revision: nextRevision,
        },
      },
      { new: true }
    ).lean();

    if (saved) {
      if (activity) {
        await ActivityModel.create(activity);
      }
      return stripMongoInternal(saved as unknown as Record<string, unknown>) as unknown as TripRecord;
    }
  }
  throw new AppError('Concurrent trip modification conflict; please retry', 409);
}

export function stripUserPassword(user: StoredUserRecord): AuthUser {
  return {
    userId: user.userId,
    fullName: user.fullName,
    username: user.username,
    avatarColor: user.avatarColor,
    upiId: user.upiId ?? null,
    isDemoAccount: Boolean(user.isDemoAccount),
    createdAt: user.createdAt,
  };
}

/**
 * Ensures Rajasthan & Goa demo trips and demo user accounts exist in the
 * configured persistence store. Idempotent and race-safe on cold starts.
 */
export async function ensureSeeded(): Promise<void> {
  if (isMongoConfigured()) {
    if (!globalThis.__tripsplitMongoSeededPromise) {
      globalThis.__tripsplitMongoSeededPromise = (async () => {
        try {
          const seed = buildDemoTripsData();
          await connectToMongo();

          const ignoreDup = (err: unknown) => {
            const code = (err as { code?: number })?.code;
            if (code !== 11000) throw err;
          };

          const demoTripIds = seed.trips.map((t) => t.tripId);
          const [existingUsers, existing] = await Promise.all([
            UserModel.find(
              { userId: { $in: seed.users.map((u) => u.userId) } },
              { userId: 1, _id: 0 }
            ).lean(),
            TripModel.find(
              { tripId: { $in: demoTripIds } },
              { tripId: 1, members: 1, inReviewTransferKeys: 1, _id: 0 }
            ).lean(),
          ]);

          const existingUserIds = new Set(existingUsers.map((u) => u.userId));
          for (const demoUser of seed.users) {
            if (existingUserIds.has(demoUser.userId)) continue;
            await UserModel.updateOne(
              { userId: demoUser.userId },
              { $setOnInsert: demoUser },
              { upsert: true }
            ).catch(ignoreDup);
          }

          const existingIds = new Set(existing.map((t) => t.tripId));
          const missingIds = new Set(demoTripIds.filter((id) => !existingIds.has(id)));

          // Backfill userId / username / upiId onto pre-existing demo trips in Atlas
          for (const existingTrip of existing) {
            const seedTrip = seed.trips.find((t) => t.tripId === existingTrip.tripId);
            if (!seedTrip) continue;
            const seedByMemberId = new Map(seedTrip.members.map((m) => [m.memberId, m]));
            let changed = false;
            const patchedMembers = (existingTrip.members ?? []).map((m) => {
              const seedMember = seedByMemberId.get(m.memberId);
              if (!seedMember) return m;
              const nextUserId = m.userId ?? seedMember.userId ?? null;
              const nextUsername = m.username ?? seedMember.username ?? null;
              const nextUpi = m.upiId ?? seedMember.upiId ?? null;
              if (
                nextUserId !== (m.userId ?? null) ||
                nextUsername !== (m.username ?? null) ||
                nextUpi !== (m.upiId ?? null)
              ) {
                changed = true;
                return {
                  ...m,
                  userId: nextUserId,
                  username: nextUsername,
                  upiId: nextUpi,
                };
              }
              return m;
            });
            if (changed || existingTrip.inReviewTransferKeys === undefined) {
              await TripModel.updateOne(
                { tripId: existingTrip.tripId },
                {
                  $set: {
                    members: patchedMembers,
                    inReviewTransferKeys: existingTrip.inReviewTransferKeys ?? [],
                  },
                }
              );
            }
          }

          if (missingIds.size === 0) {
            return;
          }

          for (const trip of seed.trips) {
            if (!missingIds.has(trip.tripId)) continue;
            await TripModel.updateOne(
              { tripId: trip.tripId },
              { $setOnInsert: trip },
              { upsert: true }
            ).catch(ignoreDup);
          }
          for (const expense of seed.expenses) {
            if (!missingIds.has(expense.tripId)) continue;
            await ExpenseModel.updateOne(
              { expenseId: expense.expenseId },
              { $setOnInsert: expense },
              { upsert: true }
            ).catch(ignoreDup);
          }
          for (const activity of seed.activities) {
            if (!missingIds.has(activity.tripId)) continue;
            await ActivityModel.updateOne(
              { activityId: activity.activityId },
              { $setOnInsert: activity },
              { upsert: true }
            ).catch(ignoreDup);
          }
        } catch (err) {
          globalThis.__tripsplitMongoSeededPromise = null;
          throw err;
        }
      })();
    }

    await globalThis.__tripsplitMongoSeededPromise;
    return;
  }

  const seed = buildDemoTripsData();

  await withLocalMutex(async () => {
    const db = await readLocalDb();
    let dirty = false;

    const existingUserIds = new Set(db.users.map((u) => u.userId));
    const existingUsernames = new Set(db.users.map((u) => u.username.toLowerCase()));
    for (const demoUser of seed.users) {
      if (
        !existingUserIds.has(demoUser.userId) &&
        !existingUsernames.has(demoUser.username.toLowerCase())
      ) {
        db.users.push(structuredClone(demoUser));
        dirty = true;
      }
    }

    const existingTripIds = new Set(db.trips.map((t) => t.tripId));
    const missingTripIds = new Set(
      seed.trips.map((t) => t.tripId).filter((id) => !existingTripIds.has(id))
    );

    if (missingTripIds.size > 0) {
      const existingExpenseIds = new Set(db.expenses.map((e) => e.expenseId));
      const existingActivityIds = new Set(db.activities.map((a) => a.activityId));

      for (const trip of seed.trips) {
        if (missingTripIds.has(trip.tripId)) {
          db.trips.push(structuredClone(trip));
          dirty = true;
        }
      }
      for (const expense of seed.expenses) {
        if (missingTripIds.has(expense.tripId) && !existingExpenseIds.has(expense.expenseId)) {
          db.expenses.push(structuredClone(expense));
          dirty = true;
        }
      }
      for (const activity of seed.activities) {
        if (missingTripIds.has(activity.tripId) && !existingActivityIds.has(activity.activityId)) {
          db.activities.push(structuredClone(activity));
          dirty = true;
        }
      }
    }

    if (dirty) {
      await writeLocalDb(db);
    }
  });
}

export async function registerUser(
  input: z.input<typeof SignupSchema>
): Promise<AuthUser> {
  const parsed = parseSchema(SignupSchema, input);
  await ensureSeeded();

  const normalizedUsername = parsed.username.trim().toLowerCase();
  const now = nowIso();

  if (isMongoConfigured()) {
    await connectToMongo();
    const existing = await UserModel.findOne(
      { username: normalizedUsername, userId: { $type: 'string' } },
      { userId: 1, _id: 0 }
    ).lean();
    if (existing) {
      throw new AppError('Username is already taken', 409);
    }

    const count = await UserModel.countDocuments({ userId: { $type: 'string' } });
    const record: StoredUserRecord = {
      userId: makeId('usr'),
      fullName: parsed.fullName.trim(),
      username: normalizedUsername,
      passwordHash: hashPassword(parsed.password),
      avatarColor: pickAvatarColor(count),
      upiId: parsed.upiId ?? null,
      isDemoAccount: false,
      createdAt: now,
    };

    try {
      await UserModel.create(record);
    } catch (err) {
      const code = (err as { code?: number })?.code;
      if (code === 11000) {
        throw new AppError('Username is already taken', 409);
      }
      throw err;
    }

    return stripUserPassword(record);
  }

  return withLocalMutex(async () => {
    const db = await readLocalDb();
    const dup = db.users.find((u) => u.username.toLowerCase() === normalizedUsername);
    if (dup) {
      throw new AppError('Username is already taken', 409);
    }

    const record: StoredUserRecord = {
      userId: makeId('usr'),
      fullName: parsed.fullName.trim(),
      username: normalizedUsername,
      passwordHash: hashPassword(parsed.password),
      avatarColor: pickAvatarColor(db.users.length),
      upiId: parsed.upiId ?? null,
      isDemoAccount: false,
      createdAt: now,
    };

    db.users.push(record);
    await writeLocalDb(db);
    return stripUserPassword(record);
  });
}

export async function authenticateUser(
  input: z.input<typeof LoginSchema>
): Promise<AuthUser> {
  const parsed = parseSchema(LoginSchema, input);
  await ensureSeeded();

  const normalizedUsername = parsed.username.trim().toLowerCase();

  if (isMongoConfigured()) {
    await connectToMongo();
    const doc = await UserModel.findOne(
      { username: normalizedUsername, userId: { $type: 'string' } },
      { _id: 0 }
    ).lean();
    if (!doc || !verifyPassword(parsed.password, doc.passwordHash)) {
      throw new AppError('Invalid username or password', 401);
    }
    return stripUserPassword(doc as StoredUserRecord);
  }

  return withLocalMutex(async () => {
    const db = await readLocalDb();
    const found = db.users.find((u) => u.username.toLowerCase() === normalizedUsername);
    if (!found || !verifyPassword(parsed.password, found.passwordHash)) {
      throw new AppError('Invalid username or password', 401);
    }
    return stripUserPassword(found);
  });
}

export async function loginDemoUser(username?: string): Promise<AuthUser> {
  const parsed = parseSchema(DemoLoginSchema, { username: username ?? 'aman' });
  await ensureSeeded();

  if (isMongoConfigured()) {
    await connectToMongo();
    const doc = await UserModel.findOne(
      { username: parsed.username, isDemoAccount: true, userId: { $type: 'string' } },
      { _id: 0 }
    ).lean();
    if (!doc) {
      throw new AppError(`Demo account "@${parsed.username}" not found`, 404);
    }
    return stripUserPassword(doc as StoredUserRecord);
  }

  return withLocalMutex(async () => {
    const db = await readLocalDb();
    const found = db.users.find(
      (u) => u.username.toLowerCase() === parsed.username && u.isDemoAccount
    );
    if (!found) {
      throw new AppError(`Demo account "@${parsed.username}" not found`, 404);
    }
    return stripUserPassword(found);
  });
}

export async function getUserById(userId: string): Promise<AuthUser | null> {
  if (!userId) return null;
  await ensureSeeded();

  if (isMongoConfigured()) {
    await connectToMongo();
    const doc = await UserModel.findOne({ userId }, { _id: 0 }).lean();
    return doc ? stripUserPassword(doc as StoredUserRecord) : null;
  }

  return withLocalMutex(async () => {
    const db = await readLocalDb();
    const found = db.users.find((u) => u.userId === userId);
    return found ? stripUserPassword(found) : null;
  });
}

export async function updateUserProfile(
  userId: string,
  input: z.input<typeof UpdateProfileSchema>
): Promise<AuthUser> {
  const parsed = parseSchema(UpdateProfileSchema, input);
  await ensureSeeded();

  if (isMongoConfigured()) {
    await connectToMongo();
    const doc = await UserModel.findOne({ userId }, { _id: 0 }).lean();
    if (!doc) throw new AppError('User account not found', 404);

    const nextFullName = parsed.fullName ?? doc.fullName;
    const nextUpiId = parsed.upiId !== undefined ? parsed.upiId : (doc.upiId ?? null);

    await UserModel.updateOne(
      { userId },
      { $set: { fullName: nextFullName, upiId: nextUpiId } }
    );

    if (parsed.upiId !== undefined || parsed.fullName !== undefined) {
      const affectedTrips = await TripModel.find(
        { tripId: { $type: 'string' }, 'members.userId': userId },
        { _id: 0, tripId: 1 }
      ).lean();
      for (const t of affectedTrips) {
        await mongoMutateTripWithRetry(t.tripId, (trip) => {
          trip.members = trip.members.map((m) =>
            m.userId === userId
              ? {
                  ...m,
                  ...(parsed.upiId !== undefined ? { upiId: nextUpiId } : {}),
                  ...(parsed.fullName !== undefined ? { name: nextFullName } : {}),
                }
              : m
          );
          trip.updatedAt = nowIso();
          return { updatedTrip: trip };
        }).catch(() => undefined);
      }
    }

    return stripUserPassword({
      ...(doc as StoredUserRecord),
      fullName: nextFullName,
      upiId: nextUpiId,
    });
  }

  return withLocalMutex(async () => {
    const db = await readLocalDb();
    const idx = db.users.findIndex((u) => u.userId === userId);
    if (idx === -1) throw new AppError('User account not found', 404);

    const nextFullName = parsed.fullName ?? db.users[idx].fullName;
    const nextUpiId =
      parsed.upiId !== undefined ? parsed.upiId : (db.users[idx].upiId ?? null);

    db.users[idx] = {
      ...db.users[idx],
      fullName: nextFullName,
      upiId: nextUpiId,
    };

    if (parsed.upiId !== undefined || parsed.fullName !== undefined) {
      const now = nowIso();
      for (const trip of db.trips) {
        let touched = false;
        trip.members = trip.members.map((m) => {
          if (m.userId !== userId) return m;
          touched = true;
          return {
            ...m,
            ...(parsed.upiId !== undefined ? { upiId: nextUpiId } : {}),
            ...(parsed.fullName !== undefined ? { name: nextFullName } : {}),
          };
        });
        if (touched) {
          trip.revision += 1;
          trip.updatedAt = now;
        }
      }
    }

    await writeLocalDb(db);
    return stripUserPassword(db.users[idx]);
  });
}

export async function listTripSummaries(
  viewerUserId?: string | null
): Promise<TripSummaryCard[]> {
  await ensureSeeded();

  const shouldFilterVisibility = viewerUserId !== undefined;

  if (isMongoConfigured()) {
    await connectToMongo();
    const tripFilter: Record<string, unknown> = { tripId: { $type: 'string' } };
    if (shouldFilterVisibility) {
      if (viewerUserId) {
        tripFilter.$or = [{ isDemo: true }, { 'members.userId': viewerUserId }];
      } else {
        tripFilter.isDemo = true;
      }
    }

    const trips = await TripModel.find(tripFilter, {
      _id: 0,
      tripId: 1,
      name: 1,
      origin: 1,
      destination: 1,
      startDate: 1,
      endDate: 1,
      baseCurrency: 1,
      joinCode: 1,
      status: 1,
      isDemo: 1,
      demoSlug: 1,
      createdAt: 1,
      updatedAt: 1,
      'stops.stopId': 1,
      'members.memberId': 1,
      'members.userId': 1,
      'members.role': 1,
    })
      .sort({ updatedAt: -1 })
      .lean();

    const visibleTripIds = trips.map((t) => t.tripId);
    const expenseStats =
      visibleTripIds.length > 0
        ? await ExpenseModel.aggregate<{
            _id: string;
            count: number;
            totalMinor: number;
          }>([
            { $match: { tripId: { $in: visibleTripIds } } },
            {
              $group: {
                _id: '$tripId',
                count: { $sum: 1 },
                totalMinor: { $sum: '$amountMinor' },
              },
            },
          ])
        : [];

    const statsMap = new Map(
      expenseStats.map((item) => [
        item._id,
        { count: item.count, totalMinor: item.totalMinor },
      ])
    );

    return trips.map((trip) => {
      const stats = statsMap.get(trip.tripId) ?? { count: 0, totalMinor: 0 };
      const viewerMember = viewerUserId
        ? (trip.members ?? []).find((m) => m.userId === viewerUserId)
        : undefined;
      return {
        tripId: trip.tripId,
        name: trip.name,
        origin: trip.origin,
        destination: trip.destination,
        startDate: trip.startDate,
        endDate: trip.endDate,
        baseCurrency: trip.baseCurrency,
        joinCode: trip.joinCode,
        status: trip.status,
        isDemo: trip.isDemo,
        demoSlug: trip.demoSlug,
        isMember: Boolean(viewerMember),
        myRole: viewerMember?.role ?? null,
        memberCount: (trip.members ?? []).length,
        stopCount: (trip.stops ?? []).length,
        expenseCount: stats.count,
        totalTripCostMinor: stats.totalMinor,
        updatedAt: trip.updatedAt ?? trip.createdAt,
      };
    });
  }

  return withLocalMutex(async () => {
    const db = await readLocalDb();
    const statsMap = new Map<string, { count: number; totalMinor: number }>();
    for (const exp of db.expenses) {
      const curr = statsMap.get(exp.tripId) ?? { count: 0, totalMinor: 0 };
      curr.count += 1;
      curr.totalMinor += exp.amountMinor;
      statsMap.set(exp.tripId, curr);
    }

    const sortedTrips = [...db.trips]
      .filter((trip) => {
        if (!shouldFilterVisibility) return true;
        if (trip.isDemo) return true;
        return Boolean(
          viewerUserId && trip.members.some((m) => m.userId === viewerUserId)
        );
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    return sortedTrips.map((trip) => {
      const stats = statsMap.get(trip.tripId) ?? { count: 0, totalMinor: 0 };
      const viewerMember = viewerUserId
        ? trip.members.find((m) => m.userId === viewerUserId)
        : undefined;
      return {
        tripId: trip.tripId,
        name: trip.name,
        origin: trip.origin,
        destination: trip.destination,
        startDate: trip.startDate,
        endDate: trip.endDate,
        baseCurrency: trip.baseCurrency,
        joinCode: trip.joinCode,
        status: trip.status,
        isDemo: trip.isDemo,
        demoSlug: trip.demoSlug,
        isMember: Boolean(viewerMember),
        myRole: viewerMember?.role ?? null,
        memberCount: trip.members.length,
        stopCount: trip.stops.length,
        expenseCount: stats.count,
        totalTripCostMinor: stats.totalMinor,
        updatedAt: trip.updatedAt,
      };
    });
  });
}

export async function getTripHydrated(
  tripIdOrCode: string
): Promise<TripHydratedPayload | null> {
  await ensureSeeded();
  const key = tripIdOrCode.trim();
  const upperKey = key.toUpperCase();

  if (isMongoConfigured()) {
    await connectToMongo();
    const tripDoc = await TripModel.findOne(
      { tripId: { $type: 'string' }, $or: [{ tripId: key }, { joinCode: upperKey }] },
      { _id: 0 }
    ).lean();
    if (!tripDoc) return null;

    const trip = tripDoc as TripRecord;
    const [expenseDocs, activityDocs] = await Promise.all([
      ExpenseModel.find({ tripId: trip.tripId }, { _id: 0 })
        .sort({ expenseDate: -1, createdAt: -1 })
        .lean(),
      ActivityModel.find({ tripId: trip.tripId }, { _id: 0 })
        .sort({ createdAt: -1 })
        .limit(200)
        .lean(),
    ]);

    const expenses = expenseDocs as ExpenseItem[];
    const activities = activityDocs as ActivityItem[];
    const analytics = computeTripAnalytics(trip, expenses);
    return { trip, expenses, activities, analytics };
  }

  return withLocalMutex(async () => {
    const db = await readLocalDb();
    const trip = db.trips.find(
      (t) => t.tripId === key || t.joinCode.toUpperCase() === upperKey
    );
    if (!trip) return null;

    const expenses = db.expenses
      .filter((e) => e.tripId === trip.tripId)
      .sort((a, b) => {
        const dateCmp = b.expenseDate.localeCompare(a.expenseDate);
        return dateCmp !== 0 ? dateCmp : b.createdAt.localeCompare(a.createdAt);
      });

    const activities = db.activities
      .filter((a) => a.tripId === trip.tripId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 200);

    const clonedTrip = structuredClone(trip);
    const clonedExpenses = structuredClone(expenses);
    const clonedActivities = structuredClone(activities);
    const analytics = computeTripAnalytics(clonedTrip, clonedExpenses);

    return {
      trip: clonedTrip,
      expenses: clonedExpenses,
      activities: clonedActivities,
      analytics,
    };
  });
}

export async function getTripSyncState(tripId: string): Promise<{
  tripId: string;
  revision: number;
  status: TripStatus;
  updatedAt: string;
} | null> {
  await ensureSeeded();

  if (isMongoConfigured()) {
    await connectToMongo();
    const doc = await TripModel.findOne(
      { tripId },
      { _id: 0, tripId: 1, revision: 1, status: 1, updatedAt: 1 }
    ).lean();
    if (!doc) return null;
    return {
      tripId: doc.tripId,
      revision: doc.revision,
      status: doc.status,
      updatedAt: doc.updatedAt,
    };
  }

  return withLocalMutex(async () => {
    const db = await readLocalDb();
    const trip = db.trips.find((t) => t.tripId === tripId);
    if (!trip) return null;
    return {
      tripId: trip.tripId,
      revision: trip.revision,
      status: trip.status,
      updatedAt: trip.updatedAt,
    };
  });
}

function buildClonedDemoRecords(
  demoSlug: string,
  newJoinCode: string,
  requestedName?: string,
  creatorUser?: AuthUser | null
): {
  trip: TripRecord;
  expenses: ExpenseItem[];
  activities: ActivityItem[];
} {
  const seed = buildDemoTripsData();
  const sourceTrip = seed.trips.find((t) => t.demoSlug === demoSlug);
  if (!sourceTrip) {
    throw new AppError(`Unknown demo slug: ${demoSlug}`, 404);
  }

  const now = nowIso();
  const newTripId = makeId('trip');

  const memberIdMap = new Map<string, string>();
  const clonedMembers: TripMember[] = sourceTrip.members.map((m) => {
    const freshMemberId = makeId('mem');
    memberIdMap.set(m.memberId, freshMemberId);
    if (creatorUser && m.role === 'admin') {
      return {
        ...structuredClone(m),
        memberId: freshMemberId,
        name: creatorUser.fullName,
        userId: creatorUser.userId,
        username: creatorUser.username,
        upiId: creatorUser.upiId ?? m.upiId ?? null,
        avatarColor: creatorUser.avatarColor,
      };
    }
    return {
      ...structuredClone(m),
      memberId: freshMemberId,
      userId: creatorUser ? null : (m.userId ?? null),
      username: creatorUser ? null : (m.username ?? null),
    };
  });

  const clonedStops: RouteStop[] = sourceTrip.stops.map((s) => ({
    ...structuredClone(s),
    stopId: makeId('stop'),
  }));

  const clonedTrip: TripRecord = {
    ...structuredClone(sourceTrip),
    tripId: newTripId,
    name: requestedName && requestedName.trim().length >= 2 ? requestedName.trim() : `${sourceTrip.name} (Copy)`,
    joinCode: newJoinCode,
    status: 'active',
    revision: 1,
    isDemo: !creatorUser,
    demoSlug: undefined,
    members: clonedMembers,
    stops: clonedStops,
    settledTransferKeys: [],
    inReviewTransferKeys: [],
    createdAt: now,
    updatedAt: now,
    closedAt: null,
  };

  const clonedExpenses: ExpenseItem[] = seed.expenses
    .filter((e) => e.tripId === sourceTrip.tripId)
    .map((e) => ({
      ...structuredClone(e),
      expenseId: makeId('exp'),
      tripId: newTripId,
      paidByMemberId: memberIdMap.get(e.paidByMemberId) ?? e.paidByMemberId,
      createdByMemberId: memberIdMap.get(e.createdByMemberId) ?? e.createdByMemberId,
      splits: e.splits.map((sp) => ({
        ...sp,
        memberId: memberIdMap.get(sp.memberId) ?? sp.memberId,
      })),
    }));

  const adminMember = clonedMembers.find((m) => m.role === 'admin') ?? clonedMembers[0];
  const clonedActivities: ActivityItem[] = [
    ...seed.activities
      .filter((a) => a.tripId === sourceTrip.tripId)
      .map((a) => ({
        ...structuredClone(a),
        activityId: makeId('act'),
        tripId: newTripId,
        actorMemberId: memberIdMap.get(a.actorMemberId) ?? a.actorMemberId,
      })),
    buildActivity(
      newTripId,
      adminMember,
      'trip_created',
      `Cloned fresh editable copy from "${sourceTrip.name}"`,
      now
    ),
  ];

  return {
    trip: clonedTrip,
    expenses: clonedExpenses,
    activities: clonedActivities,
  };
}

export async function createTrip(
  input: z.input<typeof CreateTripSchema>,
  creatorUser?: AuthUser | null
): Promise<TripHydratedPayload> {
  const parsed = parseSchema(CreateTripSchema, input);
  await ensureSeeded();

  if (parsed.startDate > parsed.endDate) {
    throw new AppError('End date must be on or after start date', 400);
  }

  if (parsed.cloneDemoSlug) {
    if (isMongoConfigured()) {
      await connectToMongo();
      const existingCodes = await getExistingJoinCodesMongo();
      const joinCode = await generateUniqueJoinCode(existingCodes);
      const cloned = buildClonedDemoRecords(
        parsed.cloneDemoSlug,
        joinCode,
        parsed.name,
        creatorUser
      );

      await TripModel.create(cloned.trip);
      if (cloned.expenses.length > 0) {
        await ExpenseModel.insertMany(cloned.expenses);
      }
      if (cloned.activities.length > 0) {
        await ActivityModel.insertMany(cloned.activities);
      }
      const hydrated = await getTripHydrated(cloned.trip.tripId);
      if (!hydrated) {
        throw new AppError('Failed to hydrate cloned trip', 500);
      }
      return hydrated;
    }

    const clonedTripId = await withLocalMutex(async () => {
      const db = await readLocalDb();
      const existingCodes = new Set(db.trips.map((t) => t.joinCode.toUpperCase()));
      const joinCode = await generateUniqueJoinCode(existingCodes);
      const cloned = buildClonedDemoRecords(
        parsed.cloneDemoSlug!,
        joinCode,
        parsed.name,
        creatorUser
      );
      db.trips.push(cloned.trip);
      db.expenses.push(...cloned.expenses);
      db.activities.push(...cloned.activities);
      await writeLocalDb(db);
      return cloned.trip.tripId;
    });

    const hydrated = await getTripHydrated(clonedTripId);
    if (!hydrated) {
      throw new AppError('Failed to hydrate cloned trip', 500);
    }
    return hydrated;
  }

  const creatorDisplayName = creatorUser?.fullName ?? parsed.creatorName?.trim();
  if (!creatorDisplayName) {
    throw new AppError('Creator name or authenticated user is required', 400);
  }

  const now = nowIso();
  const tripId = makeId('trip');
  const creatorMember: TripMember = {
    memberId: makeId('mem'),
    name: creatorDisplayName,
    userId: creatorUser?.userId ?? null,
    username: creatorUser?.username ?? null,
    upiId: creatorUser?.upiId ?? null,
    avatarColor: creatorUser?.avatarColor ?? pickAvatarColor(0),
    role: 'admin',
    systemJoinedAt: now,
    joinedAt: parsed.startDate,
    leftAt: null,
    isActive: true,
  };

  const originCoords = lookupOfflineCoords(parsed.origin);
  const destCoords = lookupOfflineCoords(parsed.destination);

  const initialStops = normalizeStops([
    {
      stopId: makeId('stop'),
      name: parsed.origin,
      order: 0,
      type: 'origin',
      travelModeFromPrev: null,
      plannedArrival: null,
      plannedDeparture: null,
      stayDurationHours: null,
      notes: '',
      lat: originCoords?.lat ?? null,
      lng: originCoords?.lng ?? null,
      distanceFromPrevKm: null,
      durationFromPrevMin: null,
    },
    {
      stopId: makeId('stop'),
      name: parsed.destination,
      order: 1,
      type: 'destination',
      travelModeFromPrev: parsed.initialTravelMode,
      plannedArrival: null,
      plannedDeparture: null,
      stayDurationHours: null,
      notes: '',
      lat: destCoords?.lat ?? null,
      lng: destCoords?.lng ?? null,
      distanceFromPrevKm: null,
      durationFromPrevMin: null,
    },
  ]);

  const initialActivity = buildActivity(
    tripId,
    creatorMember,
    'trip_created',
    `Created "${parsed.name}" (${parsed.origin} → ${parsed.destination})`,
    now
  );

  if (isMongoConfigured()) {
    await connectToMongo();
    const existingCodes = await getExistingJoinCodesMongo();
    const joinCode = await generateUniqueJoinCode(existingCodes);

    const newTrip: TripRecord = {
      tripId,
      name: parsed.name,
      origin: parsed.origin,
      destination: parsed.destination,
      startDate: parsed.startDate,
      endDate: parsed.endDate,
      baseCurrency: parsed.baseCurrency,
      joinCode,
      status: 'active',
      revision: 1,
      isDemo: false,
      members: [creatorMember],
      stops: initialStops,
      settledTransferKeys: [],
      inReviewTransferKeys: [],
      createdAt: now,
      updatedAt: now,
      closedAt: null,
    };

    await Promise.all([
      TripModel.create(newTrip),
      ActivityModel.create(initialActivity),
    ]);
    const hydrated = await getTripHydrated(tripId);
    if (!hydrated) {
      throw new AppError('Failed to load newly created trip', 500);
    }
    return hydrated;
  }

  await withLocalMutex(async () => {
    const db = await readLocalDb();
    const existingCodes = new Set(db.trips.map((t) => t.joinCode.toUpperCase()));
    const joinCode = await generateUniqueJoinCode(existingCodes);

    const newTrip: TripRecord = {
      tripId,
      name: parsed.name,
      origin: parsed.origin,
      destination: parsed.destination,
      startDate: parsed.startDate,
      endDate: parsed.endDate,
      baseCurrency: parsed.baseCurrency,
      joinCode,
      status: 'active',
      revision: 1,
      isDemo: false,
      members: [creatorMember],
      stops: initialStops,
      settledTransferKeys: [],
      inReviewTransferKeys: [],
      createdAt: now,
      updatedAt: now,
      closedAt: null,
    };

    db.trips.push(newTrip);
    db.activities.push(initialActivity);
    await writeLocalDb(db);
  });

  const hydrated = await getTripHydrated(tripId);
  if (!hydrated) {
    throw new AppError('Failed to load newly created trip', 500);
  }
  return hydrated;
}

export async function joinTrip(
  input: z.input<typeof JoinTripSchema>,
  joiningUser?: AuthUser | null
): Promise<{ trip: TripHydratedPayload; member: TripMember; alreadyMember: boolean }> {
  const parsed = parseSchema(JoinTripSchema, input);
  await ensureSeeded();

  const normalizedCode = parsed.joinCode.trim().toUpperCase();
  const effectiveName = (joiningUser?.fullName ?? parsed.name ?? '').trim();
  const normalizedName = effectiveName.toLowerCase();

  if (isMongoConfigured()) {
    await connectToMongo();
    const tripDoc = await TripModel.findOne({
      tripId: { $type: 'string' },
      joinCode: normalizedCode,
    }).lean();
    if (!tripDoc) {
      throw new AppError(`No trip found with join code "${normalizedCode}"`, 404);
    }

    if (joiningUser) {
      const existingByUser = tripDoc.members.find((m) => m.userId === joiningUser.userId);
      if (existingByUser) {
        const hydrated = await getTripHydrated(tripDoc.tripId);
        if (!hydrated) throw new AppError('Trip not found', 404);
        return { trip: hydrated, member: existingByUser, alreadyMember: true };
      }
    }

    if (parsed.reclaimMemberId) {
      const reclaimed = tripDoc.members.find(
        (m) => m.memberId === parsed.reclaimMemberId
      );
      if (!reclaimed) {
        throw new AppError('Requested member profile not found in this trip', 404);
      }
      if (
        !tripDoc.isDemo &&
        reclaimed.userId &&
        (!joiningUser || reclaimed.userId !== joiningUser.userId)
      ) {
        throw new AppError('Cannot reclaim another user account profile', 403);
      }
      const hydrated = await getTripHydrated(tripDoc.tripId);
      if (!hydrated) throw new AppError('Trip not found', 404);
      return { trip: hydrated, member: reclaimed, alreadyMember: true };
    }

    if (!effectiveName) {
      throw new AppError('Name is required to join this trip', 400);
    }

    if (!joiningUser) {
      const existingByName = tripDoc.members.find(
        (m) => m.name.trim().toLowerCase() === normalizedName
      );
      if (existingByName) {
        const hydrated = await getTripHydrated(tripDoc.tripId);
        if (!hydrated) throw new AppError('Trip not found', 404);
        return { trip: hydrated, member: existingByName, alreadyMember: true };
      }
    }

    let createdMember!: TripMember;
    let alreadyExistingMember: TripMember | null = null;

    await mongoMutateTripWithRetry(tripDoc.tripId, (trip) => {
      const dup = joiningUser
        ? trip.members.find((m) => m.userId === joiningUser.userId)
        : trip.members.find((m) => m.name.trim().toLowerCase() === normalizedName);
      if (dup) {
        alreadyExistingMember = dup;
        return { updatedTrip: trip };
      }

      const now = nowIso();
      const effectiveJoin = parsed.joinedAt || todayYmd();
      createdMember = {
        memberId: makeId('mem'),
        name: effectiveName,
        userId: joiningUser?.userId ?? null,
        username: joiningUser?.username ?? null,
        upiId: joiningUser?.upiId ?? null,
        avatarColor: joiningUser?.avatarColor ?? pickAvatarColor(trip.members.length),
        role: 'member',
        systemJoinedAt: now,
        joinedAt: effectiveJoin,
        leftAt: null,
        isActive: true,
      };
      trip.members.push(createdMember);
      trip.updatedAt = now;

      return {
        updatedTrip: trip,
        activity: buildActivity(
          trip.tripId,
          createdMember,
          'member_joined',
          `${createdMember.name} joined the trip (effective ${createdMember.joinedAt})`,
          now
        ),
      };
    });

    const hydrated = await getTripHydrated(tripDoc.tripId);
    if (!hydrated) throw new AppError('Trip not found', 404);
    if (alreadyExistingMember) {
      return { trip: hydrated, member: alreadyExistingMember, alreadyMember: true };
    }
    return { trip: hydrated, member: createdMember, alreadyMember: false };
  }

  const outcome = await withLocalMutex(async () => {
    const db = await readLocalDb();
    const trip = db.trips.find((t) => t.joinCode.toUpperCase() === normalizedCode);
    if (!trip) {
      throw new AppError(`No trip found with join code "${normalizedCode}"`, 404);
    }

    if (joiningUser) {
      const existingByUser = trip.members.find((m) => m.userId === joiningUser.userId);
      if (existingByUser) {
        return {
          tripId: trip.tripId,
          member: structuredClone(existingByUser),
          alreadyMember: true,
        };
      }
    }

    if (parsed.reclaimMemberId) {
      const reclaimed = trip.members.find(
        (m) => m.memberId === parsed.reclaimMemberId
      );
      if (!reclaimed) {
        throw new AppError('Requested member profile not found in this trip', 404);
      }
      if (
        !trip.isDemo &&
        reclaimed.userId &&
        (!joiningUser || reclaimed.userId !== joiningUser.userId)
      ) {
        throw new AppError('Cannot reclaim another user account profile', 403);
      }
      return {
        tripId: trip.tripId,
        member: structuredClone(reclaimed),
        alreadyMember: true,
      };
    }

    if (!effectiveName) {
      throw new AppError('Name is required to join this trip', 400);
    }

    if (!joiningUser) {
      const existingByName = trip.members.find(
        (m) => m.name.trim().toLowerCase() === normalizedName
      );
      if (existingByName) {
        return {
          tripId: trip.tripId,
          member: structuredClone(existingByName),
          alreadyMember: true,
        };
      }
    }

    const now = nowIso();
    const effectiveJoin = parsed.joinedAt || todayYmd();
    const newMember: TripMember = {
      memberId: makeId('mem'),
      name: effectiveName,
      userId: joiningUser?.userId ?? null,
      username: joiningUser?.username ?? null,
      upiId: joiningUser?.upiId ?? null,
      avatarColor: joiningUser?.avatarColor ?? pickAvatarColor(trip.members.length),
      role: 'member',
      systemJoinedAt: now,
      joinedAt: effectiveJoin,
      leftAt: null,
      isActive: true,
    };

    trip.members.push(newMember);
    trip.revision += 1;
    trip.updatedAt = now;

    db.activities.push(
      buildActivity(
        trip.tripId,
        newMember,
        'member_joined',
        `${newMember.name} joined the trip (effective ${newMember.joinedAt})`,
        now
      )
    );
    await writeLocalDb(db);

    return {
      tripId: trip.tripId,
      member: structuredClone(newMember),
      alreadyMember: false,
    };
  });

  const hydrated = await getTripHydrated(outcome.tripId);
  if (!hydrated) throw new AppError('Trip not found', 404);
  return {
    trip: hydrated,
    member: outcome.member,
    alreadyMember: outcome.alreadyMember,
  };
}

function applyTripSettingsMutation(
  trip: TripRecord,
  parsed: z.infer<typeof UpdateTripSchema>
): { updatedTrip: TripRecord; activity: ActivityItem } {
  const actor = requireAdmin(trip, parsed.actorMemberId);
  const nextStart = parsed.startDate ?? trip.startDate;
  const nextEnd = parsed.endDate ?? trip.endDate;
  if (nextStart > nextEnd) {
    throw new AppError('End date must be on or after start date', 400);
  }

  const now = nowIso();
  const prevStatus = trip.status;
  trip.name = parsed.name ?? trip.name;
  trip.startDate = nextStart;
  trip.endDate = nextEnd;

  let actType: ActivityType = 'trip_updated';
  let message = `Updated trip details for "${trip.name}"`;

  if (parsed.status && parsed.status !== prevStatus) {
    trip.status = parsed.status;
    if (parsed.status === 'closed') {
      trip.closedAt = now;
      actType = 'trip_closed';
      message = `${actor.name} closed the trip and finalized settlements`;
    } else {
      trip.closedAt = null;
      actType = 'trip_reopened';
      message = `${actor.name} reopened the trip for editing`;
    }
  }

  trip.updatedAt = now;
  return {
    updatedTrip: trip,
    activity: buildActivity(trip.tripId, actor, actType, message, now),
  };
}

export async function updateTripSettings(
  tripId: string,
  input: z.input<typeof UpdateTripSchema>
): Promise<TripHydratedPayload> {
  const parsed = parseSchema(UpdateTripSchema, input);
  await ensureSeeded();

  if (isMongoConfigured()) {
    await connectToMongo();
    await mongoMutateTripWithRetry(tripId, (trip) =>
      applyTripSettingsMutation(trip, parsed)
    );
  } else {
    await withLocalMutex(async () => {
      const db = await readLocalDb();
      const idx = db.trips.findIndex((t) => t.tripId === tripId);
      if (idx === -1) throw new AppError('Trip not found', 404);
      const { updatedTrip, activity } = applyTripSettingsMutation(
        db.trips[idx],
        parsed
      );
      updatedTrip.revision += 1;
      db.trips[idx] = updatedTrip;
      db.activities.push(activity);
      await writeLocalDb(db);
    });
  }

  const hydrated = await getTripHydrated(tripId);
  if (!hydrated) throw new AppError('Trip not found', 404);
  return hydrated;
}

function applyMemberMutation(
  trip: TripRecord,
  tripExpenses: ExpenseItem[],
  targetMemberId: string,
  parsed: z.infer<typeof UpdateMemberSchema>
): {
  updatedTrip: TripRecord;
  activity: ActivityItem;
  syncedUserId: string | null;
  syncedUpiId: string | null | undefined;
} {
  const actor = requireMember(trip, parsed.actorMemberId);
  const member = trip.members.find((m) => m.memberId === targetMemberId);
  if (!member) {
    throw new AppError('Target member not found in trip', 404);
  }

  const isSelf = actor.memberId === targetMemberId;
  const isUpiOnly =
    parsed.upiId !== undefined &&
    parsed.role === undefined &&
    parsed.joinedAt === undefined &&
    parsed.leftAt === undefined &&
    parsed.isActive === undefined;
  const isLeaveOnly =
    (parsed.isActive === false ||
      (parsed.leftAt !== undefined && parsed.leftAt !== null)) &&
    parsed.role === undefined &&
    parsed.joinedAt === undefined;

  if (isUpiOnly || isLeaveOnly) {
    if (!isSelf && actor.role !== 'admin') {
      throw new AppError(
        'Only this member or a trip admin can perform this action',
        403
      );
    }
  } else if (actor.role !== 'admin') {
    throw new AppError('Only trip admins can perform this action', 403);
  }

  if (parsed.role === 'member' && member.role === 'admin') {
    const adminCount = trip.members.filter((m) => m.role === 'admin').length;
    if (adminCount <= 1) {
      throw new AppError('Cannot demote the last remaining trip admin', 400);
    }
  }

  const wasActive = member.isActive;
  const prevLeftAt = member.leftAt;

  if (parsed.role !== undefined) {
    member.role = parsed.role;
  }
  if (parsed.joinedAt !== undefined) {
    member.joinedAt = parsed.joinedAt;
  }
  if (parsed.upiId !== undefined) {
    member.upiId = parsed.upiId;
  }

  if (parsed.leftAt !== undefined && parsed.isActive !== undefined) {
    member.leftAt = parsed.leftAt;
    member.isActive = parsed.isActive;
  } else if (parsed.leftAt !== undefined) {
    member.leftAt = parsed.leftAt;
    member.isActive = parsed.leftAt === null;
  } else if (parsed.isActive !== undefined) {
    member.isActive = parsed.isActive;
    if (!parsed.isActive && member.leftAt === null) {
      member.leftAt = todayYmd();
    } else if (parsed.isActive) {
      member.leftAt = null;
    }
  }

  if (member.leftAt !== null && member.leftAt < member.joinedAt) {
    throw new AppError('Member leftAt date cannot be earlier than joinedAt date', 400);
  }

  const markedLeft =
    (wasActive && !member.isActive) ||
    (prevLeftAt === null && member.leftAt !== null);

  if (markedLeft) {
    const otherActiveAdmins = trip.members.filter(
      (m) => m.memberId !== targetMemberId && m.role === 'admin' && m.isActive
    );
    if (member.role === 'admin' && otherActiveAdmins.length === 0) {
      throw new AppError(
        'Assign another active Trip Admin before leaving this trip',
        400
      );
    }

    const analytics = computeTripAnalytics(trip, tripExpenses);
    const unpaidDebts = analytics.settlements.filter(
      (s) => s.fromMemberId === targetMemberId && s.status !== 'settled'
    );
    if (unpaidDebts.length > 0) {
      const detail = unpaidDebts
        .map(
          (d) =>
            `${d.toName} (${
              d.status === 'in_review' ? 'awaiting recipient confirmation' : 'unpaid'
            })`
        )
        .join(', ');
      throw new AppError(
        `${member.name} cannot leave the trip until all outstanding debts are paid and confirmed by recipients: ${detail}.`,
        400
      );
    }
  }

  const now = nowIso();
  trip.updatedAt = now;

  const actType: ActivityType = markedLeft ? 'member_left' : 'member_updated';
  const message = markedLeft
    ? isSelf
      ? `${member.name} left the trip effective ${member.leftAt}`
      : `Marked ${member.name} as left effective ${member.leftAt}`
    : parsed.upiId !== undefined && isUpiOnly
      ? `Updated receiving UPI ID for ${member.name}`
      : `Updated member profile for ${member.name}`;

  return {
    updatedTrip: trip,
    activity: buildActivity(trip.tripId, actor, actType, message, now),
    syncedUserId: member.userId ?? null,
    syncedUpiId: parsed.upiId,
  };
}

export async function updateMember(
  tripId: string,
  targetMemberId: string,
  input: z.input<typeof UpdateMemberSchema>
): Promise<TripHydratedPayload> {
  const parsed = parseSchema(UpdateMemberSchema, input);
  await ensureSeeded();

  if (isMongoConfigured()) {
    await connectToMongo();
    const tripExpenses = (await ExpenseModel.find(
      { tripId },
      { _id: 0 }
    ).lean()) as ExpenseItem[];
    let userSync: { userId: string; upiId: string | null } | null = null;
    await mongoMutateTripWithRetry(tripId, (trip) => {
      const res = applyMemberMutation(trip, tripExpenses, targetMemberId, parsed);
      if (res.syncedUserId && res.syncedUpiId !== undefined) {
        userSync = { userId: res.syncedUserId, upiId: res.syncedUpiId };
      }
      return { updatedTrip: res.updatedTrip, activity: res.activity };
    });
    if (userSync !== null) {
      const syncTarget = userSync as { userId: string; upiId: string | null };
      await UserModel.updateOne(
        { userId: syncTarget.userId },
        { $set: { upiId: syncTarget.upiId } }
      ).catch(() => undefined);
    }
  } else {
    await withLocalMutex(async () => {
      const db = await readLocalDb();
      const idx = db.trips.findIndex((t) => t.tripId === tripId);
      if (idx === -1) throw new AppError('Trip not found', 404);
      const tripExpenses = db.expenses.filter((e) => e.tripId === tripId);
      const { updatedTrip, activity, syncedUserId, syncedUpiId } = applyMemberMutation(
        db.trips[idx],
        tripExpenses,
        targetMemberId,
        parsed
      );
      updatedTrip.revision += 1;
      db.trips[idx] = updatedTrip;
      db.activities.push(activity);
      if (syncedUserId && syncedUpiId !== undefined) {
        const uIdx = db.users.findIndex((u) => u.userId === syncedUserId);
        if (uIdx !== -1) {
          db.users[uIdx] = { ...db.users[uIdx], upiId: syncedUpiId };
        }
      }
      await writeLocalDb(db);
    });
  }

  const hydrated = await getTripHydrated(tripId);
  if (!hydrated) throw new AppError('Trip not found', 404);
  return hydrated;
}

function applyAddStopMutation(
  trip: TripRecord,
  parsed: z.infer<typeof CreateStopSchema>
): { updatedTrip: TripRecord; activity: ActivityItem } {
  const actor = requireActiveOrAdminMember(trip, parsed.actorMemberId);
  const coords = lookupOfflineCoords(parsed.name);

  const newStop: RouteStop = {
    stopId: makeId('stop'),
    name: parsed.name,
    order: 0,
    type: 'intermediate',
    travelModeFromPrev: parsed.travelModeFromPrev,
    plannedArrival: parsed.plannedArrival ?? null,
    plannedDeparture: parsed.plannedDeparture ?? null,
    stayDurationHours: parsed.stayDurationHours ?? null,
    notes: parsed.notes ?? '',
    lat: coords?.lat ?? null,
    lng: coords?.lng ?? null,
    distanceFromPrevKm: null,
    durationFromPrevMin: null,
  };

  const nextStops = [...trip.stops];
  let insertionLabel = 'at end of route';

  if (parsed.afterStopId) {
    const afterIdx = nextStops.findIndex((s) => s.stopId === parsed.afterStopId);
    if (afterIdx === -1) {
      throw new AppError(`Reference stop "${parsed.afterStopId}" not found`, 404);
    }
    insertionLabel = `after ${nextStops[afterIdx].name}`;
    nextStops.splice(afterIdx + 1, 0, newStop);
  } else {
    nextStops.push(newStop);
  }

  trip.stops = normalizeStops(nextStops);
  if (trip.stops.length >= 2) {
    trip.origin = trip.stops[0].name;
    trip.destination = trip.stops[trip.stops.length - 1].name;
  }

  const now = nowIso();
  trip.updatedAt = now;

  return {
    updatedTrip: trip,
    activity: buildActivity(
      trip.tripId,
      actor,
      'stop_added',
      `Added stop "${parsed.name}" ${insertionLabel} (mode: ${parsed.travelModeFromPrev})`,
      now
    ),
  };
}

export async function addStop(
  tripId: string,
  input: z.input<typeof CreateStopSchema>
): Promise<TripHydratedPayload> {
  const parsed = parseSchema(CreateStopSchema, input);
  await ensureSeeded();

  if (isMongoConfigured()) {
    await connectToMongo();
    await mongoMutateTripWithRetry(tripId, (trip) =>
      applyAddStopMutation(trip, parsed)
    );
  } else {
    await withLocalMutex(async () => {
      const db = await readLocalDb();
      const idx = db.trips.findIndex((t) => t.tripId === tripId);
      if (idx === -1) throw new AppError('Trip not found', 404);
      const { updatedTrip, activity } = applyAddStopMutation(db.trips[idx], parsed);
      updatedTrip.revision += 1;
      db.trips[idx] = updatedTrip;
      db.activities.push(activity);
      await writeLocalDb(db);
    });
  }

  const hydrated = await getTripHydrated(tripId);
  if (!hydrated) throw new AppError('Trip not found', 404);
  return hydrated;
}

function applyUpdateStopMutation(
  trip: TripRecord,
  parsed: z.infer<typeof UpdateStopSchema>
): { updatedTrip: TripRecord; activity: ActivityItem } {
  const actor = requireActiveOrAdminMember(trip, parsed.actorMemberId);
  const stopIdx = trip.stops.findIndex((s) => s.stopId === parsed.stopId);
  if (stopIdx === -1) {
    throw new AppError('Stop not found', 404);
  }

  const target = { ...trip.stops[stopIdx] };
  if (parsed.name !== undefined && parsed.name !== target.name) {
    target.name = parsed.name;
    const coords = lookupOfflineCoords(parsed.name);
    target.lat = coords?.lat ?? null;
    target.lng = coords?.lng ?? null;
  }
  if (parsed.travelModeFromPrev !== undefined) {
    target.travelModeFromPrev = parsed.travelModeFromPrev;
  }
  if (parsed.plannedArrival !== undefined) {
    target.plannedArrival = parsed.plannedArrival;
  }
  if (parsed.plannedDeparture !== undefined) {
    target.plannedDeparture = parsed.plannedDeparture;
  }
  if (parsed.stayDurationHours !== undefined) {
    target.stayDurationHours = parsed.stayDurationHours;
  }
  if (parsed.notes !== undefined) {
    target.notes = parsed.notes;
  }

  const nextStops = [...trip.stops];
  nextStops[stopIdx] = target;
  trip.stops = normalizeStops(nextStops);
  if (trip.stops.length >= 2) {
    trip.origin = trip.stops[0].name;
    trip.destination = trip.stops[trip.stops.length - 1].name;
  }

  const now = nowIso();
  trip.updatedAt = now;

  return {
    updatedTrip: trip,
    activity: buildActivity(
      trip.tripId,
      actor,
      'stop_updated',
      `Updated stop "${target.name}"${
        parsed.travelModeFromPrev ? ` (travel mode: ${parsed.travelModeFromPrev})` : ''
      }`,
      now
    ),
  };
}

export async function updateStop(
  tripId: string,
  input: z.input<typeof UpdateStopSchema>
): Promise<TripHydratedPayload> {
  const parsed = parseSchema(UpdateStopSchema, input);
  await ensureSeeded();

  if (isMongoConfigured()) {
    await connectToMongo();
    await mongoMutateTripWithRetry(tripId, (trip) =>
      applyUpdateStopMutation(trip, parsed)
    );
  } else {
    await withLocalMutex(async () => {
      const db = await readLocalDb();
      const idx = db.trips.findIndex((t) => t.tripId === tripId);
      if (idx === -1) throw new AppError('Trip not found', 404);
      const { updatedTrip, activity } = applyUpdateStopMutation(
        db.trips[idx],
        parsed
      );
      updatedTrip.revision += 1;
      db.trips[idx] = updatedTrip;
      db.activities.push(activity);
      await writeLocalDb(db);
    });
  }

  const hydrated = await getTripHydrated(tripId);
  if (!hydrated) throw new AppError('Trip not found', 404);
  return hydrated;
}

function applyRemoveStopMutation(
  trip: TripRecord,
  stopId: string,
  actorMemberId: string
): { updatedTrip: TripRecord; activity: ActivityItem } {
  const actor = requireActiveOrAdminMember(trip, actorMemberId);
  if (trip.stops.length <= 2) {
    throw new AppError('A trip route must have at least 2 stops (origin & destination)', 400);
  }
  const idx = trip.stops.findIndex((s) => s.stopId === stopId);
  if (idx === -1) {
    throw new AppError('Stop not found', 404);
  }
  const removedName = trip.stops[idx].name;
  const remaining = trip.stops.filter((s) => s.stopId !== stopId);

  trip.stops = normalizeStops(remaining);
  trip.origin = trip.stops[0].name;
  trip.destination = trip.stops[trip.stops.length - 1].name;

  const now = nowIso();
  trip.updatedAt = now;

  return {
    updatedTrip: trip,
    activity: buildActivity(
      trip.tripId,
      actor,
      'stop_removed',
      `Removed stop "${removedName}" from route`,
      now
    ),
  };
}

export async function removeStop(
  tripId: string,
  stopId: string,
  actorMemberId: string
): Promise<TripHydratedPayload> {
  if (!stopId || !actorMemberId) {
    throw new AppError('stopId and actorMemberId are required', 400);
  }
  await ensureSeeded();

  if (isMongoConfigured()) {
    await connectToMongo();
    await mongoMutateTripWithRetry(tripId, (trip) =>
      applyRemoveStopMutation(trip, stopId, actorMemberId)
    );
  } else {
    await withLocalMutex(async () => {
      const db = await readLocalDb();
      const idx = db.trips.findIndex((t) => t.tripId === tripId);
      if (idx === -1) throw new AppError('Trip not found', 404);
      const { updatedTrip, activity } = applyRemoveStopMutation(
        db.trips[idx],
        stopId,
        actorMemberId
      );
      updatedTrip.revision += 1;
      db.trips[idx] = updatedTrip;
      db.activities.push(activity);
      await writeLocalDb(db);
    });
  }

  const hydrated = await getTripHydrated(tripId);
  if (!hydrated) throw new AppError('Trip not found', 404);
  return hydrated;
}

function applyReorderStopsMutation(
  trip: TripRecord,
  parsed: z.infer<typeof ReorderStopsSchema>
): { updatedTrip: TripRecord; activity: ActivityItem } {
  const actor = requireActiveOrAdminMember(trip, parsed.actorMemberId);

  if (parsed.orderedStopIds.length !== trip.stops.length) {
    throw new AppError('orderedStopIds must contain every stop in the trip', 400);
  }

  const stopMap = new Map(trip.stops.map((s) => [s.stopId, s]));
  const seen = new Set<string>();
  const reordered: RouteStop[] = [];

  for (const id of parsed.orderedStopIds) {
    if (seen.has(id)) {
      throw new AppError(`Duplicate stopId "${id}" in orderedStopIds`, 400);
    }
    const found = stopMap.get(id);
    if (!found) {
      throw new AppError(`Unknown stopId "${id}" in orderedStopIds`, 400);
    }
    seen.add(id);
    reordered.push(found);
  }

  trip.stops = normalizeStops(reordered);
  trip.origin = trip.stops[0].name;
  trip.destination = trip.stops[trip.stops.length - 1].name;

  const now = nowIso();
  trip.updatedAt = now;

  return {
    updatedTrip: trip,
    activity: buildActivity(
      trip.tripId,
      actor,
      'stops_reordered',
      `Reordered route stops (${trip.stops.map((s) => s.name).join(' → ')})`,
      now
    ),
  };
}

export async function reorderStops(
  tripId: string,
  input: z.input<typeof ReorderStopsSchema>
): Promise<TripHydratedPayload> {
  const parsed = parseSchema(ReorderStopsSchema, input);
  await ensureSeeded();

  if (isMongoConfigured()) {
    await connectToMongo();
    await mongoMutateTripWithRetry(tripId, (trip) =>
      applyReorderStopsMutation(trip, parsed)
    );
  } else {
    await withLocalMutex(async () => {
      const db = await readLocalDb();
      const idx = db.trips.findIndex((t) => t.tripId === tripId);
      if (idx === -1) throw new AppError('Trip not found', 404);
      const { updatedTrip, activity } = applyReorderStopsMutation(
        db.trips[idx],
        parsed
      );
      updatedTrip.revision += 1;
      db.trips[idx] = updatedTrip;
      db.activities.push(activity);
      await writeLocalDb(db);
    });
  }

  const hydrated = await getTripHydrated(tripId);
  if (!hydrated) throw new AppError('Trip not found', 404);
  return hydrated;
}

function buildValidatedExpenseRecord(
  trip: TripRecord,
  parsed: z.infer<typeof CreateExpenseSchema>
): { expense: ExpenseItem; activity: ActivityItem } {
  const actor = requireActiveOrAdminMember(trip, parsed.actorMemberId);

  const payer = trip.members.find((m) => m.memberId === parsed.paidByMemberId);
  if (!payer) {
    throw new AppError(`Unknown paidByMemberId: ${parsed.paidByMemberId}`, 400);
  }

  const { overridesApplied } = validateExpenseParticipants({
    actor,
    members: trip.members,
    expenseDate: parsed.expenseDate,
    participantMemberIds: parsed.participantMemberIds,
    adminOverrideMemberIds: parsed.adminOverrideMemberIds,
  });

  const splits = computeSplits({
    amountMinor: parsed.amountMinor,
    splitType: parsed.splitType,
    participantMemberIds: parsed.participantMemberIds,
    orderedTripMembers: trip.members,
    exactSplits: parsed.exactSplits,
    shareWeights: parsed.shareWeights,
    adminOverrideMemberIds: overridesApplied,
  });

  const now = nowIso();
  const expense: ExpenseItem = {
    expenseId: makeId('exp'),
    tripId: trip.tripId,
    title: parsed.title,
    amountMinor: parsed.amountMinor,
    originalCurrency: parsed.originalCurrency,
    originalAmountMinor: parsed.originalAmountMinor,
    fxRateToBase: parsed.fxRateToBase,
    category: parsed.category,
    expenseDate: parsed.expenseDate,
    isFixedCost: parsed.isFixedCost,
    paidByMemberId: parsed.paidByMemberId,
    splitType: parsed.splitType,
    splits,
    notes: parsed.notes,
    createdByMemberId: actor.memberId,
    createdAt: now,
  };

  const activity = buildActivity(
    trip.tripId,
    actor,
    'expense_added',
    `Logged ${parsed.isFixedCost ? 'fixed ' : ''}${parsed.category} expense "${parsed.title}"`,
    now
  );

  return { expense, activity };
}

export async function createExpense(
  tripId: string,
  input: z.input<typeof CreateExpenseSchema>
): Promise<TripHydratedPayload> {
  const parsed = parseSchema(CreateExpenseSchema, input);
  await ensureSeeded();

  if (isMongoConfigured()) {
    await connectToMongo();
    const tripDoc = await TripModel.findOne({ tripId }, { _id: 0 }).lean();
    if (!tripDoc) throw new AppError('Trip not found', 404);

    const { expense, activity } = buildValidatedExpenseRecord(
      tripDoc as TripRecord,
      parsed
    );

    await ExpenseModel.create(expense);
    await Promise.all([
      TripModel.updateOne(
        { tripId },
        { $inc: { revision: 1 }, $set: { updatedAt: expense.createdAt } }
      ),
      ActivityModel.create(activity),
    ]);

    const hydrated = await getTripHydrated(tripId);
    if (!hydrated) throw new AppError('Trip not found', 404);
    return hydrated;
  }

  await withLocalMutex(async () => {
    const db = await readLocalDb();
    const tripIdx = db.trips.findIndex((t) => t.tripId === tripId);
    if (tripIdx === -1) throw new AppError('Trip not found', 404);

    const trip = db.trips[tripIdx];
    const { expense, activity } = buildValidatedExpenseRecord(trip, parsed);

    db.expenses.push(expense);
    db.activities.push(activity);
    trip.revision += 1;
    trip.updatedAt = expense.createdAt;
    await writeLocalDb(db);
  });

  const hydrated = await getTripHydrated(tripId);
  if (!hydrated) throw new AppError('Trip not found', 404);
  return hydrated;
}

function buildUpdatedExpenseRecord(
  trip: TripRecord,
  existing: ExpenseItem,
  parsed: z.infer<typeof UpdateExpenseSchema>,
  rawInput: Record<string, unknown>
): { updatedExpense: ExpenseItem; activity: ActivityItem } {
  const actor = requireMember(trip, parsed.actorMemberId);
  if (actor.memberId !== existing.createdByMemberId && actor.role !== 'admin') {
    throw new AppError(
      'Only the expense creator or a trip admin can update this expense',
      403
    );
  }

  const nextPaidBy = parsed.paidByMemberId ?? existing.paidByMemberId;
  const payer = trip.members.find((m) => m.memberId === nextPaidBy);
  if (!payer) {
    throw new AppError(`Unknown paidByMemberId: ${nextPaidBy}`, 400);
  }

  const hasExplicitFixedCost =
    Object.prototype.hasOwnProperty.call(rawInput, 'isFixedCost') &&
    rawInput.isFixedCost !== undefined;
  const hasExplicitOverrides =
    Object.prototype.hasOwnProperty.call(rawInput, 'adminOverrideMemberIds') &&
    rawInput.adminOverrideMemberIds !== undefined;

  const nextExpenseDate = parsed.expenseDate ?? existing.expenseDate;
  const nextAmountMinor = parsed.amountMinor ?? existing.amountMinor;
  const nextSplitType = parsed.splitType ?? existing.splitType;
  const nextTitle = parsed.title ?? existing.title;
  const nextCategory = parsed.category ?? existing.category;
  const nextIsFixedCost = hasExplicitFixedCost
    ? Boolean(parsed.isFixedCost)
    : existing.isFixedCost;

  const participantMemberIds =
    parsed.participantMemberIds ?? existing.splits.map((s) => s.memberId);

  const adminOverrideMemberIds = hasExplicitOverrides
    ? parsed.adminOverrideMemberIds ?? []
    : existing.splits.filter((s) => s.isAdminOverride).map((s) => s.memberId);

  const exactSplits =
    parsed.exactSplits ??
    (nextSplitType === 'exact'
      ? existing.splits.map((s) => ({
          memberId: s.memberId,
          amountMinor: s.amountMinor,
        }))
      : undefined);

  const shareWeights =
    parsed.shareWeights ??
    (nextSplitType === 'shares'
      ? existing.splits.map((s) => ({
          memberId: s.memberId,
          weight: s.weight ?? 1,
        }))
      : undefined);

  const { overridesApplied } = validateExpenseParticipants({
    actor,
    members: trip.members,
    expenseDate: nextExpenseDate,
    participantMemberIds,
    adminOverrideMemberIds,
  });

  const splits = computeSplits({
    amountMinor: nextAmountMinor,
    splitType: nextSplitType,
    participantMemberIds,
    orderedTripMembers: trip.members,
    exactSplits,
    shareWeights,
    adminOverrideMemberIds: overridesApplied,
  });

  const now = nowIso();
  const updatedExpense: ExpenseItem = {
    ...existing,
    title: nextTitle,
    amountMinor: nextAmountMinor,
    originalCurrency:
      parsed.originalCurrency !== undefined
        ? parsed.originalCurrency
        : existing.originalCurrency,
    originalAmountMinor:
      parsed.originalAmountMinor !== undefined
        ? parsed.originalAmountMinor
        : existing.originalAmountMinor,
    fxRateToBase:
      parsed.fxRateToBase !== undefined
        ? parsed.fxRateToBase
        : existing.fxRateToBase,
    category: nextCategory,
    expenseDate: nextExpenseDate,
    isFixedCost: nextIsFixedCost,
    paidByMemberId: nextPaidBy,
    splitType: nextSplitType,
    splits,
    notes: parsed.notes !== undefined ? parsed.notes : existing.notes,
    updatedAt: now,
  };

  const activity = buildActivity(
    trip.tripId,
    actor,
    'expense_updated',
    `Updated expense "${updatedExpense.title}"`,
    now
  );

  return { updatedExpense, activity };
}

export async function updateExpense(
  tripId: string,
  expenseId: string,
  input: z.input<typeof UpdateExpenseSchema>
): Promise<TripHydratedPayload> {
  const parsed = parseSchema(UpdateExpenseSchema, input);
  const rawInput = (input && typeof input === 'object' ? input : {}) as Record<
    string,
    unknown
  >;
  await ensureSeeded();

  if (isMongoConfigured()) {
    await connectToMongo();
    const [tripDoc, expDoc] = await Promise.all([
      TripModel.findOne({ tripId }, { _id: 0 }).lean(),
      ExpenseModel.findOne({ tripId, expenseId }, { _id: 0 }).lean(),
    ]);
    if (!tripDoc) throw new AppError('Trip not found', 404);
    if (!expDoc) throw new AppError('Expense not found', 404);

    const { updatedExpense, activity } = buildUpdatedExpenseRecord(
      tripDoc as TripRecord,
      expDoc as ExpenseItem,
      parsed,
      rawInput
    );

    await ExpenseModel.updateOne(
      { tripId, expenseId },
      { $set: updatedExpense }
    );
    await Promise.all([
      TripModel.updateOne(
        { tripId },
        { $inc: { revision: 1 }, $set: { updatedAt: updatedExpense.updatedAt! } }
      ),
      ActivityModel.create(activity),
    ]);

    const hydrated = await getTripHydrated(tripId);
    if (!hydrated) throw new AppError('Trip not found', 404);
    return hydrated;
  }

  await withLocalMutex(async () => {
    const db = await readLocalDb();
    const trip = db.trips.find((t) => t.tripId === tripId);
    if (!trip) throw new AppError('Trip not found', 404);

    const expIdx = db.expenses.findIndex(
      (e) => e.tripId === tripId && e.expenseId === expenseId
    );
    if (expIdx === -1) throw new AppError('Expense not found', 404);

    const { updatedExpense, activity } = buildUpdatedExpenseRecord(
      trip,
      db.expenses[expIdx],
      parsed,
      rawInput
    );

    db.expenses[expIdx] = updatedExpense;
    db.activities.push(activity);
    trip.revision += 1;
    trip.updatedAt = updatedExpense.updatedAt!;
    await writeLocalDb(db);
  });

  const hydrated = await getTripHydrated(tripId);
  if (!hydrated) throw new AppError('Trip not found', 404);
  return hydrated;
}

export async function deleteExpense(
  tripId: string,
  expenseId: string,
  actorMemberId: string
): Promise<TripHydratedPayload> {
  if (!actorMemberId) {
    throw new AppError('actorMemberId is required', 400);
  }
  await ensureSeeded();

  if (isMongoConfigured()) {
    await connectToMongo();
    const [tripDoc, expDoc] = await Promise.all([
      TripModel.findOne({ tripId }, { _id: 0 }).lean(),
      ExpenseModel.findOne({ tripId, expenseId }, { _id: 0 }).lean(),
    ]);
    if (!tripDoc) throw new AppError('Trip not found', 404);
    if (!expDoc) throw new AppError('Expense not found', 404);

    const trip = tripDoc as TripRecord;
    const expense = expDoc as ExpenseItem;
    const actor = requireMember(trip, actorMemberId);

    if (actor.memberId !== expense.createdByMemberId && actor.role !== 'admin') {
      throw new AppError(
        'Only the expense creator or a trip admin can delete this expense',
        403
      );
    }

    const now = nowIso();
    await ExpenseModel.deleteOne({ tripId, expenseId });
    await Promise.all([
      TripModel.updateOne(
        { tripId },
        { $inc: { revision: 1 }, $set: { updatedAt: now } }
      ),
      ActivityModel.create(
        buildActivity(
          tripId,
          actor,
          'expense_deleted',
          `Deleted expense "${expense.title}"`,
          now
        )
      ),
    ]);

    const hydrated = await getTripHydrated(tripId);
    if (!hydrated) throw new AppError('Trip not found', 404);
    return hydrated;
  }

  await withLocalMutex(async () => {
    const db = await readLocalDb();
    const trip = db.trips.find((t) => t.tripId === tripId);
    if (!trip) throw new AppError('Trip not found', 404);

    const expIdx = db.expenses.findIndex(
      (e) => e.tripId === tripId && e.expenseId === expenseId
    );
    if (expIdx === -1) throw new AppError('Expense not found', 404);

    const expense = db.expenses[expIdx];
    const actor = requireMember(trip, actorMemberId);
    if (actor.memberId !== expense.createdByMemberId && actor.role !== 'admin') {
      throw new AppError(
        'Only the expense creator or a trip admin can delete this expense',
        403
      );
    }

    const now = nowIso();
    db.expenses.splice(expIdx, 1);
    db.activities.push(
      buildActivity(
        tripId,
        actor,
        'expense_deleted',
        `Deleted expense "${expense.title}"`,
        now
      )
    );
    trip.revision += 1;
    trip.updatedAt = now;
    await writeLocalDb(db);
  });

  const hydrated = await getTripHydrated(tripId);
  if (!hydrated) throw new AppError('Trip not found', 404);
  return hydrated;
}

function applyToggleSettlementMutation(
  trip: TripRecord,
  tripExpenses: ExpenseItem[],
  parsed: z.infer<typeof ToggleSettlementSchema>
): { updatedTrip: TripRecord; activity: ActivityItem } {
  const actor = requireActiveOrAdminMember(trip, parsed.actorMemberId);
  const analytics = computeTripAnalytics(trip, tripExpenses);
  const transfer = analytics.settlements.find((s) => s.key === parsed.transferKey);
  if (!transfer) {
    throw new AppError('Settlement transfer not found for current balances', 404);
  }

  const action: SettlementAction =
    parsed.action ?? (parsed.isPaid ? 'mark_paid' : 'undo_mark_paid');

  const settledSet = new Set(trip.settledTransferKeys ?? []);
  const inReviewSet = new Set(trip.inReviewTransferKeys ?? []);

  let statusDescription = '';

  if (action === 'mark_paid') {
    if (actor.memberId !== transfer.fromMemberId) {
      throw new AppError(
        `Only ${transfer.fromName} (who owes this amount) can mark it as paid for review.`,
        403
      );
    }
    if (settledSet.has(parsed.transferKey)) {
      throw new AppError('This payment has already been confirmed as settled.', 400);
    }
    inReviewSet.add(parsed.transferKey);
    statusDescription = `${transfer.fromName} marked payment to ${transfer.toName} as paid (awaiting recipient confirmation)`;
  } else if (action === 'undo_mark_paid') {
    if (actor.memberId !== transfer.fromMemberId) {
      throw new AppError(
        `Only ${transfer.fromName} can withdraw their payment review request.`,
        403
      );
    }
    if (settledSet.has(parsed.transferKey)) {
      throw new AppError('Confirmed payments cannot be undone by the payer.', 400);
    }
    inReviewSet.delete(parsed.transferKey);
    statusDescription = `${transfer.fromName} cancelled payment review for ${transfer.toName}`;
  } else if (action === 'confirm_received') {
    if (actor.memberId !== transfer.toMemberId) {
      throw new AppError(
        `Only ${transfer.toName} (the recipient) can review and confirm receipt of this payment.`,
        403
      );
    }
    if (!inReviewSet.has(parsed.transferKey) && !settledSet.has(parsed.transferKey)) {
      throw new AppError(
        `${transfer.fromName} must mark this payment as paid before you can confirm receipt.`,
        400
      );
    }
    inReviewSet.delete(parsed.transferKey);
    settledSet.add(parsed.transferKey);
    statusDescription = `${transfer.toName} confirmed receipt of payment from ${transfer.fromName}`;
  } else if (action === 'reject_payment') {
    if (actor.memberId !== transfer.toMemberId) {
      throw new AppError(
        `Only ${transfer.toName} (the recipient) can mark a reviewed payment as not received.`,
        403
      );
    }
    inReviewSet.delete(parsed.transferKey);
    settledSet.delete(parsed.transferKey);
    statusDescription = `${transfer.toName} flagged payment from ${transfer.fromName} as not received yet`;
  }

  trip.settledTransferKeys = Array.from(settledSet);
  trip.inReviewTransferKeys = Array.from(inReviewSet);
  const now = nowIso();
  trip.updatedAt = now;

  return {
    updatedTrip: trip,
    activity: buildActivity(
      trip.tripId,
      actor,
      'settlement_updated',
      statusDescription,
      now
    ),
  };
}

export async function toggleSettlement(
  tripId: string,
  input: z.input<typeof ToggleSettlementSchema>
): Promise<TripHydratedPayload> {
  const parsed = parseSchema(ToggleSettlementSchema, input);
  await ensureSeeded();

  if (isMongoConfigured()) {
    await connectToMongo();
    const tripExpenses = (await ExpenseModel.find(
      { tripId },
      { _id: 0 }
    ).lean()) as ExpenseItem[];
    await mongoMutateTripWithRetry(tripId, (trip) =>
      applyToggleSettlementMutation(trip, tripExpenses, parsed)
    );
  } else {
    await withLocalMutex(async () => {
      const db = await readLocalDb();
      const idx = db.trips.findIndex((t) => t.tripId === tripId);
      if (idx === -1) throw new AppError('Trip not found', 404);
      const tripExpenses = db.expenses.filter((e) => e.tripId === tripId);
      const { updatedTrip, activity } = applyToggleSettlementMutation(
        db.trips[idx],
        tripExpenses,
        parsed
      );
      updatedTrip.revision += 1;
      db.trips[idx] = updatedTrip;
      db.activities.push(activity);
      await writeLocalDb(db);
    });
  }

  const hydrated = await getTripHydrated(tripId);
  if (!hydrated) throw new AppError('Trip not found', 404);
  return hydrated;
}
