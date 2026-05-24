import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Story } from "@/models/Story";
import { StoryLog } from "@/models/StoryLog";
import { auth } from "@/lib/auth";
import { ok, fail, unauthorized, notFound, serverError } from "@/lib/api-response";
import { isValidObjectId } from "@/lib/validate-id";
import { logger } from "@/lib/logger";

function serializeStory(s: any) {
  return {
    id: s._id.toString(),
    userId: s.userId,
    userName: s.userName,
    userAvatar: s.userAvatar,
    image: s.image,
    text: s.text,
    textPosition: s.textPosition,
    textColor: s.textColor,
    listingId: s.listingId,
    listingTitle: s.listingTitle,
    viewers: s.viewers || [],
    viewCount: s.viewCount || 0,
    expiresAt: s.expiresAt?.toISOString?.() || s.expiresAt,
    createdAt: s.createdAt?.toISOString?.() || s.createdAt,
  };
}

// GET /api/stories/[id] — get a specific user's active stories (id = userId)
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!isValidObjectId(params.id)) return fail("Invalid ID");

    await connectDB();

    const now = new Date();
    const stories = await Story.find({
      userId: params.id,
      expiresAt: { $gt: now },
    })
      .sort({ createdAt: -1 })
      .lean();

    return ok(stories.map(serializeStory));
  } catch (error) {
    return serverError(error, "GET /api/stories/[id]");
  }
}

// DELETE /api/stories/[id] — delete own story (id = story _id)
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!isValidObjectId(params.id)) return fail("Invalid story ID");

    const session = await auth();
    if (!session?.user) return unauthorized();

    await connectDB();

    const story = await Story.findById(params.id).lean();
    if (!story) return notFound("Story not found");

    if ((story as any).userId !== session.user.id) {
      return unauthorized("You can only delete your own stories");
    }

    // Log deletion before removing
    const storyAge = Math.floor((Date.now() - new Date((story as any).createdAt).getTime()) / 1000);
    StoryLog.create({
      action: "deleted",
      storyId: params.id,
      storyUserId: (story as any).userId,
      storyUserName: (story as any).userName,
      storyText: (story as any).text || undefined,
      storyListingId: (story as any).listingId || undefined,
      storyCreatedAt: (story as any).createdAt,
      storyExpiresAt: (story as any).expiresAt,
      actorUserId: session.user.id,
      actorUserName: session.user.name || "User",
      viewerCount: (story as any).viewCount || 0,
      uniqueViewers: ((story as any).viewers || []).length,
      storyAgeSeconds: storyAge,
    }).catch((err: any) => logger.error({ err }, "Failed to log story deletion"));

    await Story.deleteOne({ _id: params.id });

    return ok({ success: true });
  } catch (error) {
    return serverError(error, "DELETE /api/stories/[id]");
  }
}
