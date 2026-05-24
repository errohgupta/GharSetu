import mongoose, { Schema, Document, Model } from "mongoose";

export interface IIdentityMerge extends Document {
  userId: string;
  fromVisitorId: string;
  toVisitorId: string;
  mergeReason: string;
  confidence: number;
  mergedAt: Date;
  mergedBy?: string;
}

const IdentityMergeSchema = new Schema<IIdentityMerge>(
  {
    userId: { type: String, required: true },
    fromVisitorId: { type: String, required: true },
    toVisitorId: { type: String, required: true },
    mergeReason: {
      type: String,
      required: true,
      enum: [
        "same_fingerprint",
        "same_ip_device",
        "same_phone",
        "same_email",
        "manual",
      ],
    },
    confidence: { type: Number, required: true, min: 0, max: 1 },
    mergedAt: { type: Date, required: true, default: Date.now },
    mergedBy: { type: String },
  },
  { timestamps: false }
);

// Indexes
IdentityMergeSchema.index({ userId: 1 });
IdentityMergeSchema.index({ fromVisitorId: 1 });
IdentityMergeSchema.index({ toVisitorId: 1 });
IdentityMergeSchema.index({ mergedAt: -1 });

export const IdentityMerge: Model<IIdentityMerge> =
  mongoose.models.IdentityMerge ||
  mongoose.model<IIdentityMerge>("IdentityMerge", IdentityMergeSchema);
