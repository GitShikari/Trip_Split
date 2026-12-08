import { z } from 'zod';

export const TRAVEL_MODES = [
  'car',
  'bus',
  'train',
  'flight',
  'bike',
  'walk',
  'ferry',
  'metro',
] as const;
export type TravelMode = (typeof TRAVEL_MODES)[number];

export interface TravelModeMeta {
  id: TravelMode;
  label: string;
  shortLabel: string;
  color: string;
  dashArray?: string;
  avgSpeedKmh: number;
}

export const TRAVEL_MODE_META: Record<TravelMode, TravelModeMeta> = {
  car: {
    id: 'car',
    label: 'Car / Cab',
    shortLabel: 'Cab',
    color: '#EA580C',
    avgSpeedKmh: 55,
  },
  bus: {
    id: 'bus',
    label: 'Bus',
    shortLabel: 'Bus',
    color: '#D97706',
    dashArray: '8 4',
    avgSpeedKmh: 45,
  },
  train: {
    id: 'train',
    label: 'Train',
    shortLabel: 'Train',
    color: '#4F46E5',
    dashArray: '10 6',
    avgSpeedKmh: 72,
  },
  flight: {
    id: 'flight',
    label: 'Flight',
    shortLabel: 'Flight',
    color: '#0284C7',
    dashArray: '4 6',
    avgSpeedKmh: 650,
  },
  bike: {
    id: 'bike',
    label: 'Bike / Two-Wheeler',
    shortLabel: 'Bike',
    color: '#0D9488',
    avgSpeedKmh: 42,
  },
  walk: {
    id: 'walk',
    label: 'Walking',
    shortLabel: 'Walk',
    color: '#16A34A',
    dashArray: '2 5',
    avgSpeedKmh: 4.5,
  },
  ferry: {
    id: 'ferry',
    label: 'Ferry / Boat',
    shortLabel: 'Ferry',
    color: '#0891B2',
    dashArray: '6 4',
    avgSpeedKmh: 28,
  },
  metro: {
    id: 'metro',
    label: 'Metro / Rail',
    shortLabel: 'Metro',
    color: '#7C3AED',
    dashArray: '6 3',
    avgSpeedKmh: 38,
  },
};

