import mongoose, { Schema, Document, Model } from "mongoose";

export interface IDailyStats extends Document {
  date: string;

  // User metrics
  totalVisitors: number;
  uniqueVisitors: number;
  newVisitors: number;
  returningVisitors: number;
  totalSignups: number;

  // Session metrics
  totalSessions: number;
  avgSessionDuration: number;
  bounceRate: number;
  engagedSessions: number;

  // Content metrics
  totalPageViews: number;
  totalSearches: number;
  totalListingsCreated: number;
  totalListingsViewed: number;
  totalMessagessSent: number;
  totalPhoneReveals: number;
  totalWhatsappClicks: number;
  totalDealsCompleted: number;

  // Top data
  topPages: Array<{ url: string; views: number }>;
  topSearches: Array<{ query: string; count: number }>;
  topCategories: Array<{ category: string; views: number }>;
  topCities: Array<{ city: string; visitors: number }>;

  // Device breakdown
  deviceBreakdown: { mobile: number; desktop: number; tablet: number };

  // Traffic sources
  trafficSources: Array<{ source: string; visitors: number }>;

  // Errors
  totalErrors: number;
  totalApiErrors: number;

  computedAt: Date;
}

const DailyStatsSchema = new Schema<IDailyStats>(
  {
    date: { type: String, required: true, unique: true },

    // User metrics
    totalVisitors: { type: Number, default: 0 },
    uniqueVisitors: { type: Number, default: 0 },
    newVisitors: { type: Number, default: 0 },
    returningVisitors: { type: Number, default: 0 },
    totalSignups: { type: Number, default: 0 },

    // Session metrics
    totalSessions: { type: Number, default: 0 },
    avgSessionDuration: { type: Number, default: 0 },
    bounceRate: { type: Number, default: 0 },
    engagedSessions: { type: Number, default: 0 },

    // Content metrics
    totalPageViews: { type: Number, default: 0 },
    totalSearches: { type: Number, default: 0 },
    totalListingsCreated: { type: Number, default: 0 },
    totalListingsViewed: { type: Number, default: 0 },
    totalMessagessSent: { type: Number, default: 0 },
    totalPhoneReveals: { type: Number, default: 0 },
    totalWhatsappClicks: { type: Number, default: 0 },
    totalDealsCompleted: { type: Number, default: 0 },

    // Top data
    topPages: {
      type: [{ url: { type: String }, views: { type: Number } }],
      default: [],
    },
    topSearches: {
      type: [{ query: { type: String }, count: { type: Number } }],
      default: [],
    },
    topCategories: {
      type: [{ category: { type: String }, views: { type: Number } }],
      default: [],
    },
    topCities: {
      type: [{ city: { type: String }, visitors: { type: Number } }],
      default: [],
    },

    // Device breakdown
    deviceBreakdown: {
      type: {
        mobile: { type: Number, default: 0 },
        desktop: { type: Number, default: 0 },
        tablet: { type: Number, default: 0 },
      },
      default: { mobile: 0, desktop: 0, tablet: 0 },
    },

    // Traffic sources
    trafficSources: {
      type: [{ source: { type: String }, visitors: { type: Number } }],
      default: [],
    },

    // Errors
    totalErrors: { type: Number, default: 0 },
    totalApiErrors: { type: Number, default: 0 },

    computedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

// Indexes
DailyStatsSchema.index({ date: -1 });

export const DailyStats: Model<IDailyStats> =
  mongoose.models.DailyStats ||
  mongoose.model<IDailyStats>("DailyStats", DailyStatsSchema);
