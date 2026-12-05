import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IRateCard extends Document {
  city: string;
  category: string;
  description: string;
  unit: string;
  essentialRateInr: number;
  premiumRateInr: number;
  luxuryRateInr: number;
  estimatedDaysPer100Units: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const rateCardSchema = new Schema<IRateCard>(
  {
    city: { type: String, required: true, trim: true, index: true },
    category: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    unit: { type: String, required: true, trim: true },
    essentialRateInr: { type: Number, required: true, min: 0 },
    premiumRateInr: { type: Number, required: true, min: 0 },
    luxuryRateInr: { type: Number, required: true, min: 0 },
    estimatedDaysPer100Units: { type: Number, required: true, min: 0.1 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const RateCard: Model<IRateCard> = mongoose.model<IRateCard>('RateCard', rateCardSchema);