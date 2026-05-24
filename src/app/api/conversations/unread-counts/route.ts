import { connectDB } from "@/lib/db";
import { Conversation } from "@/models/Conversation";
import { auth } from "@/lib/auth";
import { ok, unauthorized, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

// GET /api/conversations/unread-counts — sparse map of conversationId → unread count
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return unauthorized();

    await connectDB();

    const userId = session.user.id;

    const conversations = await Conversation.find(
      {
        participants: userId,
        deletedFor: { $nin: [userId] },
      },
      { unreadCount: 1 }
    ).limit(500).lean();

    const counts: Record<string, number> = {};
    for (const conv of conversations) {
      let unread = 0;
      if (conv.unreadCount instanceof Map) {
        unread = conv.unreadCount.get(userId) || 0;
      } else if (conv.unreadCount && typeof conv.unreadCount === "object") {
        unread = (conv.unreadCount as any)[userId] || 0;
      }
      if (unread > 0) {
        counts[conv._id.toString()] = unread;
      }
    }

    return ok({ counts });
  } catch (error) {
    return serverError(error, "GET /api/conversations/unread-counts");
  }
}
