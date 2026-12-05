import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export type QuoteTier = 'ESSENTIAL' | 'PREMIUM' | 'LUXURY';
export type QuoteApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface IQuoteLineItem {
  rateCardId?: Types.ObjectId | null;
  category: string;
  description: string;
  unit: string;
  quantity: number;
  unitRateInr: number;
  lineTotalInr: number;
  estimatedDays: number;
}

export interface IQuote extends Document {
  bookingId: Types.ObjectId;
  quoteNumber: string;
  tier: QuoteTier;
  lineItems: IQuoteLineItem[];
  subtotalInr: number;
  consultationCreditInr: number;
  gstPercent: number;
  gstAmountInr: number;
  grandTotalInr: number;
  estimatedWeeks: number;
  pdfUrl?: string | null;
  approvalStatus: QuoteApprovalStatus;
  createdAt: Date;
  updatedAt: Date;
}

const quoteLineItemSchema = new Schema<IQuoteLineItem>(
  {
    rateCardId: { type: Schema.Types.ObjectId, ref: 'RateCard', default: null },
    category: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    unit: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0 },
    unitRateInr: { type: Number, required: true, min: 0 },
    lineTotalInr: { type: Number, required: true, min: 0 },
    estimatedDays: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const quoteSchema = new Schema<IQuote>(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    quoteNumber: { type: String, required: true, unique: true, trim: true },
    tier: { type: String, enum: ['ESSENTIAL', 'PREMIUM', 'LUXURY'], required: true },
    lineItems: { type: [quoteLineItemSchema], default: [] },
    subtotalInr: { type: Number, required: true, min: 0 },
    consultationCreditInr: { type: Number, required: true, default: 0, min: 0 },
    gstPercent: { type: Number, required: true, default: 18 },
    gstAmountInr: { type: Number, required: true, min: 0 },
    grandTotalInr: { type: Number, required: true, min: 0 },
    estimatedWeeks: { type: Number, required: true, min: 1 },
    pdfUrl: { type: String, default: null },
    approvalStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
    },
  },
  { timestamps: true }
);

export const Quote: Model<IQuote> = mongoose.model<IQuote>('Quote', quoteSchema);