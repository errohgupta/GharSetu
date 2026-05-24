import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Conversation } from "@/models/Conversation";
import { Message } from "@/models/Message";
import { auth } from "@/lib/auth";
import { ok, unauthorized, fail, notFound, serverError } from "@/lib/api-response";
import { isValidObjectId } from "@/lib/validate-id";

export const dynamic = "force-dynamic";

// POST /api/conversations/[id]/delete — soft delete conversation for current user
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

    // Soft-delete conversation + mark all messages as deleted in parallel
    await Promise.all([
      Conversation.findByIdAndUpdate(params.id, {
        $addToSet: { deletedFor: userId },
      }),
      Message.updateMany(
        { conversationId: params.id },
        { $addToSet: { deletedFor: userId } }
      ),
    ]);

    return ok({ deleted: true });
  } catch (error) {
    return serverError(error, "POST /api/conversations/[id]/delete");
  }
}
