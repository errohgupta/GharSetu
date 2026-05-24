import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { SupportTicket } from "@/models/SupportTicket";
import { auth } from "@/lib/auth";
import { sanitizeText, truncate } from "@/lib/sanitize";
import { ok, fail, unauthorized, notFound, rateLimited, serverError } from "@/lib/api-response";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { isValidObjectId } from "@/lib/validate-id";
import { ActivityLog } from "@/models/ActivityLog";

const RL_REPLY = { id: "support-reply", limit: 30, windowSeconds: 3600 };

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!isValidObjectId(params.id)) return fail("Invalid ticket ID");

    const session = await auth();
    if (!session?.user || (session.user as any).role !== "admin") {
      return unauthorized();
    }

    const rl = rateLimit(RL_REPLY, session.user.id!);
    if (!rl.allowed) return rateLimited(rateLimitHeaders(rl));

    let body: any;
    try { body = await req.json(); } catch { return fail("Invalid request body"); }
    const reply = truncate(sanitizeText(String(body.reply || "")), 2000);

    if (!reply) return fail("Reply is required");

    await connectDB();

    const now = new Date();
    const adminUser = session.user as any;
    const replyEntry = {
      adminId: adminUser.id,
      adminName: adminUser.name || "Admin",
      reply,
      repliedAt: now,
    };

    const updated = await SupportTicket.findByIdAndUpdate(
      params.id,
      {
        $set: {
          adminReply: reply,
          status: "replied",
          repliedAt: now,
        },
        $push: { replies: replyEntry },
      },
      { returnDocument: "after" }
    ).lean();

    if (!updated) return notFound("Ticket not found");

    ActivityLog.create({
      action: "support_ticket_replied",
      entity: params.id,
      entityName: (updated as any).subject || params.id,
      performedBy: adminUser.id || "admin",
      performedByName: adminUser.name || "Admin",
      targetType: "support_ticket",
      targetId: params.id,
      details: { userId: (updated as any).userId },
      ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
    }).catch((e: Error) => console.error("ActivityLog failed:", e.message));

    const t: any = updated;
    return ok({
      id: t._id.toString(),
      userId: t.userId,
      userName: t.userName,
      subject: t.subject,
      message: t.message,
      status: t.status,
      adminReply: t.adminReply,
      replies: t.replies || [],
      createdAt: t.createdAt?.toISOString?.() || t.createdAt,
      repliedAt: t.repliedAt?.toISOString?.() || t.repliedAt,
    });
  } catch (error) {
    return serverError(error, "POST /api/support/[id]/reply");
  }
}
