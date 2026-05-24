import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Conversation } from "@/models/Conversation";
import { Message } from "@/models/Message";
import { auth } from "@/lib/auth";
import { ok, unauthorized, fail, notFound, serverError } from "@/lib/api-response";
import { isValidObjectId } from "@/lib/validate-id";

// DELETE /api/conversations/[id]/messages/[messageId] — soft delete single message
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string; messageId: string } }
) {
  try {
    if (!isValidObjectId(params.id) || !isValidObjectId(params.messageId)) {
      return fail("Invalid ID");
    }

    const session = await auth();
    if (!session?.user) return unauthorized();

    await connectDB();

    const conversation = await Conversation.findById(params.id)
      .select("participants")
      .lean();
    if (!conversation) return notFound("Conversation not found");

    const userId = session.user.id!;
    if (!conversation.participants.includes(userId)) {
      return unauthorized("Not a participant");
    }

    const message = await Message.findOne({
      _id: params.messageId,
      conversationId: params.id,
    });
    if (!message) return notFound("Message not found");

    // Add current user to deletedFor
    await Message.updateOne(
      { _id: params.messageId },
      { $addToSet: { deletedFor: userId } }
    );

    return ok({ success: true });
  } catch (error) {
    return serverError(error, "DELETE /api/conversations/[id]/messages/[messageId]");
  }
}
