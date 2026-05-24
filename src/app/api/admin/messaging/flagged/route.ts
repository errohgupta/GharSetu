import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Conversation } from "@/models/Conversation";
import { requireAdmin } from "@/lib/api-middleware";
import { ok, fail, serverError } from "@/lib/api-response";
import { Notification } from "@/models/Notification";
import { User } from "@/models/User";

export const dynamic = "force-dynamic";

// Patterns for auto-flagging
const PHONE_REGEX = /(\+91[\s-]?)?[6-9]\d{9}|\d{5}[\s-]?\d{5}/;
const SPAM_KEYWORDS = [
  "lottery", "winner", "prize", "click here", "free money",
  "earn from home", "guaranteed income", "mlm", "bitcoin",
  "crypto", "investment scheme", "double your money",
];
const ABUSE_KEYWORDS = [
  "fuck", "shit", "bastard", "asshole", "bitch", "damn",
  "idiot", "stupid", "chutiya", "madarchod", "behenchod",
  "gaali", "harami",
];

function detectFlags(text: string): string[] {
  const flags: string[] = [];
  const lower = text.toLowerCase();
  if (PHONE_REGEX.test(text)) flags.push("phone_number");
  if (SPAM_KEYWORDS.some((kw) => lower.includes(kw))) flags.push("spam");
  if (ABUSE_KEYWORDS.some((kw) => lower.includes(kw))) flags.push("abuse");
  return flags;
}

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();
    const url = req.nextUrl.searchParams;
    const reasonFilter = url.get("reason") || "";
    const page = parseInt(url.get("page") || "1", 10);
    const limit = parseInt(url.get("limit") || "25", 10);
    const skip = (page - 1) * limit;

    // Build regex patterns for message-level scanning
    const phonePattern = PHONE_REGEX.source;
    const spamPattern = SPAM_KEYWORDS.map(kw => kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
    const abusePattern = ABUSE_KEYWORDS.map(kw => kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");

    // Query only conversations that have potentially flagged content OR are admin-flagged
    const messageFilter: any = {
      $or: [
        { "messages.text": { $regex: phonePattern } },
        { "messages.text": { $regex: spamPattern, $options: "i" } },
        { "messages.text": { $regex: abusePattern, $options: "i" } },
        { flagged: true },
      ],
    };

    const conversations = await Conversation.find(messageFilter)
      .sort({ lastMessageAt: -1 })
      .limit(500)
      .lean();

    const flaggedMessages: any[] = [];

    for (const conv of conversations as any[]) {
      for (const msg of conv.messages || []) {
        const flags = detectFlags(msg.text || "");
        if (flags.length > 0) {
          if (reasonFilter && !flags.includes(reasonFilter)) continue;
          flaggedMessages.push({
            conversationId: conv._id,
            listingTitle: conv.listingTitle,
            senderId: msg.senderId,
            senderName: msg.senderName,
            messageText: msg.text,
            flagReasons: flags,
            timestamp: msg.createdAt,
            dismissed: false,
          });
        }
      }
      // Include admin-flagged conversations
      if (conv.flagged) {
        const lastMsg = conv.messages?.[conv.messages.length - 1];
        const alreadyAdded = flaggedMessages.some(
          (f) => f.conversationId.toString() === conv._id.toString() && f.flagReasons.includes("admin_flagged")
        );
        if (!alreadyAdded) {
          if (!reasonFilter || reasonFilter === "admin_flagged") {
            flaggedMessages.push({
              conversationId: conv._id,
              listingTitle: conv.listingTitle,
              senderId: lastMsg?.senderId || "",
              senderName: lastMsg?.senderName || "Unknown",
              messageText: conv.flagReason || "Admin flagged",
              flagReasons: ["admin_flagged"],
              timestamp: conv.lastMessageAt,
              dismissed: false,
            });
          }
        }
      }
    }

    // Sort by timestamp descending
    flaggedMessages.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    const total = flaggedMessages.length;
    const paginated = flaggedMessages.slice(skip, skip + limit);

    return ok({
      flaggedMessages: paginated,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return serverError(error, "GET /api/admin/messaging/flagged");
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();
    const body = await req.json();
    const { conversationId, action, userId } = body;

    if (!conversationId || !action) {
      return fail("conversationId and action are required");
    }

    if (action === "dismiss") {
      await Conversation.findByIdAndUpdate(conversationId, {
        $set: { flagged: false, flagReason: null },
      });
      return ok({ message: "Flag dismissed" });
    }

    if (action === "warn" && userId) {
      await Notification.create({
        userId,
        type: "system",
        message: "Your message was flagged for violating community guidelines. Repeated violations may result in account suspension.",
        read: false,
      });
      return ok({ message: `Warning sent to user ${userId}` });
    }

    if (action === "suspend" && userId) {
      await User.findByIdAndUpdate(userId, { status: "suspended", suspendedAt: new Date() });
      return ok({ message: `User ${userId} suspended` });
    }

    return fail("Invalid action");
  } catch (error) {
    return serverError(error, "POST /api/admin/messaging/flagged");
  }
}
