import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api-middleware";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { ok, fail, serverError } from "@/lib/api-response";
import { ActivityLog } from "@/models/ActivityLog";
import bcrypt from "bcryptjs";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const admins = await User.find({ role: "admin" })
      .select("name email phone avatar role isBlocked lastLoginAt loginCount createdAt")
      .sort({ createdAt: 1 })
      .lean();

    const data = admins.map((a: any) => ({
      id: a._id.toString(),
      name: a.name,
      email: a.email,
      phone: a.phone,
      avatar: a.avatar,
      role: "admin",
      isBlocked: a.isBlocked || false,
      lastLoginAt: a.lastLoginAt,
      loginCount: a.loginCount || 0,
      createdAt: a.createdAt,
    }));

    return ok(data);
  } catch (error) {
    return serverError(error, "GET /api/admin/settings/accounts");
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

    const { email, name, phone } = body;
    if (!email || !name) return fail("Email and name are required");

    await connectDB();

    const existing = await User.findOne({ email: email.toLowerCase().trim() }).lean();
    if (existing) return fail("A user with this email already exists");

    // Generate a temporary password
    const tempPassword = `GharSetu_${Math.random().toString(36).slice(2, 10)}`;
    const hashed = await bcrypt.hash(tempPassword, 12);

    const newAdmin = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone?.trim() || "",
      password: hashed,
      role: "admin",
      isVerified: true,
    });

    ActivityLog.create({
      action: "admin_account_created",
      entity: newAdmin._id.toString(),
      entityName: newAdmin.name,
      performedBy: (session as any).user?.id || "admin",
      performedByName: (session as any).user?.name || "Admin",
      targetType: "user",
      targetId: newAdmin._id.toString(),
      details: { email: newAdmin.email, role: "admin" },
      ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
    }).catch((e: Error) => console.error("ActivityLog failed:", e.message));

    return ok({
      id: newAdmin._id.toString(),
      name: newAdmin.name,
      email: newAdmin.email,
      tempPassword,
      message: "Admin account created. Share the temporary password securely.",
    });
  } catch (error) {
    return serverError(error, "POST /api/admin/settings/accounts");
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

    const { id, action } = body;
    if (!id) return fail("Admin id is required");

    await connectDB();

    if (action === "deactivate") {
      await User.updateOne({ _id: id, role: "admin" }, { $set: { isBlocked: true, blockedAt: new Date(), blockedReason: "Deactivated by admin" } });
    } else if (action === "reactivate") {
      await User.updateOne({ _id: id, role: "admin" }, { $set: { isBlocked: false }, $unset: { blockedAt: 1, blockedReason: 1 } });
    } else if (action === "demote") {
      await User.updateOne({ _id: id }, { $set: { role: "user" } });
    } else {
      return fail("Invalid action");
    }

    ActivityLog.create({
      action: `admin_account_${action}`,
      entity: id,
      entityName: id,
      performedBy: (session as any).user?.id || "admin",
      performedByName: (session as any).user?.name || "Admin",
      targetType: "user",
      targetId: id,
      details: { action },
      ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
    }).catch((e: Error) => console.error("ActivityLog failed:", e.message));

    return ok({ id, action, success: true });
  } catch (error) {
    return serverError(error, "PUT /api/admin/settings/accounts");
  }
}
