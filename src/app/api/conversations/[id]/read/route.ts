import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Conversation } from "@/models/Conversation";
import { Message } from "@/models/Message";
import { auth } from "@/lib/auth";
import { ok, unauthorized, fail, notFound, serverError } from "@/lib/api-response";
import { isValidObjectId } from "@/lib/validate-id";

export const dynamic = "force-dynamic";

// POST /api/conversations/[id]/read — mark conversation as read by current user
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    if (!isValidObjectId(params.id)) return fail("Invalid conversation ID");

    await connectDB();

    const conversation = await Conversation.findById(params.id)
      .select("participants")
      .lean();
    if (!conversation) return notFound("Conversation not found");

    const userId = session.user.id!;
    if (!(conversation as any).participants.includes(userId)) {
      return fail("Not a participant");
    }

    // Mark all unread messages as read + reset unread count in parallel
    await Promise.all([
      Message.updateMany(
        {
          conversationId: params.id,
          senderId: { $ne: userId },
          status: { $ne: "read" },
        },
        { $set: { status: "read", readAt: new Date() } }
      ),
      Conversation.updateOne(
        { _id: params.id },
        { $set: { [`unreadCount.${userId}`]: 0 } }
      ),
    ]);

    return ok({ read: true });
  } catch (error) {
    return serverError(error, "POST /api/conversations/[id]/read");
  }
}
