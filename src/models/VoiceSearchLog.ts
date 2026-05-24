import mongoose from "mongoose";

export interface IVoiceSearchLog {
  userId?: string;
  sessionId?: string;
  transcript: string;
  alternatives: string[];
  confidence: number;
  languageRequested: string;
  languageDetected?: string;
  duration: number;
  status: "success" | "error" | "timeout" | "cancelled" | "no_speech" | "denied";
  errorType?: string;
  errorMessage?: string;
  searchExecuted: boolean;
  searchResultCount?: number;
  resultClicked: boolean;
  searchPage: string;
  device: {
    type?: string;
    os?: string;
    browser?: string;
    browserVersion?: string;
  };
  ipAddress?: string;
  location?: {
    latitude?: number;
    longitude?: number;
    city?: string;
  };
  createdAt: Date;
}

const VoiceSearchLogSchema = new mongoose.Schema<IVoiceSearchLog>(
  {
    userId: { type: String, index: true },
    sessionId: { type: String },
    transcript: { type: String, default: "" },
    alternatives: [{ type: String }],
    confidence: { type: Number, default: 0 },
    languageRequested: { type: String },
    languageDetected: { type: String },
    duration: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["success", "error", "timeout", "cancelled", "no_speech", "denied"],
      required: true,
      index: true,
    },
    errorType: { type: String },
    errorMessage: { type: String },
    searchExecuted: { type: Boolean, default: false },
    searchResultCount: { type: Number },
    resultClicked: { type: Boolean, default: false },
    searchPage: { type: String },
    device: {
      type: { type: String },
      os: { type: String },
      browser: { type: String },
      browserVersion: { type: String },
    },
    ipAddress: { type: String },
    location: {
      latitude: { type: Number },
      longitude: { type: Number },
      city: { type: String },
    },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

VoiceSearchLogSchema.index({ createdAt: -1 });
VoiceSearchLogSchema.index({ status: 1, createdAt: -1 });
VoiceSearchLogSchema.index({ userId: 1, createdAt: -1 });
VoiceSearchLogSchema.index({ transcript: "text" });
// TTL: keep voice logs for 6 months
VoiceSearchLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 180 * 24 * 60 * 60 });

export const VoiceSearchLog: mongoose.Model<IVoiceSearchLog> =
  mongoose.models.VoiceSearchLog ||
  mongoose.model<IVoiceSearchLog>("VoiceSearchLog", VoiceSearchLogSchema);
