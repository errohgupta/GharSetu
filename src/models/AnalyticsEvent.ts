import mongoose, { Schema, Document, Model } from "mongoose";

export interface IAnalyticsEvent extends Document {
  eventType: string;
  eventCategory: string;
  timestamp: Date;

  // Identity
  visitorId: string;
  userId?: string;
  sessionId: string;

  // Context
  pageUrl?: string;
  pageTitle?: string;
  referrerUrl?: string;
  referrerExternal?: string;

  // Event-specific data (flexible)
  properties: Record<string, any>;

  // Device snapshot (denormalized)
  deviceType?: string;
  osName?: string;
  browserName?: string;
  city?: string;
  state?: string;
  country?: string;
  ipAddress?: string;
}

const AnalyticsEventSchema = new Schema<IAnalyticsEvent>(
  {
    eventType: { type: String, required: true },
    eventCategory: {
      type: String,
      required: true,
      enum: [
        "navigation",
        "engagement",
        "conversion",
        "system",
        "search",
        "listing",
        "auth",
        "chat",
      ],
    },
    timestamp: { type: Date, required: true, default: Date.now },

    // Identity
    visitorId: { type: String, required: true },
    userId: { type: String },
    sessionId: { type: String, required: true },

    // Context
    pageUrl: { type: String },
    pageTitle: { type: String },
    referrerUrl: { type: String },
    referrerExternal: { type: String },

    // Event-specific data (flexible)
    properties: { type: Schema.Types.Mixed, default: {} },

    // Device snapshot (denormalized)
    deviceType: { type: String },
    osName: { type: String },
    browserName: { type: String },
    city: { type: String },
    state: { type: String },
    country: { type: String },
    ipAddress: { type: String },
  },
  { timestamps: false }
);

// Indexes
AnalyticsEventSchema.index({ timestamp: -1 });
AnalyticsEventSchema.index({ userId: 1, timestamp: -1 });
AnalyticsEventSchema.index({ visitorId: 1, timestamp: -1 });
AnalyticsEventSchema.index({ eventType: 1, timestamp: -1 });
AnalyticsEventSchema.index({ sessionId: 1 });
AnalyticsEventSchema.index({ eventCategory: 1, timestamp: -1 });

// TTL: auto-delete events older than 365 days
AnalyticsEventSchema.index(
  { timestamp: 1 },
  { expireAfterSeconds: 365 * 24 * 60 * 60 }
);

export const AnalyticsEvent: Model<IAnalyticsEvent> =
  mongoose.models.AnalyticsEvent ||
  mongoose.model<IAnalyticsEvent>("AnalyticsEvent", AnalyticsEventSchema);
