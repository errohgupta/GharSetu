import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Conversation } from "@/models/Conversation";
import { Message } from "@/models/Message";
import { Notification } from "@/models/Notification";
import { User } from "@/models/User";
import { auth } from "@/lib/auth";
import { ok, fail, unauthorized, notFound, rateLimited, serverError } from "@/lib/api-response";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { sanitizeLine } from "@/lib/sanitize";
import { isValidObjectId } from "@/lib/validate-id";
import { logger } from "@/lib/logger";
import { processImage, generateThumbnail } from "@/lib/image-processor";

const RL_MESSAGE = { id: "chat-message", limit: 60, windowSeconds: 60 };

// GET /api/conversations/[id]/messages — get messages for a conversation
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!isValidObjectId(params.id)) return fail("Invalid conversation ID");

    const session = await auth();
    if (!session?.user) return unauthorized();

    await connectDB();

    const conversation = await Conversation.findById(params.id)
      .select("listingId listingTitle listingImage listingPrice participants participantNames")
      .lean();
    if (!conversation) return notFound("Conversation not found");

    const userId = session.user.id!;
    if (!conversation.participants.includes(userId)) {
      return unauthorized("Not a participant of this conversation");
    }

    const { searchParams } = new URL(req.url);
    const limit = Math.min(parseInt(searchParams.get("limit") || "50", 10) || 50, 200);
    const before = searchParams.get("before");
    const after = searchParams.get("after");

    const names =
      conversation.participantNames instanceof Map
        ? Object.fromEntries(conversation.participantNames)
        : conversation.participantNames || {};

    // Build query
    const query: any = {
      conversationId: params.id,
      deletedFor: { $nin: [userId] },
    };

    if (before) {
      query.createdAt = { $lt: new Date(before) };
    } else if (after) {
      query.createdAt = { $gt: new Date(after) };
    }

    const messages = await Message.find(query)
      .sort({ createdAt: before ? -1 : 1 })
      .limit(limit)
      .lean();

    // If fetching "before", we got newest first, reverse to chronological
    if (before) messages.reverse();

    const totalMessages = await Message.countDocuments({
      conversationId: params.id,
      deletedFor: { $nin: [userId] },
    });

    const hasMore = before
      ? messages.length > 0 && messages.length === limit
      : totalMessages > messages.length;

    // Mark unread messages from other user as read + update lastActiveAt (fire-and-forget)
    Promise.all([
      Message.updateMany(
        {
          conversationId: params.id,
          senderId: { $ne: userId },
          status: { $ne: "read" },
          deletedFor: { $nin: [userId] },
        },
        { $set: { status: "read", readAt: new Date() } }
      ),
      Conversation.updateOne(
        { _id: params.id },
        { $set: { [`unreadCount.${userId}`]: 0 } }
      ),
      User.updateOne({ _id: userId }, { $set: { lastActiveAt: new Date() } }),
    ]).catch((err) => logger.error({ err, context: "mark_read" }, "Mark-read failed"));

    const res = NextResponse.json({
      success: true,
      data: {
        id: conversation._id.toString(),
        listingId: conversation.listingId,
        listingTitle: conversation.listingTitle,
        listingImage: conversation.listingImage,
        listingPrice: conversation.listingPrice,
        participants: conversation.participants,
        participantNames: names,
        messages: messages.map((m: any) => ({
          _id: m._id.toString(),
          senderId: m.senderId,
          senderName: m.senderName,
          text: m.text,
          type: m.type || "text",
          image: m.imageThumbnail || m.image,
          fullImage: m.image,
          status: m.status || "sent",
          readAt: m.readAt?.toISOString?.() || m.readAt,
          createdAt: m.createdAt?.toISOString?.() || m.createdAt,
        })),
        hasMore,
        totalMessages,
      },
    });
    res.headers.set("Cache-Control", "private, no-cache");
    return res;
  } catch (error) {
    return serverError(error, "GET /api/conversations/[id]/messages");
  }
}

// POST /api/conversations/[id]/messages — send a message
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!isValidObjectId(params.id)) return fail("Invalid conversation ID");

    const session = await auth();
    if (!session?.user) return unauthorized();

    const rl = rateLimit(RL_MESSAGE, session.user.id!);
    if (!rl.allowed) return rateLimited(rateLimitHeaders(rl));

    const contentLength = parseInt(req.headers.get("content-length") || "0");
    if (contentLength > 8 * 1024 * 1024) {
      return fail("Message too large. Maximum 8MB.");
    }

    const body = await req.json();
    const msgType = body.type === "image" ? "image" : "text";
    const text = sanitizeLine(String(body.text || "")).slice(0, 2000);
    const image = msgType === "image" ? String(body.image || "") : undefined;

    if (msgType === "text" && !text) return fail("Message text is required");
    if (msgType === "image" && !image) return fail("Image data is required");
    if (image && image.length > 7 * 1024 * 1024) return fail("Image too large. Maximum 5MB.");

    await connectDB();

    const conversation = await Conversation.findById(params.id);
    if (!conversation) return notFound("Conversation not found");

    if (!conversation.participants.includes(session.user.id!)) {
      return unauthorized("Not a participant of this conversation");
    }

    const now = new Date();
    const messageText = msgType === "image" ? (text || "📷 Photo") : text;

    // Compress image and generate thumbnail for image messages
    let processedImage = image;
    let imageThumbnail: string | undefined;
    if (msgType === "image" && image) {
      try {
        const [compressed, thumb] = await Promise.all([
          processImage(image, 1200, 80),
          generateThumbnail(image),
        ]);
        processedImage = compressed;
        imageThumbnail = thumb;
      } catch (err) {
        logger.error({ err, context: "image_compress" }, "Image compression failed, storing original");
      }
    }

    // Create message in separate collection
    const message = await Message.create({
      conversationId: params.id,
      senderId: session.user.id!,
      senderName: session.user.name || "User",
      text: messageText,
      type: msgType,
      image: processedImage || undefined,
      imageThumbnail: imageThumbnail || undefined,
      status: "sent",
      deletedFor: [],
      createdAt: now,
    });

    // Update conversation metadata
    const recipientId = conversation.participants.find(
      (p: string) => p !== session.user.id
    );

    const updateOps: any = {
      $set: {
        lastMessage: {
          text: msgType === "image" ? "📷 Photo" : text,
          senderId: session.user.id!,
          createdAt: now,
          type: msgType,
        },
        updatedAt: now,
      },
    };

    if (recipientId) {
      updateOps.$inc = { [`unreadCount.${recipientId}`]: 1 };

      // Un-delete conversation for recipient if they had deleted it
      updateOps.$pull = { deletedFor: recipientId };
    }

    await Conversation.findByIdAndUpdate(params.id, updateOps);

    // Notify the other participant
    if (recipientId) {
      const senderName = session.user.name || "Someone";
      const preview = msgType === "image" ? "📷 Photo" : `"${text.slice(0, 80)}${text.length > 80 ? "..." : ""}"`;
      Notification.create({
        userId: recipientId,
        type: "new_message",
        message: `New message from ${senderName}: ${preview}`,
      }).catch((err) => logger.error({ err, context: "chat_notification" }, "Notification creation failed"));
    }

    return ok({
      _id: message._id.toString(),
      senderId: session.user.id,
      senderName: session.user.name || "User",
      text: messageText,
      type: msgType,
      image: image || undefined,
      status: "sent",
      createdAt: now.toISOString(),
    });
  } catch (error) {
    return serverError(error, "POST /api/conversations/[id]/messages");
  }
}

// DELETE /api/conversations/[id]/messages/[messageId] — handled by separate route
