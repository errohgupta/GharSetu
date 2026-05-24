import mongoose, { Schema, Document, Model } from "mongoose";

export interface IActivityLog extends Document {
  action: string;
  entity: string;
  entityName: string;
  details: string | Record<string, unknown>;
  performedBy: string;
  performedByName?: string;
  targetType?: string;
  targetId?: string;
  ip?: string;
  createdAt: Date;
}

const ActivityLogSchema = new Schema<IActivityLog>(
  {
    action: { type: String, required: true, index: true },
    entity: { type: String, required: true },
    entityName: { type: String, required: true },
    details: { type: Schema.Types.Mixed, default: "" },
    performedBy: { type: String, required: true, index: true },
    performedByName: { type: String },
    targetType: { type: String, index: true },
    targetId: { type: String },
    ip: { type: String },
  },
  { timestamps: true }
);

ActivityLogSchema.index({ createdAt: -1 });
ActivityLogSchema.index({ entity: 1, action: 1 });
ActivityLogSchema.index({ action: 1, createdAt: -1 });
ActivityLogSchema.index({ performedBy: 1, createdAt: -1 });
ActivityLogSchema.index({ targetType: 1, targetId: 1 });

export const ActivityLog: Model<IActivityLog> =
  mongoose.models.ActivityLog || mongoose.model<IActivityLog>("ActivityLog", ActivityLogSchema);
