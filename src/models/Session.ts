import mongoose, { Schema, Document, Model } from "mongoose";

export interface ISession extends Document {
  sessionId: string;
  visitorId: string;
  userId?: string;

  startedAt: Date;
  endedAt: Date;
  durationSeconds: number;
  isActive: boolean;

  // First touch
  entryPage?: string;
  entryReferrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;

  // Session summary
  pageCount: number;
  eventCount: number;
  searchCount: number;
  listingViews: number;
  messagesSent: number;

  // Engagement
  bounce: boolean;
  engaged: boolean;

  // Exit
  exitPage?: string;

  // Device
  deviceType?: string;
  osName?: string;
  browserName?: string;
  city?: string;
  ipAddress?: string;
}

const SessionSchema = new Schema<ISession>(
  {
    sessionId: { type: String, required: true, unique: true },
    visitorId: { type: String, required: true },
    userId: { type: String },

    startedAt: { type: Date, required: true, default: Date.now },
    endedAt: { type: Date, required: true, default: Date.now },
    durationSeconds: { type: Number, default: 0 },
    isActive: { type: Boolean, default: false },

    // First touch
    entryPage: { type: String },
    entryReferrer: { type: String },
    utmSource: { type: String },
    utmMedium: { type: String },
    utmCampaign: { type: String },
    utmTerm: { type: String },
    utmContent: { type: String },

    // Session summary
    pageCount: { type: Number, default: 0 },
    eventCount: { type: Number, default: 0 },
    searchCount: { type: Number, default: 0 },
    listingViews: { type: Number, default: 0 },
    messagesSent: { type: Number, default: 0 },

    // Engagement
    bounce: { type: Boolean, default: false },
    engaged: { type: Boolean, default: false },

    // Exit
    exitPage: { type: String },

    // Device
    deviceType: { type: String },
    osName: { type: String },
    browserName: { type: String },
    city: { type: String },
    ipAddress: { type: String },
  },
  { timestamps: false }
);

// Indexes
SessionSchema.index({ userId: 1, startedAt: -1 });
SessionSchema.index({ visitorId: 1, startedAt: -1 });
SessionSchema.index({ startedAt: -1 });
SessionSchema.index({ isActive: 1 });

export const Session: Model<ISession> =
  mongoose.models.Session ||
  mongoose.model<ISession>("Session", SessionSchema);
