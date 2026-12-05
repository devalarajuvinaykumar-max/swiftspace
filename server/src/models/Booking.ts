import mongoose, { Schema, Document, Model, Types } from 'mongoose';
import { IGeoPoint } from './DesignerProfile';

export type BookingStatus =
  | 'REQUESTED'
  | 'DISPATCHING'
  | 'ASSIGNED'
  | 'EN_ROUTE'
  | 'ARRIVED'
  | 'IN_CONSULTATION'
  | 'QUOTED'
  | 'APPROVED_FOR_EXECUTION'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_DESIGNER_AVAILABLE';

export interface ISlaMetrics {
  requestedAt: Date;
  assignedAt?: Date | null;
  arrivedAt?: Date | null;
  completedAt?: Date | null;
  dispatchAttempts: number;
  etaMinutes?: number | null;
  slaBreached: boolean;
}

export interface IBooking extends Document {
  bookingCode: string;
  customerId: Types.ObjectId;
  designerId?: Types.ObjectId | null;
  city: string;
  siteAddress: string;
  siteLocation: IGeoPoint;
  roomsSelected: string[];
  stylePreference: string;
  indicativeBudget?: number;
  status: BookingStatus;
  checkinOtp: string;
  consultationFeeInr: number;
  rejectedDesignerIds: Types.ObjectId[];
  slaMetrics: ISlaMetrics;
  createdAt: Date;
  updatedAt: Date;
}

const siteLocationSchema = new Schema<IGeoPoint>(
  {
    type: { type: String, enum: ['Point'], required: true, default: 'Point' },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: (val: number[]) => Array.isArray(val) && val.length === 2,
        message: 'siteLocation coordinates must be [longitude, latitude]',
      },
    },
  },
  { _id: false }
);

const slaMetricsSchema = new Schema<ISlaMetrics>(
  {
    requestedAt: { type: Date, required: true, default: Date.now },
    assignedAt: { type: Date, default: null },
    arrivedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    dispatchAttempts: { type: Number, default: 0 },
    etaMinutes: { type: Number, default: null },
    slaBreached: { type: Boolean, default: false },
  },
  { _id: false }
);

const bookingSchema = new Schema<IBooking>(
  {
    bookingCode: { type: String, required: true, unique: true, trim: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    designerId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    city: { type: String, required: true, trim: true, index: true },
    siteAddress: { type: String, required: true, trim: true },
    siteLocation: { type: siteLocationSchema, required: true },
    roomsSelected: { type: [String], required: true },
    stylePreference: { type: String, required: true, trim: true },
    indicativeBudget: { type: Number, min: 0 },
    status: {
      type: String,
      enum: [
        'REQUESTED',
        'DISPATCHING',
        'ASSIGNED',
        'EN_ROUTE',
        'ARRIVED',
        'IN_CONSULTATION',
        'QUOTED',
        'APPROVED_FOR_EXECUTION',
        'COMPLETED',
        'CANCELLED',
        'NO_DESIGNER_AVAILABLE',
      ],
      default: 'REQUESTED',
      index: true,
    },
    checkinOtp: { type: String, required: true },
    consultationFeeInr: { type: Number, required: true, default: 499 },
    rejectedDesignerIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    slaMetrics: { type: slaMetricsSchema, required: true, default: () => ({}) },
  },
  { timestamps: true }
);

bookingSchema.index({ siteLocation: '2dsphere' });

export const Booking: Model<IBooking> = mongoose.model<IBooking>('Booking', bookingSchema);