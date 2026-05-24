import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUserSegment extends Document {
  userId: string;
  segments: string[];

  // Engagement score
  engagementScore: number;

  // Behavior patterns
  primaryCategory?: string;
  avgSessionDuration: number;
  sessionsLast30Days: number;
  listingsCreatedTotal: number;
  listingsViewedLast30Days: number;
  searchesLast30Days: number;
  messagesLast30Days: number;

  // Lifecycle
  daysSinceSignup: number;
  daysSinceLastActive: number;
  churnRisk: "low" | "medium" | "high";

  // Fraud signals
  fraudScore: number;
  suspiciousFlags: string[];

  lastComputedAt: Date;
}

const UserSegmentSchema = new Schema<IUserSegment>(
  {
    userId: { type: String, required: true, unique: true },
    segments: { type: [String], default: [] },

    // Engagement score
    engagementScore: { type: Number, default: 0, min: 0, max: 100 },

    // Behavior patterns
    primaryCategory: { type: String },
    avgSessionDuration: { type: Number, default: 0 },
    sessionsLast30Days: { type: Number, default: 0 },
    listingsCreatedTotal: { type: Number, default: 0 },
    listingsViewedLast30Days: { type: Number, default: 0 },
    searchesLast30Days: { type: Number, default: 0 },
    messagesLast30Days: { type: Number, default: 0 },

    // Lifecycle
    daysSinceSignup: { type: Number, default: 0 },
    daysSinceLastActive: { type: Number, default: 0 },
    churnRisk: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "low",
    },

    // Fraud signals
    fraudScore: { type: Number, default: 0, min: 0, max: 100 },
    suspiciousFlags: { type: [String], default: [] },

    lastComputedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

// Indexes
UserSegmentSchema.index({ segments: 1 });
UserSegmentSchema.index({ engagementScore: -1 });
UserSegmentSchema.index({ churnRisk: 1 });
UserSegmentSchema.index({ fraudScore: -1 });
UserSegmentSchema.index({ lastComputedAt: 1 });

export const UserSegment: Model<IUserSegment> =
  mongoose.models.UserSegment ||
  mongoose.model<IUserSegment>("UserSegment", UserSegmentSchema);
