import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api-middleware";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { Listing } from "@/models/Listing";
import { DeviceLog } from "@/models/DeviceLog";
import { UserVerification } from "@/models/UserVerification";
import { Conversation } from "@/models/Conversation";
import { ActivityLog } from "@/models/ActivityLog";
import { ok, notFound, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    const { id } = await params;
    await connectDB();

    // Fetch everything in parallel
    const [user, listings, deviceLogs, verification, conversations, activityLogs] =
      await Promise.all([
        User.findById(id).select("-password").lean(),
        Listing.find({ "seller.id": id }).sort({ createdAt: -1 }).lean(),
        DeviceLog.find({ userId: id })
          .sort({ createdAt: -1 })
          .limit(100)
          .lean(),
        UserVerification.findOne({ userId: id }).lean(),
        Conversation.find({ participants: id })
          .select("listingTitle participants lastMessage lastMessageAt")
          .sort({ lastMessageAt: -1 })
          .limit(20)
          .lean(),
        ActivityLog.find({ performedBy: id })
          .sort({ createdAt: -1 })
          .limit(50)
          .lean(),
      ]);

    if (!user) {
      return notFound("User not found");
    }

    // Aggregate device info
    const uniqueDevices = new Map<string, any>();
    for (const log of deviceLogs as any[]) {
      const key = log.fingerprint || `${log.userAgent}-${log.ipAddress}`;
      if (!uniqueDevices.has(key)) {
        uniqueDevices.set(key, {
          browserName: log.browserName,
          browserVersion: log.browserVersion,
          osName: log.osName,
          osVersion: log.osVersion,
          deviceType: log.deviceType,
          deviceVendor: log.deviceVendor,
          ipAddress: log.ipAddress,
          ipCity: log.ipCity,
          firstSeen: log.createdAt,
          lastSeen: log.createdAt,
          sessions: 1,
        });
      } else {
        const d = uniqueDevices.get(key);
        d.sessions++;
        if (new Date(log.createdAt) > new Date(d.lastSeen))
          d.lastSeen = log.createdAt;
        if (new Date(log.createdAt) < new Date(d.firstSeen))
          d.firstSeen = log.createdAt;
      }
    }

    const formatDoc = (doc: any) => ({
      ...doc,
      id: doc._id.toString(),
      _id: undefined,
    });

    return ok({
      user: formatDoc(user),
      listings: listings.map(formatDoc),
      deviceLogs: (deviceLogs as any[]).slice(0, 50).map(formatDoc),
      devices: Array.from(uniqueDevices.values()),
      verification: verification ? formatDoc(verification) : null,
      conversations: conversations.map(formatDoc),
      activityLogs: activityLogs.map(formatDoc),
      stats: {
        totalListings: listings.length,
        activeListings: listings.filter((l: any) => l.status === "active")
          .length,
        pendingListings: listings.filter((l: any) => l.status === "pending")
          .length,
        rejectedListings: listings.filter((l: any) => l.status === "rejected")
          .length,
        soldListings: listings.filter((l: any) => l.status === "sold").length,
        totalConversations: conversations.length,
        totalDeviceLogs: deviceLogs.length,
        uniqueIPs: new Set((deviceLogs as any[]).map((l) => l.ipAddress))
          .size,
      },
    });
  } catch (error) {
    return serverError(error, "GET /api/admin/users/[id]/full");
  }
}
