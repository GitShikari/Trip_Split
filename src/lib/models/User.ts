import mongoose, { Model, Schema } from 'mongoose';
import type { StoredUserRecord } from '../../types/trip';

const UserSchema = new Schema<StoredUserRecord>(
  {
    userId: { type: String, required: true },
    fullName: { type: String, required: true, trim: true },
    username: { type: String, required: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    avatarColor: { type: String, required: true, default: '#4F46E5' },
    upiId: { type: String, default: null },
    isDemoAccount: { type: Boolean, default: false },
    createdAt: { type: String, required: true },
  },
  {
    collection: 'users',
    versionKey: false,
  }
);

UserSchema.index(
  { userId: 1 },
  { unique: true, partialFilterExpression: { userId: { $type: 'string' } } }
);
UserSchema.index(
  { username: 1 },
  { unique: true, partialFilterExpression: { username: { $type: 'string' } } }
);

export const UserModel: Model<StoredUserRecord> =
  (mongoose.models.User as Model<StoredUserRecord>) ||
  mongoose.model<StoredUserRecord>('User', UserSchema);
