import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Story } from "@/models/Story";
import { StoryLog } from "@/models/StoryLog";
import { auth } from "@/lib/auth";
import { ok, fail, unauthorized, notFound, serverError } from "@/lib/api-response";
import { isValidObjectId } from "@/lib/validate-id";
import { logger } from "@/lib/logger";

// POST /api/stories/[id]/view — mark a story as viewed
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!isValidObjectId(params.id)) return fail("Invalid story ID");

    const session = await auth();
    if (!session?.user) return unauthorized();

    const userId = session.user.id!;

    await connectDB();

    const story = await Story.findById(params.id);
    if (!story) return notFound("Story not found");

    // Add viewer if not already in array and increment viewCount
    // M8: Cap viewers array at 10000 to prevent unbounded growth
    const isFirstView = !story.viewers.includes(userId);
    if (isFirstView) {
      if (story.viewers.length < 10000) {
        await Story.updateOne(
          { _id: params.id, viewers: { $ne: userId } },
          { $addToSet: { viewers: userId }, $inc: { viewCount: 1 } }
        );
      } else {
        await Story.updateOne(
          { _id: params.id },
          { $inc: { viewCount: 1 } }
        );
      }

      // Log view (fire-and-forget)
      const storyAge = Math.floor((Date.now() - new Date(story.createdAt).getTime()) / 1000);
      StoryLog.create({
        action: "viewed",
        storyId: params.id,
        storyUserId: story.userId,
        storyUserName: story.userName,
        storyListingId: story.listingId || undefined,
        storyCreatedAt: story.createdAt,
        storyExpiresAt: story.expiresAt,
        actorUserId: userId,
        actorUserName: session.user.name || "User",
        viewerCount: (story.viewCount || 0) + 1,
        uniqueViewers: story.viewers.length + 1,
        storyAgeSeconds: storyAge,
        timeToFirstView: story.viewers.length === 0 ? storyAge : undefined,
      }).catch((err: any) => logger.error({ err }, "Failed to log story view"));
    }

    return ok({ success: true });
  } catch (error) {
    return serverError(error, "POST /api/stories/[id]/view");
  }
}
