import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Conversation } from "@/models/Conversation";
import { Message } from "@/models/Message";
import { auth } from "@/lib/auth";
import { ok, fail, created, unauthorized, rateLimited, serverError } from "@/lib/api-response";
import { sanitizeLine } from "@/lib/sanitize";
import { User } from "@/models/User";
import { Listing } from "@/models/Listing";
import { isValidObjectId } from "@/lib/validate-id";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";

const RL_CONVERSATION_CREATE = { id: "conversation-create", limit: 20, windowSeconds: 3600 };

function serializeConversation(c: any, userId?: string) {
  const names =
    c.participantNames instanceof Map
      ? Object.fromEntries(c.participantNames)
      : c.participantNames || {};

  const unreadMap =
    c.unreadCount instanceof Map
      ? Object.fromEntries(c.unreadCount)
      : c.unreadCount || {};

  const unread = userId ? (unreadMap[userId] || 0) : 0;

  const lm = c.lastMessage || {};

  return {
    id: c._id.toString(),
    listingId: c.listingId,
    listingTitle: c.listingTitle,
    listingImage: c.listingImage,
    listingPrice: c.listingPrice,
    listingContactPhone: c.listingContactPhone || "",
    listingContactWhatsApp: c.listingContactWhatsApp || "",
    listingContactName: c.listingContactName || "",
    showPhoneInChat: c.showPhoneInChat !== false,
    participants: c.participants,
    participantNames: names,
    lastMessage: lm.text || "",
    lastMessageAt: lm.createdAt?.toISOString?.() || lm.createdAt || c.updatedAt?.toISOString?.() || "",
    lastMessageSenderId: lm.senderId,
    lastMessageType: lm.type || "text",
    unreadCount: unread,
    otherUser: c._otherUser || null,
    createdAt: c.createdAt?.toISOString?.() || c.createdAt,
  };
}

// GET /api/conversations — list user's conversations
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    await connectDB();

    const userId = session.user.id!;

    const conversations = await Conversation.find({
      participants: userId,
      deletedFor: { $nin: [userId] },
    })
      .sort({ updatedAt: -1 })
      .limit(50)
      .lean();

    // Fetch other user info for online status
    const otherUserIds = conversations.map((c) => {
      return c.participants.find((p: string) => p !== userId);
    }).filter((id): id is string => !!id);

    const otherUsers = await User.find(
      { _id: { $in: otherUserIds } }
    ).select("name avatar lastActiveAt phone").lean();

    const userMap = new Map<string, any>();
    for (const u of otherUsers) {
      userMap.set(u._id.toString(), u);
    }

    const serialized = conversations.map((c) => {
      const otherId = c.participants.find((p: string) => p !== userId);
      const otherUser = otherId ? userMap.get(otherId) : null;
      (c as any)._otherUser = otherUser
        ? {
            _id: otherUser._id.toString(),
            name: otherUser.name,
            avatar: otherUser.avatar,
            lastActiveAt: otherUser.lastActiveAt?.toISOString?.() || null,
            phone: otherUser.phone || null,
          }
        : null;
      return serializeConversation(c, userId);
    });

    return ok(serialized);
  } catch (error) {
    return serverError(error, "GET /api/conversations");
  }
}

