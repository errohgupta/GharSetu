import mongoose, { Schema, Document, Model } from "mongoose";

export interface IHourlyStats extends Document {
  date: string;
  hour: number;

  visitors: number;
  sessions: number;
  pageViews: number;
  signups: number;
  listingsCreated: number;
  searches: number;
  messages: number;
  errorCount: number;

  avgResponseTime: number;

  computedAt: Date;
}

const HourlyStatsSchema = new Schema<IHourlyStats>(
  {
    date: { type: String, required: true },
    hour: { type: Number, required: true, min: 0, max: 23 },

    visitors: { type: Number, default: 0 },
    sessions: { type: Number, default: 0 },
    pageViews: { type: Number, default: 0 },
    signups: { type: Number, default: 0 },
    listingsCreated: { type: Number, default: 0 },
    searches: { type: Number, default: 0 },
    messages: { type: Number, default: 0 },
    errorCount: { type: Number, default: 0 },

    avgResponseTime: { type: Number, default: 0 },

    computedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

// Indexes
HourlyStatsSchema.index({ date: 1, hour: 1 }, { unique: true });
HourlyStatsSchema.index({ date: -1 });

// TTL: auto-delete hourly stats older than 90 days
HourlyStatsSchema.index(
  { computedAt: 1 },
  { expireAfterSeconds: 90 * 24 * 60 * 60 }
);

export const HourlyStats: Model<IHourlyStats> =
  mongoose.models.HourlyStats ||
  mongoose.model<IHourlyStats>("HourlyStats", HourlyStatsSchema);
