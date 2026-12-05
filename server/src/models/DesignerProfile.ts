import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export type VerificationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';

export interface IGeoPoint {
  type: 'Point';
  coordinates: [number, number]; // [longitude, latitude]
}

export interface IDesignerProfile extends Document {
  userId: Types.ObjectId;
  verificationStatus: VerificationStatus;
  kycDocumentUrl: string;
  portfolioUrls: string[];
  experienceYears: number;
  specialties: string[];
  city: string;
  isAvailable: boolean;
  activeBookingId?: Types.ObjectId | null;
  currentLocation: IGeoPoint;
  serviceRadiusKm: number;
  ratingAvg: number;
  totalReviews: number;
  createdAt: Date;
  updatedAt: Date;
}

const geoPointSchema = new Schema<IGeoPoint>(
  {
    type: { type: String, enum: ['Point'], required: true, default: 'Point' },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: (val: number[]) => Array.isArray(val) && val.length === 2,
        message: 'Coordinates must be [longitude, latitude]',
      },
    },
  },
  { _id: false }
);

const designerProfileSchema = new Schema<IDesignerProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    verificationStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'],
      default: 'PENDING',
    },
    kycDocumentUrl: { type: String, required: true, trim: true },
    portfolioUrls: { type: [String], default: [] },
    experienceYears: { type: Number, required: true, min: 0 },
    specialties: { type: [String], default: [] },
    city: { type: String, required: true, trim: true, index: true },
    isAvailable: { type: Boolean, default: false },
    activeBookingId: { type: Schema.Types.ObjectId, ref: 'Booking', default: null },
    currentLocation: { type: geoPointSchema, required: true },
    serviceRadiusKm: { type: Number, default: 5, min: 1, max: 25 },
    ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
    totalReviews: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

designerProfileSchema.index({ currentLocation: '2dsphere' });

export const DesignerProfile: Model<IDesignerProfile> = mongoose.model<IDesignerProfile>(
  'DesignerProfile',
  designerProfileSchema
);