export const EXPENSE_CATEGORIES = [
  'stay',
  'food',
  'transport',
  'activities',
  'shopping',
  'other',
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const EXPENSE_CATEGORY_META: Record<
  ExpenseCategory,
  { id: ExpenseCategory; label: string; color: string; bgClass: string }
> = {
  stay: { id: 'stay', label: 'Stay', color: '#4F46E5', bgClass: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  food: { id: 'food', label: 'Food', color: '#EA580C', bgClass: 'bg-orange-50 text-orange-700 border-orange-200' },
  transport: { id: 'transport', label: 'Transport', color: '#0284C7', bgClass: 'bg-sky-50 text-sky-700 border-sky-200' },
  activities: { id: 'activities', label: 'Activities', color: '#0D9488', bgClass: 'bg-teal-50 text-teal-700 border-teal-200' },
  shopping: { id: 'shopping', label: 'Shopping', color: '#D94787', bgClass: 'bg-pink-50 text-pink-700 border-pink-200' },
  other: { id: 'other', label: 'Other', color: '#64748B', bgClass: 'bg-slate-100 text-slate-700 border-slate-200' },
};

export const SPLIT_TYPES = ['equal', 'exact', 'shares'] as const;
export type SplitType = (typeof SPLIT_TYPES)[number];

export const MEMBER_ROLES = ['admin', 'member'] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

export const TRIP_STATUSES = ['active', 'closed'] as const;
export type TripStatus = (typeof TRIP_STATUSES)[number];

export const SUPPORTED_CURRENCIES = [
  'INR',
  'USD',
  'EUR',
  'GBP',
  'JPY',
  'AED',
  'SGD',
] as const;
export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export type StopType = 'origin' | 'intermediate' | 'destination';

export interface AuthUser {
  userId: string;
  fullName: string;
  username: string;
  avatarColor: string;
  upiId?: string | null;
  isDemoAccount?: boolean;
  createdAt: string;
}

export interface StoredUserRecord extends AuthUser {
  passwordHash: string;
}

export interface TripMember {
  memberId: string;
  name: string;
  userId?: string | null;
  username?: string | null;
  upiId?: string | null;
  avatarColor: string;
  role: MemberRole;
  /** Exact server timestamp recorded when the user joined the trip */
  systemJoinedAt: string;
  /** Effective YYYY-MM-DD trip date from which the member participates */
  joinedAt: string;
  /** Effective YYYY-MM-DD trip date after which the member is inactive/left, or null */
  leftAt: string | null;
  isActive: boolean;
}

export interface RouteStop {
  stopId: string;
  name: string;
  order: number;
  type: StopType;
  /** Travel mode from the previous stop to this stop (null only when order === 0) */
  travelModeFromPrev: TravelMode | null;
  plannedArrival: string | null;
  plannedDeparture: string | null;
  stayDurationHours: number | null;
  notes: string;
  lat: number | null;
  lng: number | null;
  distanceFromPrevKm: number | null;
  durationFromPrevMin: number | null;
}

export interface ExpenseSplitItem {
  memberId: string;
  amountMinor: number;
  weight?: number;
  isAdminOverride?: boolean;
}

export interface ExpenseItem {
  expenseId: string;
  tripId: string;
  title: string;
  amountMinor: number;
  originalCurrency?: SupportedCurrency;
  originalAmountMinor?: number;
  fxRateToBase?: number;
  category: ExpenseCategory;
  /** YYYY-MM-DD calendar date of expense */
  expenseDate: string;
  isFixedCost: boolean;
  paidByMemberId: string;
  splitType: SplitType;
  splits: ExpenseSplitItem[];
  notes?: string;
  createdByMemberId: string;
  createdAt: string;
  updatedAt?: string;
}

export type ActivityType =
  | 'trip_created'
  | 'trip_updated'
  | 'trip_closed'
  | 'trip_reopened'
  | 'member_joined'
  | 'member_left'
  | 'member_updated'
  | 'stop_added'
  | 'stop_updated'
  | 'stop_removed'
  | 'stops_reordered'
  | 'expense_added'
  | 'expense_updated'
  | 'expense_deleted'
  | 'settlement_updated';

export interface ActivityItem {
  activityId: string;
  tripId: string;
  actorMemberId: string;
  actorName: string;
  type: ActivityType;
  message: string;
  createdAt: string;
}

export interface TripRecord {
  tripId: string;
  name: string;
  origin: string;
  destination: string;
  startDate: string;
  endDate: string;
  baseCurrency: SupportedCurrency;
  joinCode: string;
  status: TripStatus;
  revision: number;
  isDemo?: boolean;
  demoSlug?: string;
  members: TripMember[];
  stops: RouteStop[];
  settledTransferKeys: string[];
  inReviewTransferKeys?: string[];
  createdAt: string;
  updatedAt: string;
  closedAt?: string | null;
}

export interface MemberBalanceSummary {
  memberId: string;
  memberName: string;
  avatarColor: string;
  role: MemberRole;
  isActive: boolean;
  joinedAt: string;
  leftAt: string | null;
  paidMinor: number;
  consumedMinor: number;
  netMinor: number;
}

export interface CategoryBreakdownItem {
  category: ExpenseCategory;
  label: string;
  color: string;
  amountMinor: number;
  percentage: number;
  count: number;
}

export interface DayWiseSpendItem {
  date: string;
  dayLabel: string;
  dayNumber: number;
  amountMinor: number;
  cumulativeMinor: number;
  count: number;
}

export type SettlementTransferStatus = 'pending' | 'in_review' | 'settled';

export interface SettlementTransfer {
  key: string;
  fromMemberId: string;
  fromName: string;
  toMemberId: string;
  toName: string;
  toUpiId?: string | null;
  amountMinor: number;
  status: SettlementTransferStatus;
  /** True strictly when the recipient has reviewed and confirmed receipt (`status === 'settled'`) */
  isPaid: boolean;
}

export interface TripAnalytics {
  totalTripCostMinor: number;
  perPersonAverageMinor: number;
  activeMemberCount: number;
  memberBalances: MemberBalanceSummary[];
  categoryBreakdown: CategoryBreakdownItem[];
  dayWiseTrend: DayWiseSpendItem[];
  rawPairwiseDebtCount: number;
  settlements: SettlementTransfer[];
}

export interface TripHydratedPayload {
  trip: TripRecord;
  expenses: ExpenseItem[];
  activities: ActivityItem[];
  analytics: TripAnalytics;
}

export interface TripSummaryCard {
  tripId: string;
  name: string;
  origin: string;
  destination: string;
  startDate: string;
  endDate: string;
  baseCurrency: SupportedCurrency;
  joinCode: string;
  status: TripStatus;
  isDemo?: boolean;
  demoSlug?: string;
  isMember?: boolean;
  myRole?: MemberRole | null;
  memberCount: number;
  stopCount: number;
  expenseCount: number;
  totalTripCostMinor: number;
  updatedAt: string;
}

export interface StopSuggestionPlace {
  name: string;
  tag: string;
  description: string;
  estHours: string;
}

export interface StopSuggestionFood {
  name: string;
  description: string;
  priceRange: string;
}

export interface StopSuggestionPayload {
  stopName: string;
  source: 'gemini' | 'curated';
  summary: string;
  placesToVisit: StopSuggestionPlace[];
  localFood: StopSuggestionFood[];
  travelTips: string[];
  bestTimeToExplore: string;
  estimatedLegFromPrev?: {
    fromName: string;
    mode: TravelMode;
    distanceKm: number;
    durationMinutes: number;
    source: 'osrm' | 'haversine';
  };
}

// ============================================================================
// Shared Zod Validation Schemas
// ============================================================================

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const usernameRegex = /^[a-z0-9_.-]+$/;
const upiIdRegex = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9]{2,64}$/;

export const UpiIdSchema = z
  .string()
  .trim()
  .transform((v) => (v === '' ? null : v.toLowerCase()))
  .nullable()
  .refine(
    (v) => v === null || upiIdRegex.test(v),
    'Enter a valid UPI ID (e.g., rohan@oksbi or name@ybl)'
  );

export const SignupSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(60),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Username must be at least 3 characters')
    .max(30)
    .regex(usernameRegex, 'Username may only use letters, numbers, _, ., and -'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  upiId: UpiIdSchema.optional(),
});

