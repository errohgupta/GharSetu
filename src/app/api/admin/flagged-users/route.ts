import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api-middleware";
import { connectDB } from "@/lib/db";
import { UserSegment } from "@/models/UserSegment";
import { User } from "@/models/User";
import { ok, fail, serverError } from "@/lib/api-response";
import { ActivityLog } from "@/models/ActivityLog";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const { searchParams } = new URL(req.url);
    const minScore = parseInt(searchParams.get("minScore") || "20");
    const maxScore = parseInt(searchParams.get("maxScore") || "100");
    const flagType = searchParams.get("flagType");
    const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 200);
    const page = Math.max(parseInt(searchParams.get("page") || "1"), 1);
    const skip = (page - 1) * limit;

    const filter: any = {
      fraudScore: { $gte: minScore, $lte: maxScore },
    };

    if (flagType) {
      filter.suspiciousFlags = flagType;
    }

    const [segments, total] = await Promise.all([
      UserSegment.find(filter)
        .sort({ fraudScore: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      UserSegment.countDocuments(filter),
    ]);

    // Resolve user info
    const userIds = segments.map((s: any) => s.userId);
    const users = await User.find({ _id: { $in: userIds } })
      .select("name email phone avatar isBlocked lastLoginAt isVerified verificationStatus")
      .lean();

    const userMap = new Map<string, any>();
    for (const u of users) {
      userMap.set(u._id.toString(), u);
    }

    const data = segments.map((seg: any) => {
      const user = userMap.get(seg.userId) || {};
      return {
        userId: seg.userId,
        userName: user.name || "Unknown",
        userEmail: user.email || "",
        userPhone: user.phone || "",
        userAvatar: user.avatar || "",
        isBlocked: user.isBlocked || false,
        isVerified: user.isVerified || false,
        lastLoginAt: user.lastLoginAt,
        fraudScore: seg.fraudScore,
        suspiciousFlags: seg.suspiciousFlags || [],
        segments: seg.segments || [],
        engagementScore: seg.engagementScore,
        daysSinceLastActive: seg.daysSinceLastActive,
        lastComputedAt: seg.lastComputedAt,
      };
    });

    return ok({ flaggedUsers: data, total, page, limit });
  } catch (error) {
    return serverError(error, "GET /api/admin/flagged-users");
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

    const { userId, action } = body;
    if (!userId) return fail("userId is required");
    if (!["suspend", "ban", "clear_flags", "unblock"].includes(action)) {
      return fail("Invalid action");
    }

    await connectDB();

    if (action === "suspend" || action === "ban") {
      await User.updateOne(
        { _id: userId },
        {
          $set: {
            isBlocked: true,
            blockedAt: new Date(),
            blockedReason: action === "ban" ? "Banned by admin (fraud)" : "Suspended by admin (investigation)",
          },
        }
      );
    } else if (action === "unblock") {
      await User.updateOne(
        { _id: userId },
        {
          $set: { isBlocked: false },
          $unset: { blockedAt: 1, blockedReason: 1 },
        }
      );
    } else if (action === "clear_flags") {
      await UserSegment.updateOne(
        { userId },
        {
          $set: { fraudScore: 0, suspiciousFlags: [] },
        }
      );
    }

    ActivityLog.create({
      action: `flagged_user_${action}`,
      entity: userId,
      entityName: userId,
      performedBy: (session as any).user?.id || "admin",
      performedByName: (session as any).user?.name || "Admin",
      targetType: "user",
      targetId: userId,
      details: { action },
      ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
    }).catch((e: Error) => console.error("ActivityLog failed:", e.message));

    return ok({ userId, action, success: true });
  } catch (error) {
    return serverError(error, "PUT /api/admin/flagged-users");
  }
}
