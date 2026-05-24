import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api-middleware";
import { connectDB } from "@/lib/db";
import { ok, fail, serverError } from "@/lib/api-response";
import { ActivityLog } from "@/models/ActivityLog";
import mongoose, { Schema, Model, Document } from "mongoose";

export const dynamic = "force-dynamic";

// Blocklist model (inline, lightweight)
interface IBlocklistEntry extends Document {
  type: "ip" | "fingerprint";
  value: string;
  reason: string;
  blockedBy: string;
  expiresAt?: Date;
  createdAt: Date;
}

const BlocklistSchema = new Schema<IBlocklistEntry>(
  {
    type: { type: String, enum: ["ip", "fingerprint"], required: true },
    value: { type: String, required: true },
    reason: { type: String, default: "" },
    blockedBy: { type: String, required: true },
    expiresAt: { type: Date },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

BlocklistSchema.index({ type: 1, value: 1 }, { unique: true });
BlocklistSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Blocklist: Model<IBlocklistEntry> =
  mongoose.models.Blocklist ||
  mongoose.model<IBlocklistEntry>("Blocklist", BlocklistSchema);

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type"); // "ip" | "fingerprint" | null (all)

    const filter: any = {};
    if (type === "ip" || type === "fingerprint") filter.type = type;

    const entries = await Blocklist.find(filter)
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    const data = entries.map((e: any) => ({
      id: e._id.toString(),
      type: e.type,
      value: e.value,
      reason: e.reason,
      blockedBy: e.blockedBy,
      expiresAt: e.expiresAt,
      createdAt: e.createdAt,
    }));

    return ok(data);
  } catch (error) {
    return serverError(error, "GET /api/admin/security/blocklist");
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    let body: any;
    try {
      body = await req.json();
    } catch {
      return fail("Invalid JSON body");
    }

    const { type, value, reason, expiresInHours } = body;

    if (!type || !["ip", "fingerprint"].includes(type)) {
      return fail("type must be 'ip' or 'fingerprint'");
    }
    if (!value || typeof value !== "string" || value.trim().length < 3) {
      return fail("value is required");
    }

    await connectDB();

    const entry: any = {
      type,
      value: value.trim(),
      reason: String(reason || "").trim().slice(0, 500),
      blockedBy: (session.user as any).id || (session.user as any).email || "admin",
    };

    if (expiresInHours && Number(expiresInHours) > 0) {
      entry.expiresAt = new Date(Date.now() + Number(expiresInHours) * 60 * 60 * 1000);
    }

    const created = await Blocklist.findOneAndUpdate(
      { type: entry.type, value: entry.value },
      { $set: entry },
      { upsert: true, returnDocument: "after" }
    ).lean();

    ActivityLog.create({
      action: "blocklist_entry_added",
      entity: (created as any)._id.toString(),
      entityName: `${type}: ${value.trim()}`,
      performedBy: (session.user as any).id || "admin",
      performedByName: (session.user as any).name || "Admin",
      targetType: "blocklist",
      targetId: (created as any)._id.toString(),
      details: { type, value: value.trim(), reason: entry.reason, expiresInHours },
      ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
    }).catch((e: Error) => console.error("ActivityLog failed:", e.message));

    return ok({
      id: (created as any)._id.toString(),
      type: (created as any).type,
      value: (created as any).value,
      reason: (created as any).reason,
      blockedBy: (created as any).blockedBy,
      expiresAt: (created as any).expiresAt,
      createdAt: (created as any).createdAt,
    });
  } catch (error) {
    return serverError(error, "POST /api/admin/security/blocklist");
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return fail("id is required");

    await connectDB();
    const entry = await Blocklist.findByIdAndDelete(id);

    ActivityLog.create({
      action: "blocklist_entry_removed",
      entity: id,
      entityName: entry ? `${(entry as any).type}: ${(entry as any).value}` : id,
      performedBy: (session.user as any).id || "admin",
      performedByName: (session.user as any).name || "Admin",
      targetType: "blocklist",
      targetId: id,
      ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
    }).catch((e: Error) => console.error("ActivityLog failed:", e.message));

    return ok({ deleted: true });
  } catch (error) {
    return serverError(error, "DELETE /api/admin/security/blocklist");
  }
}