export const UpdateProfileSchema = z.object({
  upiId: UpiIdSchema.optional(),
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(60).optional(),
});

export const LoginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1, 'Username is required').max(30),
  password: z.string().min(1, 'Password is required').max(128),
});

export const DemoLoginSchema = z.object({
  username: z.enum(['aman', 'riya', 'karan', 'neha']).default('aman'),
});

export const CreateTripSchema = z.object({
  name: z.string().trim().min(2).max(100),
  origin: z.string().trim().min(2).max(80),
  destination: z.string().trim().min(2).max(80),
  startDate: z.string().regex(dateRegex, 'Start date must be YYYY-MM-DD'),
  endDate: z.string().regex(dateRegex, 'End date must be YYYY-MM-DD'),
  baseCurrency: z.enum(SUPPORTED_CURRENCIES).default('INR'),
  creatorName: z.string().trim().min(1).max(60).optional(),
  initialTravelMode: z.enum(TRAVEL_MODES).default('car'),
  cloneDemoSlug: z.string().optional(),
});

export const JoinTripSchema = z.object({
  joinCode: z.string().trim().min(3).max(20),
  name: z.string().trim().min(1).max(60).optional(),
  joinedAt: z.string().regex(dateRegex, 'Join date must be YYYY-MM-DD').optional(),
  reclaimMemberId: z.string().optional(),
});

