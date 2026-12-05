import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export interface IOpening {
  type: 'DOOR' | 'WINDOW' | 'ARCH';
  widthFt: number;
  heightFt: number;
}

export interface IRoomMeasurement {
  roomName: string;
  lengthFt: number;
  widthFt: number;
  heightFt: number;
  floorAreaSqFt: number;
  netWallAreaSqFt: number;
  openings: IOpening[];
  utilityNotes?: string;
}

export interface ISiteMeasurement extends Document {
  bookingId: Types.ObjectId;
  capturedBy: Types.ObjectId;
  totalFloorAreaSqFt: number;
  totalNetWallAreaSqFt: number;
  rooms: IRoomMeasurement[];
  utilityNotes?: string;
  photoUrls: string[];
  createdAt: Date;
  updatedAt: Date;
}

const openingSchema = new Schema<IOpening>(
  {
    type: { type: String, enum: ['DOOR', 'WINDOW', 'ARCH'], required: true },
    widthFt: { type: Number, required: true, min: 0 },
    heightFt: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const roomMeasurementSchema = new Schema<IRoomMeasurement>(
  {
    roomName: { type: String, required: true, trim: true },
    lengthFt: { type: Number, required: true, min: 0.1 },
    widthFt: { type: Number, required: true, min: 0.1 },
    heightFt: { type: Number, required: true, min: 0.1 },
    floorAreaSqFt: { type: Number, required: true, min: 0 },
    netWallAreaSqFt: { type: Number, required: true, min: 0 },
    openings: { type: [openingSchema], default: [] },
    utilityNotes: { type: String, trim: true },
  },
  { _id: false }
);

const siteMeasurementSchema = new Schema<ISiteMeasurement>(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    capturedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    totalFloorAreaSqFt: { type: Number, required: true, default: 0 },
    totalNetWallAreaSqFt: { type: Number, required: true, default: 0 },
    rooms: { type: [roomMeasurementSchema], default: [] },
    utilityNotes: { type: String, trim: true },
    photoUrls: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const SiteMeasurement: Model<ISiteMeasurement> = mongoose.model<ISiteMeasurement>(
  'SiteMeasurement',
  siteMeasurementSchema
);