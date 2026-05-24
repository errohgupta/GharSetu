import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api-middleware";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { Listing } from "@/models/Listing";
import { DeviceLog } from "@/models/DeviceLog";
import { UserVerification } from "@/models/UserVerification";
import { Conversation } from "@/models/Conversation";
import { ActivityLog } from "@/models/ActivityLog";
import { Visitor } from "@/models/Visitor";
import { AnalyticsEvent } from "@/models/AnalyticsEvent";
import { Session } from "@/models/Session";
import { IdentityMerge } from "@/models/IdentityMerge";
import { UserSegment } from "@/models/UserSegment";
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
    const [
      user,
      listings,
      deviceLogs,
      verification,
      conversations,
      activityLogs,
      visitors,
      segment,
      identityMerges,
    ] = await Promise.all([
      User.findById(id).select("-password").lean(),
      Listing.find({ "seller.id": id }).sort({ createdAt: -1 }).lean(),
      DeviceLog.find({ userId: id }).sort({ createdAt: -1 }).limit(200).lean(),
      UserVerification.findOne({ userId: id }).lean(),
      Conversation.find({ participants: id })
        .select("listingId listingTitle participants participantNames lastMessage lastMessageAt messages")
        .sort({ lastMessageAt: -1 })
        .limit(30)
        .lean(),
      ActivityLog.find({
        $or: [{ performedBy: id }, { entityName: { $regex: id } }],
      })
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      Visitor.find({ userId: id }).sort({ lastSeenAt: -1 }).lean(),
      UserSegment.findOne({ userId: id }).lean(),
      IdentityMerge.find({ userId: id }).sort({ mergedAt: -1 }).lean(),
    ]);

    if (!user) {
      return notFound("User not found");
    }

    // Get all visitor IDs linked to this user
    const visitorIds = visitors.map((v: any) => v.visitorId);

    // Fetch sessions and events for all linked visitors
    const [sessions, recentEvents, searchEvents, pageViewEvents] =
      await Promise.all([
        Session.find({
          $or: [
            { userId: id },
            ...(visitorIds.length ? [{ visitorId: { $in: visitorIds } }] : []),
          ],
        })
          .sort({ startedAt: -1 })
          .limit(100)
          .lean(),
        AnalyticsEvent.find({
          $or: [
            { userId: id },
            ...(visitorIds.length ? [{ visitorId: { $in: visitorIds } }] : []),
          ],
        })
          .sort({ timestamp: -1 })
          .limit(200)
          .lean(),
        AnalyticsEvent.find({
          $or: [
            { userId: id },
            ...(visitorIds.length ? [{ visitorId: { $in: visitorIds } }] : []),
          ],
          eventCategory: "search",
        })
          .sort({ timestamp: -1 })
          .limit(20)
          .lean(),
        AnalyticsEvent.find({
          $or: [
            { userId: id },
            ...(visitorIds.length ? [{ visitorId: { $in: visitorIds } }] : []),
          ],
          eventType: "page_view",
        })
          .sort({ timestamp: -1 })
          .limit(30)
          .lean(),
      ]);

    // Aggregate device info from DeviceLogs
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

    // Collect all unique IPs
    const ipSet = new Set<string>();
    for (const log of deviceLogs as any[]) {
      if (log.ipAddress) ipSet.add(log.ipAddress);
    }
    for (const v of visitors as any[]) {
      if (v.ipAddress) ipSet.add(v.ipAddress);
    }

    // Compute category distribution from events
    const categoryViews: Record<string, number> = {};
    for (const evt of recentEvents as any[]) {
      if (evt.properties?.category) {
        const cat = evt.properties.category;
        categoryViews[cat] = (categoryViews[cat] || 0) + 1;
      }
    }

    // Compute total stats
    const totalSessions = sessions.length;
    const totalPageViews = (sessions as any[]).reduce(
      (sum, s) => sum + (s.pageCount || 0),
      0
    );
    const totalSearches = (sessions as any[]).reduce(
      (sum, s) => sum + (s.searchCount || 0),
      0
    );
    const avgSessionDuration =
      totalSessions > 0
        ? Math.round(
            (sessions as any[]).reduce(
              (sum, s) => sum + (s.durationSeconds || 0),
              0
            ) / totalSessions
          )
        : 0;

    // Compute conversations summary
    const conversationsSummary = (conversations as any[]).map((c) => {
      const otherParticipantId = c.participants.find(
        (p: string) => p !== id
      );
      const otherName = c.participantNames
        ? (c.participantNames as any).get?.(otherParticipantId) ||
          (c.participantNames as any)[otherParticipantId] ||
          "Unknown"
        : "Unknown";
      const messageCount = c.messages?.length || 0;
      return {
        id: c._id.toString(),
        listingId: c.listingId,
        listingTitle: c.listingTitle,
        otherParty: otherName,
        otherPartyId: otherParticipantId,
        lastMessage: c.lastMessage,
        lastMessageAt: c.lastMessageAt,
        messageCount,
      };
    });

    // Compute profile completeness
    const completenessFields = [
      (user as any).name,
      (user as any).email,
      (user as any).phone,
      (user as any).avatar,
      (user as any).location?.city,
      (user as any).location?.area,
      (user as any).location?.pincode,
      (user as any).isVerified,
    ];
    const profileCompleteness = Math.round(
      (completenessFields.filter(Boolean).length / completenessFields.length) *
        100
    );

    // Admin notes (activity logs with action "note")
    const adminNotes = (activityLogs as any[]).filter(
      (l) => l.action === "note"
    );

    const formatDoc = (doc: any) => ({
      ...doc,
      id: doc._id.toString(),
      _id: undefined,
    });

    return ok({
      user: formatDoc(user),
      listings: listings.map(formatDoc),
      devices: Array.from(uniqueDevices.values()),
      verification: verification ? formatDoc(verification) : null,
      conversations: conversationsSummary,
      activityLogs: activityLogs.map(formatDoc),
      adminNotes: adminNotes.map(formatDoc),

      // Identity tab
      identity: {
        visitors: visitors.map(formatDoc),
        identityMerges: identityMerges.map(formatDoc),
        ips: Array.from(ipSet),
        profileCompleteness,
        accountFlags: [
          ...(user as any).isBlocked ? ["blocked"] : [],
          ...((user as any).trustScore || 0) < 30 ? ["low_trust"] : [],
          ...(segment as any)?.suspiciousFlags || [],
        ],
      },

      // Activity tab
      activity: {
        totalSessions,
        totalPageViews,
        totalSearches,
        avgSessionDuration,
        categoryViews,
        recentSearches: searchEvents.map((e: any) => ({
          query: e.properties?.query || e.properties?.searchTerm || "",
          timestamp: e.timestamp,
        })),
        recentPages: pageViewEvents.map((e: any) => ({
          url: e.pageUrl,
          title: e.pageTitle,
          timestamp: e.timestamp,
        })),
        engagementScore: (segment as any)?.engagementScore || 0,
      },

      // Segment info
      segment: segment ? formatDoc(segment) : null,

      // Sessions tab
      sessions: sessions.map(formatDoc),

      // Timeline events
      timelineEvents: recentEvents.map(formatDoc),

      // Stats
      stats: {
        totalListings: listings.length,
        activeListings: listings.filter((l: any) => l.status === "active")
          .length,
        pendingListings: listings.filter((l: any) => l.status === "pending")
          .length,
        rejectedListings: listings.filter((l: any) => l.status === "rejected")
          .length,
        soldListings: listings.filter((l: any) => l.status === "sold")
          .length,
        expiredListings: listings.filter((l: any) => l.status === "expired")
          .length,
        totalConversations: conversations.length,
        totalDeviceLogs: deviceLogs.length,
        uniqueIPs: ipSet.size,
      },
    });
  } catch (error) {
    return serverError(error, "GET /api/admin/users/[id]/dossier");
  }
}