export const UpdateTripSchema = z.object({
  actorMemberId: z.string().min(1),
  name: z.string().trim().min(2).max(100).optional(),
  startDate: z.string().regex(dateRegex).optional(),
  endDate: z.string().regex(dateRegex).optional(),
  status: z.enum(TRIP_STATUSES).optional(),
});

export const UpdateMemberSchema = z.object({
  actorMemberId: z.string().min(1),
  role: z.enum(MEMBER_ROLES).optional(),
  joinedAt: z.string().regex(dateRegex).optional(),
  leftAt: z.string().regex(dateRegex).nullable().optional(),
  isActive: z.boolean().optional(),
  upiId: UpiIdSchema.optional(),
});

export const CreateStopSchema = z.object({
  actorMemberId: z.string().min(1),
  name: z.string().trim().min(2).max(80),
  afterStopId: z.string().nullable().optional(),
  travelModeFromPrev: z.enum(TRAVEL_MODES).default('car'),
  plannedArrival: z.string().nullable().optional(),
  plannedDeparture: z.string().nullable().optional(),
  stayDurationHours: z.number().min(0).max(720).nullable().optional(),
  notes: z.string().max(500).optional().default(''),
});

export const UpdateStopSchema = z.object({
  actorMemberId: z.string().min(1),
  stopId: z.string().min(1),
  name: z.string().trim().min(2).max(80).optional(),
  travelModeFromPrev: z.enum(TRAVEL_MODES).nullable().optional(),
  plannedArrival: z.string().nullable().optional(),
  plannedDeparture: z.string().nullable().optional(),
  stayDurationHours: z.number().min(0).max(720).nullable().optional(),
  notes: z.string().max(500).optional(),
});

export const ReorderStopsSchema = z.object({
  actorMemberId: z.string().min(1),
  orderedStopIds: z.array(z.string().min(1)).min(2),
});

export const CreateExpenseSchema = z.object({
  actorMemberId: z.string().min(1),
  title: z.string().trim().min(1).max(120),
  amountMinor: z.number().int().positive(),
  originalCurrency: z.enum(SUPPORTED_CURRENCIES).optional(),
  originalAmountMinor: z.number().int().positive().optional(),
  fxRateToBase: z.number().positive().optional(),
  category: z.enum(EXPENSE_CATEGORIES),
  expenseDate: z.string().regex(dateRegex, 'Expense date must be YYYY-MM-DD'),
  isFixedCost: z.boolean().default(false),
  paidByMemberId: z.string().min(1),
  splitType: z.enum(SPLIT_TYPES),
  participantMemberIds: z.array(z.string().min(1)).min(1),
  exactSplits: z
    .array(
      z.object({
        memberId: z.string().min(1),
        amountMinor: z.number().int().nonnegative(),
      })
    )
    .optional(),
  shareWeights: z
    .array(
      z.object({
        memberId: z.string().min(1),
        weight: z.number().positive(),
      })
    )
    .optional(),
  adminOverrideMemberIds: z.array(z.string()).optional().default([]),
  notes: z.string().max(400).optional(),
});

export const UpdateExpenseSchema = CreateExpenseSchema.partial().extend({
  actorMemberId: z.string().min(1),
});

export const SETTLEMENT_ACTIONS = [
  'mark_paid',
  'undo_mark_paid',
  'confirm_received',
  'reject_payment',
] as const;
export type SettlementAction = (typeof SETTLEMENT_ACTIONS)[number];

export const ToggleSettlementSchema = z.object({
  actorMemberId: z.string().min(1),
  transferKey: z.string().min(1),
  action: z.enum(SETTLEMENT_ACTIONS).optional(),
  isPaid: z.boolean().optional(),
});
