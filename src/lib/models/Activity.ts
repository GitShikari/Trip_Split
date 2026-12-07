import mongoose, { Model, Schema } from 'mongoose';
import { ActivityItem, ActivityType } from '../../types/trip';

const ACTIVITY_TYPES: ActivityType[] = [
  'trip_created',
  'trip_updated',
  'trip_closed',
  'trip_reopened',
  'member_joined',
  'member_left',
  'member_updated',
  'stop_added',
  'stop_updated',
  'stop_removed',
  'stops_reordered',
  'expense_added',
  'expense_updated',
  'expense_deleted',
  'settlement_updated',
];

const ActivitySchema = new Schema<ActivityItem>(
  {
    activityId: { type: String, required: true },
    tripId: { type: String, required: true },
    actorMemberId: { type: String, required: true },
    actorName: { type: String, required: true },
    type: {
      type: String,
      enum: ACTIVITY_TYPES,
      required: true,
    },
    message: { type: String, required: true },
    createdAt: { type: String, required: true },
  },
  {
    collection: 'activities',
    versionKey: false,
  }
);

ActivitySchema.index({ activityId: 1 }, { unique: true });
ActivitySchema.index({ tripId: 1, createdAt: -1 });

export const ActivityModel: Model<ActivityItem> =
  (mongoose.models.Activity as Model<ActivityItem>) ||
  mongoose.model<ActivityItem>('Activity', ActivitySchema);
