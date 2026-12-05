import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export type GenerationMode = 'AI_GENERATED' | 'CURATED_FALLBACK';

export interface IMoodBoard extends Document {
  bookingId: Types.ObjectId;
  createdBy: Types.ObjectId;
  roomName: string;
  styleTag: string;
  colorPalette: string[];
  materialTags: string[];
  sourcePhotoUrl?: string | null;
  generatedBoardUrl: string;
  generationMode: GenerationMode;
  createdAt: Date;
  updatedAt: Date;
}

const moodBoardSchema = new Schema<IMoodBoard>(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    roomName: { type: String, required: true, trim: true },
    styleTag: { type: String, required: true, trim: true },
    colorPalette: { type: [String], default: [] },
    materialTags: { type: [String], default: [] },
    sourcePhotoUrl: { type: String, default: null },
    generatedBoardUrl: { type: String, required: true },
    generationMode: {
      type: String,
      enum: ['AI_GENERATED', 'CURATED_FALLBACK'],
      default: 'CURATED_FALLBACK',
    },
  },
  { timestamps: true }
);

export const MoodBoard: Model<IMoodBoard> = mongoose.model<IMoodBoard>('MoodBoard', moodBoardSchema);