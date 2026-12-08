import mongoose, { Model, Schema } from 'mongoose';
import {
  MEMBER_ROLES,
  RouteStop,
  SUPPORTED_CURRENCIES,
  TRAVEL_MODES,
  TRIP_STATUSES,
  TripMember,
  TripRecord,
} from '../../types/trip';

const TripMemberSchema = new Schema<TripMember>(
  {
    memberId: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    userId: { type: String, default: null },
    username: { type: String, default: null },
    upiId: { type: String, default: null },
    avatarColor: { type: String, required: true },
    role: { type: String, enum: MEMBER_ROLES, required: true, default: 'member' },
    systemJoinedAt: { type: String, required: true },
    joinedAt: { type: String, required: true },
    leftAt: { type: String, default: null },
    isActive: { type: Boolean, required: true, default: true },
  },
  { _id: false }
);

const RouteStopSchema = new Schema<RouteStop>(
  {
    stopId: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    order: { type: Number, required: true },
    type: {
      type: String,
      enum: ['origin', 'intermediate', 'destination'],
      required: true,
    },
    travelModeFromPrev: {
      type: String,
      enum: [...TRAVEL_MODES, null],
      default: null,
    },
    plannedArrival: { type: String, default: null },
    plannedDeparture: { type: String, default: null },
    stayDurationHours: { type: Number, default: null },
    notes: { type: String, default: '' },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
    distanceFromPrevKm: { type: Number, default: null },
    durationFromPrevMin: { type: Number, default: null },
  },
  { _id: false }
);

const TripSchema = new Schema<TripRecord>(
  {
    tripId: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    origin: { type: String, required: true, trim: true },
    destination: { type: String, required: true, trim: true },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    baseCurrency: {
      type: String,
      enum: SUPPORTED_CURRENCIES,
      required: true,
      default: 'INR',
    },
    joinCode: { type: String, required: true, uppercase: true, trim: true },
    status: {
      type: String,
      enum: TRIP_STATUSES,
      required: true,
      default: 'active',
    },
    revision: { type: Number, required: true, default: 1 },
    isDemo: { type: Boolean, default: false },
    demoSlug: { type: String, required: false },
    members: { type: [TripMemberSchema], default: [] },
    stops: { type: [RouteStopSchema], default: [] },
    settledTransferKeys: { type: [String], default: [] },
    inReviewTransferKeys: { type: [String], default: [] },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
    closedAt: { type: String, default: null },
  },
  {
    collection: 'trips',
    versionKey: false,
  }
);

TripSchema.index(
  { tripId: 1 },
  { unique: true, partialFilterExpression: { tripId: { $type: 'string' } } }
);
TripSchema.index(
  { joinCode: 1 },
  { unique: true, partialFilterExpression: { tripId: { $type: 'string' } } }
);
TripSchema.index({ updatedAt: -1 });

export const TripModel: Model<TripRecord> =
  (mongoose.models.Trip as Model<TripRecord>) ||
  mongoose.model<TripRecord>('Trip', TripSchema);
