import mongoose, { Schema, Document, Model } from "mongoose";

export interface IVisitor extends Document {
  visitorId: string;
  userId?: string;
  deviceFingerprint?: string;
  firstSeenAt: Date;
  lastSeenAt: Date;

  // First touch attribution
  firstReferrer?: string;
  firstUtmSource?: string;
  firstUtmMedium?: string;
  firstUtmCampaign?: string;
  firstUtmTerm?: string;
  firstUtmContent?: string;

  // Device snapshot (from first visit)
  deviceType?: string;
  osName?: string;
  browserName?: string;

  // Network
  ipAddress?: string;
  city?: string;
  state?: string;
  country?: string;

  // Identity resolution
  mergedInto?: string;
  mergeReason?: string;

  // Aggregate stats
  totalSessions: number;
  totalPageViews: number;
  totalEvents: number;

  // Consent
  consentGiven: boolean;
  consentTimestamp?: Date;
}

const VisitorSchema = new Schema<IVisitor>(
  {
    visitorId: { type: String, required: true, unique: true },
    userId: { type: String },
    deviceFingerprint: { type: String },
    firstSeenAt: { type: Date, default: Date.now },
    lastSeenAt: { type: Date, default: Date.now },

    // First touch attribution
    firstReferrer: { type: String },
    firstUtmSource: { type: String },
    firstUtmMedium: { type: String },
    firstUtmCampaign: { type: String },
    firstUtmTerm: { type: String },
    firstUtmContent: { type: String },

    // Device snapshot (from first visit)
    deviceType: { type: String },
    osName: { type: String },
    browserName: { type: String },

    // Network
    ipAddress: { type: String },
    city: { type: String },
    state: { type: String },
    country: { type: String },

    // Identity resolution
    mergedInto: { type: String },
    mergeReason: { type: String },

    // Aggregate stats
    totalSessions: { type: Number, default: 0 },
    totalPageViews: { type: Number, default: 0 },
    totalEvents: { type: Number, default: 0 },

    // Consent
    consentGiven: { type: Boolean, default: false },
    consentTimestamp: { type: Date },
  },
  { timestamps: false }
);

// Indexes
VisitorSchema.index({ userId: 1 });
VisitorSchema.index({ deviceFingerprint: 1 });
VisitorSchema.index({ ipAddress: 1 });
VisitorSchema.index({ lastSeenAt: -1 });
VisitorSchema.index({ mergedInto: 1 });

export const Visitor: Model<IVisitor> =
  mongoose.models.Visitor ||
  mongoose.model<IVisitor>("Visitor", VisitorSchema);
