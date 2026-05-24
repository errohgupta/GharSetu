import { connectDB } from "@/lib/db";
import { Story } from "@/models/Story";
import { StoryLog } from "@/models/StoryLog";
import { auth } from "@/lib/auth";
import { ok, unauthorized, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).role !== "admin") return unauthorized();

    await connectDB();

    const now = new Date();
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const last7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const last30d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Run all queries in parallel
    const [
      activeStories,
      totalCreated24h,
      totalCreated7d,
      totalCreated30d,
      totalViews24h,
      totalViews7d,
      totalViews30d,
      totalDeleted24h,
      uniqueCreators7d,
      avgViewsPerStory,
      topCreators,
      recentLogs,
      activeStoriesList,
      avgTimeToFirstView,
    ] = await Promise.all([
      // Active stories count
      Story.countDocuments({ expiresAt: { $gt: now } }),

      // Created in time windows
      StoryLog.countDocuments({ action: "created", createdAt: { $gte: last24h } }),
      StoryLog.countDocuments({ action: "created", createdAt: { $gte: last7d } }),
      StoryLog.countDocuments({ action: "created", createdAt: { $gte: last30d } }),

      // Views in time windows
      StoryLog.countDocuments({ action: "viewed", createdAt: { $gte: last24h } }),
      StoryLog.countDocuments({ action: "viewed", createdAt: { $gte: last7d } }),
      StoryLog.countDocuments({ action: "viewed", createdAt: { $gte: last30d } }),

      // Deleted
      StoryLog.countDocuments({ action: "deleted", createdAt: { $gte: last24h } }),

      // Unique creators (7d)
      StoryLog.distinct("storyUserId", { action: "created", createdAt: { $gte: last7d } }).then(ids => ids.length),

      // Avg views per story
      StoryLog.aggregate([
        { $match: { action: "viewed", createdAt: { $gte: last7d } } },
        { $group: { _id: "$storyId", views: { $sum: 1 } } },
        { $group: { _id: null, avg: { $avg: "$views" } } },
      ]).then(r => r[0]?.avg || 0),

      // Top creators (7d)
      StoryLog.aggregate([
        { $match: { action: "created", createdAt: { $gte: last7d } } },
        { $group: {
          _id: "$storyUserId",
          name: { $first: "$storyUserName" },
          count: { $sum: 1 },
        }},
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),

      // Recent activity log
      StoryLog.find()
        .sort({ createdAt: -1 })
        .limit(50)
        .lean()
        .then(logs => logs.map(l => ({
          id: l._id.toString(),
          action: l.action,
          storyId: l.storyId,
          storyUserName: l.storyUserName,
          actorUserName: l.actorUserName,
          storyText: l.storyText,
          storyListingTitle: l.storyListingTitle,
          viewerCount: l.viewerCount,
          uniqueViewers: l.uniqueViewers,
          storyAgeSeconds: l.storyAgeSeconds,
          timeToFirstView: l.timeToFirstView,
          createdAt: l.createdAt,
        }))),

      // Active stories with details
      Story.find({ expiresAt: { $gt: now } })
        .sort({ createdAt: -1 })
        .select("userId userName userAvatar text listingId listingTitle viewCount viewers expiresAt createdAt")
        .lean()
        .then(stories => stories.map(s => ({
          id: (s as any)._id.toString(),
          userId: s.userId,
          userName: s.userName,
          text: s.text,
          listingTitle: s.listingTitle,
          viewCount: s.viewCount || 0,
          uniqueViewers: (s.viewers || []).length,
          expiresAt: s.expiresAt,
          createdAt: s.createdAt,
          hoursLeft: Math.max(0, Math.round((new Date(s.expiresAt).getTime() - now.getTime()) / 3600000 * 10) / 10),
        }))),

      // Average time to first view
      StoryLog.aggregate([
        { $match: { action: "viewed", timeToFirstView: { $exists: true, $gt: 0 }, createdAt: { $gte: last7d } } },
        { $group: { _id: null, avg: { $avg: "$timeToFirstView" } } },
      ]).then(r => r[0]?.avg || 0),
    ]);

    // Daily creation trend (last 7 days)
    const dailyTrend = await StoryLog.aggregate([
      { $match: { action: "created", createdAt: { $gte: last7d } } },
      { $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
        created: { $sum: 1 },
      }},
      { $sort: { _id: 1 } },
    ]);

    const dailyViewsTrend = await StoryLog.aggregate([
      { $match: { action: "viewed", createdAt: { $gte: last7d } } },
      { $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
        views: { $sum: 1 },
      }},
      { $sort: { _id: 1 } },
    ]);

    return ok({
      overview: {
        activeStories,
        totalCreated: { day: totalCreated24h, week: totalCreated7d, month: totalCreated30d },
        totalViews: { day: totalViews24h, week: totalViews7d, month: totalViews30d },
        deletedToday: totalDeleted24h,
        uniqueCreators7d,
        avgViewsPerStory: Math.round(avgViewsPerStory * 10) / 10,
        avgTimeToFirstView: Math.round(avgTimeToFirstView),
      },
      topCreators,
      dailyTrend,
      dailyViewsTrend,
      activeStoriesList,
      recentLogs,
    });
  } catch (error) {
    return serverError(error, "GET /api/admin/stories");
  }
}
