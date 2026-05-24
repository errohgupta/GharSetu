import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { ok, unauthorized, fail, serverError } from "@/lib/api-response";
import { isValidObjectId } from "@/lib/validate-id";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";

// In-memory typing state: Map<conversationId, Map<userId, expiresAt>>
const typingState = new Map<string, Map<string, number>>();

// Auto-expire after 4 seconds
const TYPING_TTL_MS = 4000;

function cleanupExpired(convId: string) {
  const users = typingState.get(convId);
  if (!users) return;
  const now = Date.now();
  users.forEach((expires, uid) => {
    if (expires < now) users.delete(uid);
  });
  if (users.size === 0) typingState.delete(convId);
}

// POST /api/conversations/[id]/typing — signal that user is typing
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!isValidObjectId(params.id)) return fail("Invalid conversation ID");

    const session = await auth();
    if (!session?.user?.id) return unauthorized();

    const userId = session.user.id;
    const convId = params.id;

    if (!typingState.has(convId)) {
      typingState.set(convId, new Map());
    }
    typingState.get(convId)!.set(userId, Date.now() + TYPING_TTL_MS);

    // Update lastActiveAt (fire-and-forget)
    connectDB().then(() =>
      User.updateOne({ _id: userId }, { $set: { lastActiveAt: new Date() } }).exec()
    ).catch(() => {});

    return ok({ typing: true });
  } catch (error) {
    return serverError(error, "POST /api/conversations/[id]/typing");
  }
}

// GET /api/conversations/[id]/typing — check who is typing
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!isValidObjectId(params.id)) return fail("Invalid conversation ID");

    const session = await auth();
    if (!session?.user?.id) return unauthorized();

    const convId = params.id;
    cleanupExpired(convId);

    const users = typingState.get(convId);
    const typingUserIds: string[] = [];
    if (users) {
      users.forEach((_expires, uid) => {
        if (uid !== session.user.id) typingUserIds.push(uid);
      });
    }

    return ok({ typingUserIds });
  } catch (error) {
    return serverError(error, "GET /api/conversations/[id]/typing");
  }
}
