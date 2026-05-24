import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { Listing } from "@/models/Listing";
import { Conversation } from "@/models/Conversation";
import { Notification } from "@/models/Notification";
import { AnalyticsEvent } from "@/models/AnalyticsEvent";
import { Session } from "@/models/Session";
import { Visitor } from "@/models/Visitor";
import { DeviceLog } from "@/models/DeviceLog";
import { SupportTicket } from "@/models/SupportTicket";
import { Report } from "@/models/Report";
import { VoiceSearchLog } from "@/models/VoiceSearchLog";
import { ActivityLog } from "@/models/ActivityLog";
import { requireAuth } from "@/lib/api-middleware";
import { fail, unauthorized, forbidden, notFound, rateLimited, serverError } from "@/lib/api-response";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { isValidObjectId } from "@/lib/validate-id";
import { logger } from "@/lib/logger";

// 1 export per user per 24 hours
const RL_DATA_EXPORT = { id: "data-export", limit: 1, windowSeconds: 86400 };

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!isValidObjectId(params.id)) return fail("Invalid user ID");

    const session = await requireAuth();
    if (session instanceof Response) return session;

    const isAdmin = (session.user as any).role === "admin";
    const isSelf = session.user.id === params.id;
    if (!isAdmin && !isSelf) return forbidden();

    // Rate limit per requesting user
    const rl = rateLimit(RL_DATA_EXPORT, session.user.id!);
    if (!rl.allowed) return rateLimited(rateLimitHeaders(rl));

    await connectDB();

    // Verify the target user exists
    const user = await User.findById(params.id).select("-password").lean();
    if (!user) return notFound("User not found");

    const userId = params.id;
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

    // Gather all user data in parallel
    const [
      listings,
      conversations,
      notifications,
      analyticsEvents,
      sessions,
      visitors,
      deviceLogs,
      supportTickets,
      reports,
      voiceSearchLogs,
    ] = await Promise.all([
      Listing.find({ "seller.id": userId }).lean(),
      Conversation.find({ participants: userId }).lean(),
      Notification.find({ userId }).lean(),
      AnalyticsEvent.find({
        userId,
        timestamp: { $gte: twelveMonthsAgo },
      })
        .sort({ timestamp: -1 })
        .lean(),
      Session.find({ userId }).sort({ startedAt: -1 }).lean(),
      Visitor.find({ userId }).lean(),
      DeviceLog.find({ userId }).sort({ createdAt: -1 }).lean(),
      SupportTicket.find({ userId }).lean(),
      Report.find({ reporterId: userId }).lean(),
      VoiceSearchLog.find({ userId }).lean(),
    ]);

    const exportData = {
      exportedAt: new Date().toISOString(),
      exportVersion: "1.0",
      platform: "GharSetu",
      dataSubject: {
        id: (user as any)._id.toString(),
        name: (user as any).name,
        email: (user as any).email,
        phone: (user as any).phone,
      },
      profile: user,
      listings: listings.map((l: any) => ({
        ...l,
        _id: l._id.toString(),
      })),
      conversations: conversations.map((c: any) => ({
        ...c,
        _id: c._id.toString(),
      })),
      notifications: notifications.map((n: any) => ({
        ...n,
        _id: n._id.toString(),
      })),
      analyticsEvents: analyticsEvents.map((e: any) => ({
        ...e,
        _id: e._id.toString(),
      })),
      sessions: sessions.map((s: any) => ({
        ...s,
        _id: s._id.toString(),
      })),
      visitors: visitors.map((v: any) => ({
        ...v,
        _id: v._id.toString(),
      })),
      deviceLogs: deviceLogs.map((d: any) => ({
        ...d,
        _id: d._id.toString(),
      })),
      supportTickets: supportTickets.map((t: any) => ({
        ...t,
        _id: t._id.toString(),
      })),
      reports: reports.map((r: any) => ({
        ...r,
        _id: r._id.toString(),
      })),
      voiceSearchLogs: voiceSearchLogs.map((v: any) => ({
        ...v,
        _id: v._id.toString(),
      })),
      summary: {
        listingsCount: listings.length,
        conversationsCount: conversations.length,
        notificationsCount: notifications.length,
        analyticsEventsCount: analyticsEvents.length,
        sessionsCount: sessions.length,
        visitorsCount: visitors.length,
        deviceLogsCount: deviceLogs.length,
        supportTicketsCount: supportTickets.length,
        reportsCount: reports.length,
        voiceSearchLogsCount: voiceSearchLogs.length,
      },
    };

    // Create audit log entry
    await ActivityLog.create({
      action: "data_export",
      entity: "user",
      entityName: (user as any).name,
      details: `Data export generated for user ${(user as any).email}`,
      performedBy: isAdmin && !isSelf ? session.user.id : userId,
    });

    logger.info(
      { userId, exportedBy: session.user.id },
      "DPDP data export generated"
    );

    const jsonStr = JSON.stringify(exportData, null, 2);
    const fileName = `gharsetu-data-export-${userId}-${new Date().toISOString().slice(0, 10)}.json`;

    return new NextResponse(jsonStr, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error: unknown) {
    return serverError(error, "GET /api/users/[id]/data-export");
  }
}
