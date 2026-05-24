import mongoose, { Schema, Document, Model } from "mongoose";

export interface IReport extends Document {
  listingId: string;
  listingTitle: string;
  reporterId: string;
  reporterName: string;
  reason: string;
  details: string;
  status: "pending" | "reviewed" | "dismissed";
  createdAt: Date;
  updatedAt: Date;
}

const ReportSchema = new Schema<IReport>(
  {
    listingId: { type: String, required: true },
    listingTitle: { type: String, required: true },
    reporterId: { type: String, required: true },
    reporterName: { type: String, required: true },
    reason: { type: String, required: true, trim: true },
    details: { type: String, default: "", trim: true },
    status: { type: String, enum: ["pending", "reviewed", "dismissed"], default: "pending" },
  },
  { timestamps: true }
);

ReportSchema.index({ listingId: 1 });
ReportSchema.index({ reporterId: 1 });
ReportSchema.index({ status: 1 });
// Prevent duplicate reports from same user on same listing
ReportSchema.index({ listingId: 1, reporterId: 1 }, { unique: true });

export const Report: Model<IReport> =
  mongoose.models.Report || mongoose.model<IReport>("Report", ReportSchema);
