import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Conversation } from "@/models/Conversation";
import { requireAdmin } from "@/lib/api-middleware";
import { ok, fail, serverError } from "@/lib/api-response";
import { ActivityLog } from "@/models/ActivityLog";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();
    const url = req.nextUrl.searchParams;
    const search = url.get("search") || "";
    const dateFrom = url.get("dateFrom");
    const dateTo = url.get("dateTo");
    const hasUnread = url.get("hasUnread");
    const page = parseInt(url.get("page") || "1", 10);
    const limit = parseInt(url.get("limit") || "25", 10);
    const skip = (page - 1) * limit;

    const filter: any = {};

    if (search) {
      filter.$or = [
        { listingTitle: { $regex: search, $options: "i" } },
        { "participantNames": { $regex: search, $options: "i" } },
      ];
    }

    if (dateFrom || dateTo) {
      filter.lastMessageAt = {};
      if (dateFrom) filter.lastMessageAt.$gte = new Date(dateFrom);
      if (dateTo) filter.lastMessageAt.$lte = new Date(dateTo);
    }

    const [conversations, total] = await Promise.all([
      Conversation.find(filter)
        .sort({ lastMessageAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Conversation.countDocuments(filter),
    ]);

    const formatted = conversations.map((c: any) => {
      const participantIds = c.participants || [];
      const names = c.participantNames || {};
      const buyerId = participantIds[0] || "";
      const sellerId = participantIds[1] || "";
      return {
        _id: c._id,
        buyerName: names[buyerId] || buyerId || "Unknown",
        sellerName: names[sellerId] || sellerId || "Unknown",
        listingTitle: c.listingTitle,
        listingId: c.listingId,
        messageCount: c.messages?.length || 0,
        lastMessage: c.lastMessage || "",
        lastMessageAt: c.lastMessageAt,
        flagged: c.flagged || false,
        flagReason: c.flagReason || null,
        messages: c.messages || [],
        createdAt: c.createdAt,
      };
    });

    return ok({
      conversations: formatted,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return serverError(error, "GET /api/admin/messaging");
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();
    const body = await req.json();
    const { conversationId, action, reason } = body;

    if (!conversationId || !action) {
      return fail("conversationId and action are required");
    }

    if (action === "flag") {
      await Conversation.findByIdAndUpdate(conversationId, {
        $set: { flagged: true, flagReason: reason || "Admin flagged" },
      });
      ActivityLog.create({
        action: "conversation_flagged",
        entity: conversationId,
        entityName: conversationId,
        performedBy: (session as any).user?.id || "admin",
        performedByName: (session as any).user?.name || "Admin",
        targetType: "conversation",
        targetId: conversationId,
        details: { reason: reason || "Admin flagged" },
        ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
      }).catch((e: Error) => console.error("ActivityLog failed:", e.message));
      return ok({ message: "Conversation flagged" });
    }

    if (action === "unflag") {
      await Conversation.findByIdAndUpdate(conversationId, {
        $set: { flagged: false, flagReason: null },
      });
      ActivityLog.create({
        action: "conversation_unflagged",
        entity: conversationId,
        entityName: conversationId,
        performedBy: (session as any).user?.id || "admin",
        performedByName: (session as any).user?.name || "Admin",
        targetType: "conversation",
        targetId: conversationId,
        ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
      }).catch((e: Error) => console.error("ActivityLog failed:", e.message));
      return ok({ message: "Conversation unflagged" });
    }

    return fail("Invalid action");
  } catch (error) {
    return serverError(error, "POST /api/admin/messaging");
  }
}
