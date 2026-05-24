import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api-middleware";
import { connectDB } from "@/lib/db";
import { DeviceLog } from "@/models/DeviceLog";
import { ok, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const alerts: any[] = [];

    // 1. Failed login attempts (grouped by IP)
    const failedLogins = await DeviceLog.aggregate([
      {
        $match: {
          action: "login_failed",
          createdAt: { $gte: last24h },
        },
      },
      {
        $group: {
          _id: { ipAddress: "$ipAddress", userId: "$userId" },
          count: { $sum: 1 },
          lastAttempt: { $max: "$createdAt" },
        },
      },
      { $match: { count: { $gte: 3 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    for (const fl of failedLogins) {
      alerts.push({
        id: `fl-${fl._id.ipAddress}-${fl._id.userId}`,
        type: "failed_login",
        message: `${fl.count} failed login attempts from IP ${fl._id.ipAddress}`,
        userId: fl._id.userId,
        ipAddress: fl._id.ipAddress,
        severity: fl.count >= 10 ? "high" : fl.count >= 5 ? "medium" : "low",
        createdAt: fl.lastAttempt,
      });
    }

    // 2. Multiple accounts from same IP (last 7 days)
    const last7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const multiAccountIPs = await DeviceLog.aggregate([
      {
        $match: {
          action: "register",
          createdAt: { $gte: last7d },
        },
      },
      {
        $group: {
          _id: "$ipAddress",
          userIds: { $addToSet: "$userId" },
          count: { $sum: 1 },
          lastSeen: { $max: "$createdAt" },
        },
      },
      { $match: { count: { $gte: 3 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]);

    for (const ma of multiAccountIPs) {
      alerts.push({
        id: `ma-${ma._id}`,
        type: "suspicious_ip",
        message: `${ma.count} accounts registered from IP ${ma._id}`,
        ipAddress: ma._id,
        severity: ma.count >= 5 ? "high" : "medium",
        createdAt: ma.lastSeen,
      });
    }

    // 3. Bulk listing creation (same user, many listings in 24h)
    const bulkListings = await DeviceLog.aggregate([
      {
        $match: {
          action: "listing_create",
          createdAt: { $gte: last24h },
        },
      },
      {
        $group: {
          _id: "$userId",
          count: { $sum: 1 },
          lastCreated: { $max: "$createdAt" },
        },
      },
      { $match: { count: { $gte: 5 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]);

    for (const bl of bulkListings) {
      alerts.push({
        id: `bl-${bl._id}`,
        type: "bulk_listing",
        message: `${bl.count} listings created in 24h by user`,
        userId: bl._id,
        severity: bl.count >= 10 ? "high" : "medium",
        createdAt: bl.lastCreated,
      });
    }

    // Sort all alerts by severity (high first) then time
    const severityOrder: Record<string, number> = { high: 0, medium: 1, low: 2 };
    alerts.sort(
      (a, b) =>
        severityOrder[a.severity] - severityOrder[b.severity] ||
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return ok(alerts);
  } catch (error) {
    return serverError(error, "GET /api/admin/dashboard/alerts");
  }
}
