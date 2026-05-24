import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api-middleware";
import { connectDB } from "@/lib/db";
import { ok, fail, serverError } from "@/lib/api-response";
import mongoose, { Schema, Model, Document } from "mongoose";

export const dynamic = "force-dynamic";

// Privacy settings model (inline)
interface IPrivacySettings extends Document {
  key: "global";
  dataRetentionDays: number;
  deviceLogRetentionDays: number;
  analyticsRetentionDays: number;
  ipAnonymization: boolean;
  dpdpChecklist: Record<string, boolean>;
  updatedAt: Date;
}

const PrivacySettingsSchema = new Schema<IPrivacySettings>(
  {
    key: { type: String, default: "global", unique: true },
    dataRetentionDays: { type: Number, default: 365 },
    deviceLogRetentionDays: { type: Number, default: 180 },
    analyticsRetentionDays: { type: Number, default: 90 },
    ipAnonymization: { type: Boolean, default: false },
    dpdpChecklist: {
      type: Schema.Types.Mixed,
      default: {
        consentCollection: false,
        dataMinimization: false,
        purposeLimitation: false,
        storageRestriction: false,
        rightToErasure: false,
        rightToAccess: false,
        dataBreachNotification: false,
        dpoAppointed: false,
        crossBorderCompliance: false,
        childDataProtection: false,
      },
    },
  },
  { timestamps: true }
);

const PrivacySettingsModel: Model<IPrivacySettings> =
  mongoose.models.PrivacySettings ||
  mongoose.model<IPrivacySettings>("PrivacySettings", PrivacySettingsSchema);

// Data request model (export/deletion queues)
interface IDataRequest extends Document {
  userId: string;
  type: "export" | "deletion";
  status: "pending" | "processing" | "completed" | "rejected";
  requestedAt: Date;
  completedAt?: Date;
  processedBy?: string;
}

const DataRequestSchema = new Schema<IDataRequest>(
  {
    userId: { type: String, required: true },
    type: { type: String, enum: ["export", "deletion"], required: true },
    status: { type: String, enum: ["pending", "processing", "completed", "rejected"], default: "pending" },
    requestedAt: { type: Date, default: Date.now },
    completedAt: { type: Date },
    processedBy: { type: String },
  },
  { timestamps: false }
);

DataRequestSchema.index({ type: 1, status: 1 });

const DataRequest: Model<IDataRequest> =
  mongoose.models.DataRequest ||
  mongoose.model<IDataRequest>("DataRequest", DataRequestSchema);

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    // Get privacy settings
    let settings = await PrivacySettingsModel.findOne({ key: "global" }).lean();
    if (!settings) {
      const created = await PrivacySettingsModel.create({ key: "global" });
      settings = created.toObject();
    }

    // Get data request queues
    const [exportQueue, deletionQueue] = await Promise.all([
      DataRequest.find({ type: "export", status: { $in: ["pending", "processing"] } })
        .sort({ requestedAt: -1 })
        .limit(50)
        .lean(),
      DataRequest.find({ type: "deletion", status: { $in: ["pending", "processing"] } })
        .sort({ requestedAt: -1 })
        .limit(50)
        .lean(),
    ]);

    // Consent stats (approximate from analytics events or user records)
    // Using a simple aggregate on User collection presence of location consent
    const { User } = await import("@/models/User");
    const [totalUsers, usersWithLocation] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ "location.latitude": { $exists: true } }),
    ]);

    const s: any = settings;
    return ok({
      settings: {
        dataRetentionDays: s.dataRetentionDays,
        deviceLogRetentionDays: s.deviceLogRetentionDays,
        analyticsRetentionDays: s.analyticsRetentionDays,
        ipAnonymization: s.ipAnonymization,
        dpdpChecklist: s.dpdpChecklist || {},
      },
      consentStats: {
        totalUsers,
        locationConsentGiven: usersWithLocation,
        locationConsentDeclined: totalUsers - usersWithLocation,
      },
      exportQueue: exportQueue.map((r: any) => ({
        id: r._id.toString(),
        userId: r.userId,
        status: r.status,
        requestedAt: r.requestedAt,
      })),
      deletionQueue: deletionQueue.map((r: any) => ({
        id: r._id.toString(),
        userId: r.userId,
        status: r.status,
        requestedAt: r.requestedAt,
      })),
    });
  } catch (error) {
    return serverError(error, "GET /api/admin/settings/privacy");
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    let body: any;
    try {
      body = await req.json();
    } catch {
      return fail("Invalid JSON body");
    }

    await connectDB();

    const allowed: any = {};
    const numFields = ["dataRetentionDays", "deviceLogRetentionDays", "analyticsRetentionDays"];
    const boolFields = ["ipAnonymization"];

    for (const f of numFields) {
      if (body[f] !== undefined) allowed[f] = Math.max(1, Math.min(3650, Number(body[f]) || 90));
    }
    for (const f of boolFields) {
      if (body[f] !== undefined) allowed[f] = Boolean(body[f]);
    }
    if (body.dpdpChecklist && typeof body.dpdpChecklist === "object") {
      allowed.dpdpChecklist = body.dpdpChecklist;
    }

    const updated = await PrivacySettingsModel.findOneAndUpdate(
      { key: "global" },
      { $set: allowed },
      { returnDocument: "after", upsert: true }
    ).lean();

    const { ActivityLog } = await import("@/models/ActivityLog");
    ActivityLog.create({
      action: "privacy_settings_updated",
      entity: "global",
      entityName: "Privacy Settings",
      performedBy: (session as any).user?.id || "admin",
      performedByName: (session as any).user?.name || "Admin",
      targetType: "settings",
      targetId: "privacy",
      details: { changedFields: Object.keys(allowed) },
      ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
    }).catch((e: Error) => console.error("ActivityLog failed:", e.message));

    const s: any = updated;
    return ok({
      dataRetentionDays: s.dataRetentionDays,
      deviceLogRetentionDays: s.deviceLogRetentionDays,
      analyticsRetentionDays: s.analyticsRetentionDays,
      ipAnonymization: s.ipAnonymization,
      dpdpChecklist: s.dpdpChecklist || {},
    });
  } catch (error) {
    return serverError(error, "PUT /api/admin/settings/privacy");
  }
}
