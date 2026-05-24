import { NextRequest } from "next/server";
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
import { UserSegment } from "@/models/UserSegment";
import { requireAuth } from "@/lib/api-middleware";
import { ok, fail, unauthorized, forbidden, notFound, serverError } from "@/lib/api-response";
import { isValidObjectId } from "@/lib/validate-id";
import { logger } from "@/lib/logger";

const DELETED_USER_NAME = "Deleted User";
const DELETED_USER_PLACEHOLDER = "[deleted]";

export async function POST(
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

    let body: any;
    try {
      body = await req.json();
    } catch {
      return fail("Invalid request body");
    }

    if (body.confirm !== true) {
      return fail(
        "You must confirm deletion by sending { confirm: true } in the request body"
      );
    }

    await connectDB();

    // Verify user exists
    const user = await User.findById(params.id).select("-password").lean();
    if (!user) return notFound("User not found");

    const userId = params.id;
    const u: any = user;
    const reason = body.reason ? String(body.reason).slice(0, 500) : "User requested account deletion";

    // Create audit log BEFORE deletion
    await ActivityLog.create({
      action: "data_delete_requested",
      entity: "user",
      entityName: u.name,
      details: `Account deletion requested for ${u.email}. Reason: ${reason}. Initiated by: ${isAdmin && !isSelf ? "admin" : "self"}`,
      performedBy: isAdmin && !isSelf ? session.user.id! : userId,
    });

    logger.info(
      { userId, email: u.email, initiatedBy: session.user.id },
      "DPDP data deletion initiated"
    );

    // Perform deletions and anonymization
    const results: Record<string, number> = {};

    // 1. Anonymize conversations (referential integrity)
    //    Replace sender info with placeholder but keep the messages for the other participant
    const convos = await Conversation.find({ participants: userId });
    for (const convo of convos) {
      // Anonymize participant name
      const participantNames: any = convo.participantNames || {};
      if (participantNames instanceof Map) {
        participantNames.set(userId, DELETED_USER_NAME);
      } else {
        participantNames[userId] = DELETED_USER_NAME;
      }

      // Anonymize messages from this user in separate Message collection
      const { Message } = await import("@/models/Message");
      await Message.updateMany(
        { conversationId: convo._id, senderId: userId },
        { $set: { senderId: DELETED_USER_PLACEHOLDER, senderName: DELETED_USER_NAME } }
      );

      // Remove user from participants
      convo.participants = convo.participants.filter((p) => p !== userId);

      await convo.save();
    }
    results.conversationsAnonymized = convos.length;

    // 2. Anonymize reports filed by this user
    const reportAnon = await Report.updateMany(
      { reporterId: userId },
      {
        $set: {
          reporterId: DELETED_USER_PLACEHOLDER,
          reporterName: DELETED_USER_NAME,
        },
      }
    );
    results.reportsAnonymized = reportAnon.modifiedCount;

    // 3. Anonymize listings (keep for marketplace integrity, remove seller PII)
    const listingAnon = await Listing.updateMany(
      { "seller.id": userId },
      {
        $set: {
          "seller.id": DELETED_USER_PLACEHOLDER,
          "seller.name": DELETED_USER_NAME,
          "seller.phone": "",
          "seller.avatar": "",
          status: "expired",
        },
        $push: {
          statusHistory: {
            status: "expired",
            changedBy: "system",
            changedAt: new Date(),
            reason: "User account deleted (DPDP compliance)",
          },
        },
      }
    );
    results.listingsAnonymized = listingAnon.modifiedCount;

    // 4. Delete records that are user-private (no referential integrity concerns)
    const [
      notifResult,
      eventsResult,
      sessionsResult,
      visitorsResult,
      deviceLogsResult,
      ticketsResult,
      voiceLogsResult,
      segmentsResult,
    ] = await Promise.all([
      Notification.deleteMany({ userId }),
      AnalyticsEvent.deleteMany({ userId }),
      Session.deleteMany({ userId }),
      Visitor.deleteMany({ userId }),
      DeviceLog.deleteMany({ userId }),
      SupportTicket.deleteMany({ userId }),
      VoiceSearchLog.deleteMany({ userId }),
      UserSegment.deleteMany({ userId }),
    ]);

    results.notificationsDeleted = notifResult.deletedCount;
    results.analyticsEventsDeleted = eventsResult.deletedCount;
    results.sessionsDeleted = sessionsResult.deletedCount;
    results.visitorsDeleted = visitorsResult.deletedCount;
    results.deviceLogsDeleted = deviceLogsResult.deletedCount;
    results.supportTicketsDeleted = ticketsResult.deletedCount;
    results.voiceSearchLogsDeleted = voiceLogsResult.deletedCount;
    results.userSegmentsDeleted = segmentsResult.deletedCount;

    // 5. Delete the user record itself
    const userDeleteResult = await User.deleteOne({ _id: userId });
    results.userDeleted = userDeleteResult.deletedCount;

    // Create final audit log entry
    await ActivityLog.create({
      action: "data_delete_completed",
      entity: "user",
      entityName: DELETED_USER_NAME,
      details: `Account deletion completed for former user ${u.email}. Records affected: ${JSON.stringify(results)}`,
      performedBy: isAdmin && !isSelf ? session.user.id! : DELETED_USER_PLACEHOLDER,
    });

    logger.info(
      { userId, results },
      "DPDP data deletion completed"
    );

    return ok({
      message: "Account and associated data have been deleted",
      deletedUserId: userId,
      recordsAffected: results,
    });
  } catch (error: unknown) {
    return serverError(error, "POST /api/users/[id]/data-delete");
  }
}
