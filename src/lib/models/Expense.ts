import mongoose, { Model, Schema } from 'mongoose';
import {
  EXPENSE_CATEGORIES,
  ExpenseItem,
  ExpenseSplitItem,
  SPLIT_TYPES,
  SUPPORTED_CURRENCIES,
} from '../../types/trip';

const ExpenseSplitItemSchema = new Schema<ExpenseSplitItem>(
  {
    memberId: { type: String, required: true },
    amountMinor: { type: Number, required: true },
    weight: { type: Number, required: false },
    isAdminOverride: { type: Boolean, required: false },
  },
  { _id: false }
);

const ExpenseSchema = new Schema<ExpenseItem>(
  {
    expenseId: { type: String, required: true },
    tripId: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    amountMinor: { type: Number, required: true },
    originalCurrency: {
      type: String,
      enum: SUPPORTED_CURRENCIES,
      required: false,
    },
    originalAmountMinor: { type: Number, required: false },
    fxRateToBase: { type: Number, required: false },
    category: {
      type: String,
      enum: EXPENSE_CATEGORIES,
      required: true,
    },
    expenseDate: { type: String, required: true },
    isFixedCost: { type: Boolean, required: true, default: false },
    paidByMemberId: { type: String, required: true },
    splitType: {
      type: String,
      enum: SPLIT_TYPES,
      required: true,
    },
    splits: { type: [ExpenseSplitItemSchema], required: true, default: [] },
    notes: { type: String, required: false },
    createdByMemberId: { type: String, required: true },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: false },
  },
  {
    collection: 'expenses',
    versionKey: false,
  }
);

ExpenseSchema.index({ expenseId: 1 }, { unique: true });
ExpenseSchema.index({ tripId: 1, expenseDate: 1 });

export const ExpenseModel: Model<ExpenseItem> =
  (mongoose.models.Expense as Model<ExpenseItem>) ||
  mongoose.model<ExpenseItem>('Expense', ExpenseSchema);
