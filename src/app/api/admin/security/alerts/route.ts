import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api-middleware";
import { connectDB } from "@/lib/db";
import { DeviceLog } from "@/models/DeviceLog";
import { User } from "@/models/User";
import { ok, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const last1h = new Date(Date.now() - 60 * 60 * 1000);
    const last7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const alerts: any[] = [];

    // 1. Failed login attempts (last 24h)
    const failedLogins = await DeviceLog.find({
      action: "login_failed",
      createdAt: { $gte: last24h },
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const failedLoginEntries = failedLogins.map((log: any) => ({
      id: log._id.toString(),
      ipAddress: log.ipAddress,
      userId: log.userId,
      browserName: log.browserName,
      osName: log.osName,
      deviceType: log.deviceType,
      ipCity: log.ipCity || log.geoCity,
      createdAt: log.createdAt,
    }));

    // 2. Multi-account IPs (3+ registrations from same IP in last 7 days)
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
      { $limit: 20 },
    ]);

    // Resolve user names for multi-account IPs
    const allUserIds = multiAccountIPs.flatMap((m: any) => m.userIds);
    const usersMap = new Map<string, string>();
    if (allUserIds.length > 0) {
      const users = await User.find({ _id: { $in: allUserIds } })
        .select("name email")
        .lean();
      for (const u of users) {
        usersMap.set(u._id.toString(), `${u.name} (${u.email})`);
      }
    }

    const multiAccountEntries = multiAccountIPs.map((ma: any) => ({
      ip: ma._id,
      accountCount: ma.userIds.length,
      accounts: ma.userIds.map((uid: string) => ({
        userId: uid,
        display: usersMap.get(uid) || uid.slice(0, 12),
      })),
      lastSeen: ma.lastSeen,
    }));

    // 3. Brute force detection (>5 failed logins from same IP in 1 hour)
    const bruteForceIPs = await DeviceLog.aggregate([
      {
        $match: {
          action: "login_failed",
          createdAt: { $gte: last1h },
        },
      },
      {
        $group: {
          _id: "$ipAddress",
          count: { $sum: 1 },
          emails: { $addToSet: "$userId" },
          lastAttempt: { $max: "$createdAt" },
        },
      },
      { $match: { count: { $gte: 5 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    const bruteForceEntries = bruteForceIPs.map((bf: any) => ({
      ip: bf._id,
      attempts: bf.count,
      targetEmails: bf.emails,
      lastAttempt: bf.lastAttempt,
      severity: bf.count >= 20 ? "critical" : bf.count >= 10 ? "high" : "medium",
    }));

    // 4. Suspicious activity (rapid-fire actions, device switching)
    const suspiciousActivity: any[] = [];

    // Rapid-fire listing creation (5+ in 1 hour)
    const rapidListings = await DeviceLog.aggregate([
      {
        $match: {
          action: "listing_create",
          createdAt: { $gte: last1h },
        },
      },
      {
        $group: {
          _id: "$userId",
          count: { $sum: 1 },
          ips: { $addToSet: "$ipAddress" },
          lastAction: { $max: "$createdAt" },
        },
      },
      { $match: { count: { $gte: 5 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    for (const rl of rapidListings) {
      suspiciousActivity.push({
        type: "rapid_listing",
        message: `${rl.count} listings created in 1 hour`,
        userId: rl._id,
        ips: rl.ips,
        createdAt: rl.lastAction,
        severity: rl.count >= 10 ? "high" : "medium",
      });
    }

    // Device switching (3+ different fingerprints for same user in 24h)
    const deviceSwitching = await DeviceLog.aggregate([
      {
        $match: {
          action: { $in: ["login", "listing_create", "message_send"] },
          createdAt: { $gte: last24h },
          fingerprint: { $exists: true, $ne: null },
        },
      },
      {
        $group: {
          _id: "$userId",
          fingerprints: { $addToSet: "$fingerprint" },
          devices: { $addToSet: "$deviceType" },
          lastAction: { $max: "$createdAt" },
        },
      },
      {
        $project: {
          fingerprintCount: { $size: "$fingerprints" },
          devices: 1,
          lastAction: 1,
        },
      },
      { $match: { fingerprintCount: { $gte: 3 } } },
      { $sort: { fingerprintCount: -1 } },
      { $limit: 10 },
    ]);

    for (const ds of deviceSwitching) {
      suspiciousActivity.push({
        type: "device_switching",
        message: `${ds.fingerprintCount} different devices used in 24h`,
        userId: ds._id,
        devices: ds.devices,
        createdAt: ds.lastAction,
        severity: ds.fingerprintCount >= 5 ? "high" : "medium",
      });
    }

    // Summary counts
    const blockedUsers = await User.countDocuments({ isBlocked: true });
    const totalFailedLogins24h = failedLogins.length;
    const suspiciousIPCount = multiAccountEntries.length;

    return ok({
      summary: {
        failedLogins24h: totalFailedLogins24h,
        suspiciousIPs: suspiciousIPCount,
        blockedUsers,
        bruteForceActive: bruteForceEntries.length,
        fraudFlags: suspiciousActivity.length,
      },
      failedLogins: failedLoginEntries,
      multiAccountIPs: multiAccountEntries,
      bruteForce: bruteForceEntries,
      suspiciousActivity,
    });
  } catch (error) {
    return serverError(error, "GET /api/admin/security/alerts");
  }
}
