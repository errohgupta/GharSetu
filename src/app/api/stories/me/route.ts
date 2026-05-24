import { connectDB } from "@/lib/db";
import { Story } from "@/models/Story";
import { auth } from "@/lib/auth";
import { ok, unauthorized, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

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

// GET /api/stories/me — get current user's active stories
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    await connectDB();

    const now = new Date();
    const stories = await Story.find({
      userId: session.user.id,
      expiresAt: { $gt: now },
    })
      .sort({ createdAt: -1 })
      .lean();

    return ok(stories.map(serializeStory));
  } catch (error) {
    return serverError(error, "GET /api/stories/me");
  }
}
