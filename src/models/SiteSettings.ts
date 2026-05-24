import mongoose, { Schema, Document, Model } from "mongoose";

export interface ISiteSettings extends Document {
  key: "global";
  siteName: string;
  siteDescription: string;
  contactEmail: string;
  contactPhone: string;
  serviceCity: string;
  maxImagesPerListing: number;
  highValueThreshold: number;
  requireApprovalNewUsers: boolean;
  autoApproveVerifiedUsers: boolean;
  requireVerificationHighValue: boolean;
  enableDeviceLogging: boolean;
  enableGeolocation: boolean;
  enableVerification: boolean;
  // Feature flags
  enableAnalyticsTracking: boolean;
  enableVoiceSearch: boolean;
  enableStories: boolean;
  // Content moderation
  blockedWords: string[];
  // Maintenance mode
  maintenanceMode: boolean;
  maintenanceMessage: string;
  // Rate limits (req/min)
  rateLimitSearch: number;
  rateLimitAuth: number;
  rateLimitAnalytics: number;
  updatedAt: Date;
}

const SiteSettingsSchema = new Schema<ISiteSettings>(
  {
    key: { type: String, default: "global", unique: true },
    siteName: { type: String, default: "GharSetu" },
    siteDescription: { type: String, default: "India's Next-Gen Classifieds Marketplace" },
    contactEmail: { type: String, default: "support@gharsetu.com" },
    contactPhone: { type: String, default: "+91 98765 43210" },
    serviceCity: { type: String, default: "Jaipur" },
    maxImagesPerListing: { type: Number, default: 10 },
    highValueThreshold: { type: Number, default: 50000 },
    requireApprovalNewUsers: { type: Boolean, default: true },
    autoApproveVerifiedUsers: { type: Boolean, default: true },
    requireVerificationHighValue: { type: Boolean, default: true },
    enableDeviceLogging: { type: Boolean, default: true },
    enableGeolocation: { type: Boolean, default: true },
    enableVerification: { type: Boolean, default: true },
    // Feature flags
    enableAnalyticsTracking: { type: Boolean, default: true },
    enableVoiceSearch: { type: Boolean, default: true },
    enableStories: { type: Boolean, default: true },
    // Content moderation
    blockedWords: { type: [String], default: [] },
    // Maintenance mode
    maintenanceMode: { type: Boolean, default: false },
    maintenanceMessage: { type: String, default: "We are performing scheduled maintenance. Please check back soon." },
    // Rate limits
    rateLimitSearch: { type: Number, default: 60 },
    rateLimitAuth: { type: Number, default: 10 },
    rateLimitAnalytics: { type: Number, default: 100 },
  },
  { timestamps: true }
);

export const SiteSettings: Model<ISiteSettings> =
  mongoose.models.SiteSettings || mongoose.model<ISiteSettings>("SiteSettings", SiteSettingsSchema);
