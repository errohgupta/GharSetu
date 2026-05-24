import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Story } from "@/models/Story";
import { StoryLog } from "@/models/StoryLog";
import { Conversation } from "@/models/Conversation";
import { auth } from "@/lib/auth";
import { ok, fail, unauthorized, serverError } from "@/lib/api-response";
import { processStoryImage } from "@/lib/image-processor";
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

// GET /api/stories — get story groups for the current user's network
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    const userId = session.user.id!;

    await connectDB();

    // Get conversations to find connected user IDs (only need participant IDs)
    const conversations = await Conversation.find(
      { participants: userId },
      { participants: 1, _id: 0 }
    ).limit(200).lean();

    const connectedUserIds = new Set<string>();
    for (const conv of conversations) {
      for (const p of conv.participants) {
        const pid = p?.toString?.() || p;
        if (pid !== userId) connectedUserIds.add(pid);
      }
    }

    // Include the current user + all connected users
    const allUserIds = [userId, ...Array.from(connectedUserIds)];

    const now = new Date();
    const stories = await Story.find({
      userId: { $in: allUserIds },
      expiresAt: { $gt: now },
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    // Group by userId
    const groupMap = new Map<string, any>();
    for (const story of stories) {
      const sid = story.userId;
      if (!groupMap.has(sid)) {
        groupMap.set(sid, {
          userId: sid,
          userName: story.userName,
          userAvatar: story.userAvatar,
          stories: [],
          hasUnviewed: false,
        });
      }
      const group = groupMap.get(sid)!;
      group.stories.push(serializeStory(story));
      const viewerIds = (story.viewers || []).map((v: any) => v?.toString?.() || v);
      if (!viewerIds.includes(userId)) {
        group.hasUnviewed = true;
      }
    }

    // Sort: own stories first, then unviewed, then viewed
    const groups = Array.from(groupMap.values());
    groups.sort((a, b) => {
      if (a.userId === userId) return -1;
      if (b.userId === userId) return 1;
      if (a.hasUnviewed && !b.hasUnviewed) return -1;
      if (!a.hasUnviewed && b.hasUnviewed) return 1;
      return 0;
    });

    return ok(groups);
  } catch (error) {
    return serverError(error, "GET /api/stories");
  }
}

// POST /api/stories — create a new story
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    const userId = session.user.id!;

    const body = await req.json();
    const { image, text, textPosition, textColor, listingId, listingTitle } = body;

    if (!image) return fail("Image is required");

    // Compress story image (5MB → ~100-200KB)
    let compressedImage = image;
    try {
      compressedImage = await processStoryImage(image);
    } catch (err) {
      logger.warn({ err }, "Story image compression failed, storing original");
    }

    // Validate optional fields
    if (text && text.length > 200) return fail("Text must be 200 characters or less");
    if (textPosition && !["top", "center", "bottom"].includes(textPosition)) {
      return fail("Invalid text position");
    }

    await connectDB();

    // Check max 2 active stories per user
    const MAX_STORIES = 2;
    const now = new Date();
    const activeCount = await Story.countDocuments({
      userId,
      expiresAt: { $gt: now },
    });
    if (activeCount >= MAX_STORIES) {
      return fail("Maximum 2 active stories allowed");
    }

    const expiresAt = new Date(now.getTime() + 12 * 60 * 60 * 1000); // 12 hours

    const story = await Story.create({
      userId,
      userName: session.user.name || "User",
      userAvatar: (session.user as any).avatar || undefined,
      image: compressedImage,
      text: text || undefined,
      textPosition: textPosition || undefined,
      textColor: (textColor && /^#[0-9A-Fa-f]{6}$/.test(textColor)) ? textColor : undefined,
      listingId: listingId || undefined,
      listingTitle: listingTitle || undefined,
      viewers: [],
      viewCount: 0,
      expiresAt,
    });

    // Log story creation (fire-and-forget)
    StoryLog.create({
      action: "created",
      storyId: story._id.toString(),
      storyUserId: userId,
      storyUserName: session.user.name || "User",
      storyText: text || undefined,
      storyListingId: listingId || undefined,
      storyListingTitle: listingTitle || undefined,
      storyCreatedAt: story.createdAt,
      storyExpiresAt: expiresAt,
      actorUserId: userId,
      actorUserName: session.user.name || "User",
      viewerCount: 0,
      uniqueViewers: 0,
      storyAgeSeconds: 0,
    }).catch((err: any) => logger.error({ err }, "Failed to log story creation"));

    return ok(serializeStory(story), 201);
  } catch (error) {
    return serverError(error, "POST /api/stories");
  }
}