// POST /api/conversations — start a new conversation (or return existing)
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    const rl = rateLimit(RL_CONVERSATION_CREATE, session.user.id!);
    if (!rl.allowed) return rateLimited(rateLimitHeaders(rl));

    const body = await req.json();
    const listingId = sanitizeLine(String(body.listingId || ""));
    const listingTitle = sanitizeLine(String(body.listingTitle || ""));
    const listingImage = body.listingImage ? sanitizeLine(String(body.listingImage)) : undefined;
    const listingPrice = body.listingPrice ? Number(body.listingPrice) : undefined;
    const sellerId = sanitizeLine(String(body.sellerId || ""));
    const sellerName = sanitizeLine(String(body.sellerName || ""));
    const initialMessage = sanitizeLine(String(body.message || "")).slice(0, 2000);

    if (!listingId || !sellerId) return fail("listingId and sellerId are required");
    if (!isValidObjectId(sellerId)) return fail("Invalid seller ID");
    if (sellerId === session.user.id) return fail("Cannot start a conversation with yourself");

    await connectDB();

    const seller = await User.findById(sellerId).select("_id isBlocked").lean() as any;
    if (seller?.isBlocked) return fail("This user is no longer available");

    // Check for existing conversation
    let conversation = await Conversation.findOne({
      listingId,
      participants: { $all: [session.user.id, sellerId] },
    });

    if (conversation) {
      // Remove from deletedFor if user previously deleted
      if (conversation.deletedFor?.includes(session.user.id!)) {
        conversation.deletedFor = conversation.deletedFor.filter(
          (uid: string) => uid !== session.user.id!
        );
        await conversation.save();
      }
      // Add initial message if provided
      if (initialMessage) {
        const msg = await Message.create({
          conversationId: conversation._id,
          senderId: session.user.id!,
          senderName: session.user.name || "User",
          text: initialMessage,
          type: "text",
          status: "sent",
          deletedFor: [],
          createdAt: new Date(),
        });

        const otherId = conversation.participants.find((p: string) => p !== session.user.id);
        await Conversation.findByIdAndUpdate(conversation._id, {
          $set: {
            lastMessage: {
              text: initialMessage,
              senderId: session.user.id!,
              createdAt: new Date(),
              type: "text",
            },
            updatedAt: new Date(),
          },
          $inc: otherId ? { [`unreadCount.${otherId}`]: 1 } : {},
        });
      }
      return ok(serializeConversation(conversation, session.user.id!));
    }

    // Fetch listing contact info for the conversation
    let listingContactPhone = "";
    let listingContactWhatsApp = "";
    let listingContactName = "";
    let showPhoneInChat = true;
    try {
      const listingDoc = await Listing.findById(listingId)
        .select("contactPhone contactWhatsApp contactName showPhoneOnListing")
        .lean() as any;
      if (listingDoc) {
        listingContactPhone = listingDoc.contactPhone || "";
        listingContactWhatsApp = listingDoc.contactWhatsApp || listingDoc.contactPhone || "";
        listingContactName = listingDoc.contactName || "";
        showPhoneInChat = listingDoc.showPhoneOnListing !== false;
      }
    } catch {}

    // Create new conversation
    const participantNames: Record<string, string> = {};
    participantNames[session.user.id!] = session.user.name || "User";
    participantNames[sellerId] = sellerName || "Seller";

    const unreadCount: Record<string, number> = {};
    unreadCount[session.user.id!] = 0;
    unreadCount[sellerId] = initialMessage ? 1 : 0;

    conversation = await Conversation.create({
      listingId,
      listingTitle: listingTitle || "Listing",
      listingImage,
      listingPrice,
      listingContactPhone,
      listingContactWhatsApp,
      listingContactName,
      showPhoneInChat,
      participants: [session.user.id, sellerId],
      participantNames,
      lastMessage: initialMessage
        ? {
            text: initialMessage,
            senderId: session.user.id,
            createdAt: new Date(),
            type: "text",
          }
        : { text: "", senderId: "", createdAt: new Date(), type: "text" },
      unreadCount,
      deletedFor: [],
    });

    // Create initial message in separate collection
    if (initialMessage) {
      await Message.create({
        conversationId: conversation._id,
        senderId: session.user.id!,
        senderName: session.user.name || "User",
        text: initialMessage,
        type: "text",
        status: "sent",
        deletedFor: [],
        createdAt: new Date(),
      });
    }

    return created(serializeConversation(conversation, session.user.id!));
  } catch (error) {
    return serverError(error, "POST /api/conversations");
  }
}
