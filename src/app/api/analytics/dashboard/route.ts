import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { AnalyticsEvent } from "@/models/AnalyticsEvent";
import { Session } from "@/models/Session";
import { Visitor } from "@/models/Visitor";
import { DailyStats } from "@/models/DailyStats";
import { Listing } from "@/models/Listing";
import { requireAdmin } from "@/lib/api-middleware";
import { ok, fail, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

// ─── Types ───────────────────────────────────────────────────────────────────

type RangeKey = "24h" | "7d" | "30d" | "90d";

interface PeriodMetrics {
  visitors: number;
  sessions: number;
  pageViews: number;
  signups: number;
  listings: number;
  searches: number;
  avgSessionDuration: number;
  bounceRate: number;
  engagedSessions: number;
  messagessSent: number;
  phoneReveals: number;
  whatsappClicks: number;
  dealsCompleted: number;
}

interface ComparisonMetric {
  current: number;
  previous: number;
  changePercent: number;
}

interface DashboardResponse {
  range: RangeKey;
  from: string;
  to: string;
  metrics: PeriodMetrics;
  comparison?: {
    visitors: ComparisonMetric;
    sessions: ComparisonMetric;
    pageViews: ComparisonMetric;
    signups: ComparisonMetric;
    listings: ComparisonMetric;
    searches: ComparisonMetric;
    avgSessionDuration: ComparisonMetric;
    bounceRate: ComparisonMetric;
  };
  topPages: Array<{ url: string; views: number; title?: string }>;
  topSearches: Array<{ query: string; count: number }>;
  topCategories: Array<{ category: string; views: number }>;
  topCities: Array<{ city: string; visitors: number }>;
  deviceBreakdown: { mobile: number; desktop: number; tablet: number };
  trafficSources: Array<{ source: string; visitors: number }>;
  dailyTimeline: Array<{
    date: string;
    visitors: number;
    sessions: number;
    pageViews: number;
  }>;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const RANGE_MS: Record<RangeKey, number> = {
  "24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
  "90d": 90 * 24 * 60 * 60 * 1000,
};

function calcComparison(current: number, previous: number): ComparisonMetric {
  const changePercent =
    previous === 0
      ? current > 0
        ? 100
        : 0
      : Math.round(((current - previous) / previous) * 100);
  return { current, previous, changePercent };
}

async function computeMetrics(from: Date, to: Date): Promise<PeriodMetrics> {
  const eventFilter = { timestamp: { $gte: from, $lte: to } };
  const sessionFilter = { startedAt: { $gte: from, $lte: to } };

  const [
    visitors,
    sessions,
    pageViews,
    signups,
    listings,
    searches,
    sessionStats,
    messagessSent,
    phoneReveals,
    whatsappClicks,
    dealsCompleted,
  ] = await Promise.all([
    AnalyticsEvent.distinct("visitorId", eventFilter).then(
      (ids: string[]) => ids.length
    ),
    Session.countDocuments(sessionFilter),
    AnalyticsEvent.countDocuments({ ...eventFilter, eventType: "page_view" }),
    AnalyticsEvent.countDocuments({
      ...eventFilter,
      eventType: "signup_completed",
    }),
    AnalyticsEvent.countDocuments({
      ...eventFilter,
      eventType: "listing_created",
    }),
    AnalyticsEvent.countDocuments({
      ...eventFilter,
      eventType: "search_performed",
    }),
    Session.aggregate([
      { $match: sessionFilter },
      {
        $group: {
          _id: null,
          avgDuration: { $avg: "$durationSeconds" },
          totalBounce: {
            $sum: { $cond: [{ $eq: ["$bounce", true] }, 1, 0] },
          },
          totalEngaged: {
            $sum: { $cond: [{ $eq: ["$engaged", true] }, 1, 0] },
          },
          total: { $sum: 1 },
        },
      },
    ]),
    AnalyticsEvent.countDocuments({
      ...eventFilter,
      eventType: "chat_message_sent",
    }),
    AnalyticsEvent.countDocuments({
      ...eventFilter,
      eventType: "phone_revealed",
    }),
    AnalyticsEvent.countDocuments({
      ...eventFilter,
      eventType: "whatsapp_clicked",
    }),
    AnalyticsEvent.countDocuments({
      ...eventFilter,
      eventType: "deal_completed",
    }),
  ]);

  const stats = sessionStats[0] || {
    avgDuration: 0,
    totalBounce: 0,
    totalEngaged: 0,
    total: 0,
  };

  return {
    visitors,
    sessions,
    pageViews,
    signups,
    listings,
    searches,
    avgSessionDuration: Math.round(stats.avgDuration || 0),
    bounceRate:
      stats.total > 0
        ? Math.round((stats.totalBounce / stats.total) * 100)
        : 0,
    engagedSessions: stats.totalEngaged,
    messagessSent,
    phoneReveals,
    whatsappClicks,
    dealsCompleted,
  };
}

// ─── GET handler ─────────────────────────────────────────────────────────────

export async function GET(req: NextRequest) {
  try {
    // Admin-only
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const { searchParams } = new URL(req.url);
    const range = (searchParams.get("range") || "24h") as RangeKey;
    const compare = searchParams.get("compare") === "true";

    if (!RANGE_MS[range]) {
      return fail("Invalid range. Use: 24h, 7d, 30d, or 90d");
    }

    const now = new Date();
    const rangeMs = RANGE_MS[range];
    const from = new Date(now.getTime() - rangeMs);
    const to = now;

    // Previous period for comparison
    const prevFrom = new Date(from.getTime() - rangeMs);
    const prevTo = new Date(from.getTime() - 1);

    // Compute current period metrics
    const metrics = await computeMetrics(from, to);

    // Comparison (optional)
    let comparison: DashboardResponse["comparison"] | undefined;
    if (compare) {
      const prev = await computeMetrics(prevFrom, prevTo);
      comparison = {
        visitors: calcComparison(metrics.visitors, prev.visitors),
        sessions: calcComparison(metrics.sessions, prev.sessions),
        pageViews: calcComparison(metrics.pageViews, prev.pageViews),
        signups: calcComparison(metrics.signups, prev.signups),
        listings: calcComparison(metrics.listings, prev.listings),
        searches: calcComparison(metrics.searches, prev.searches),
        avgSessionDuration: calcComparison(
          metrics.avgSessionDuration,
          prev.avgSessionDuration
        ),
        bounceRate: calcComparison(metrics.bounceRate, prev.bounceRate),
      };
    }

    const eventFilter = { timestamp: { $gte: from, $lte: to } };

    // Run aggregation queries in parallel
    const [
      topPages,
      topSearches,
      topCategories,
      topCities,
      deviceBreakdownRaw,
      trafficSourcesRaw,
      dailyTimelineRaw,
    ] = await Promise.all([
      // Top pages
      AnalyticsEvent.aggregate([
        { $match: { ...eventFilter, eventType: "page_view", pageUrl: { $ne: null } } },
        { $group: { _id: "$pageUrl", views: { $sum: 1 } } },
        { $sort: { views: -1 } },
        { $limit: 20 },
        { $project: { url: "$_id", views: 1, _id: 0 } },
      ]),

      // Top searches
      AnalyticsEvent.aggregate([
        {
          $match: {
            ...eventFilter,
            eventType: "search_performed",
            "properties.query": { $exists: true, $ne: "" },
          },
        },
        {
          $group: {
            _id: { $toLower: "$properties.query" },
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 20 },
        { $project: { query: "$_id", count: 1, _id: 0 } },
      ]),

      // Top categories (from listing_viewed events)
      AnalyticsEvent.aggregate([
        {
          $match: {
            ...eventFilter,
            eventType: "listing_viewed",
            "properties.category": { $exists: true, $ne: "" },
          },
        },
        {
          $group: {
            _id: "$properties.category",
            views: { $sum: 1 },
          },
        },
        { $sort: { views: -1 } },
        { $limit: 10 },
        { $project: { category: "$_id", views: 1, _id: 0 } },
      ]),

      // Top cities
      AnalyticsEvent.aggregate([
        {
          $match: {
            ...eventFilter,
            city: { $exists: true, $ne: "" },
          },
        },
        {
          $group: {
            _id: "$city",
            visitors: { $addToSet: "$visitorId" },
          },
        },
        {
          $project: {
            city: "$_id",
            visitors: { $size: "$visitors" },
            _id: 0,
          },
        },
        { $sort: { visitors: -1 } },
        { $limit: 10 },
      ]),

      // Device breakdown
      AnalyticsEvent.aggregate([
        {
          $match: {
            ...eventFilter,
            eventType: "page_view",
            deviceType: { $exists: true },
          },
        },
        {
          $group: {
            _id: "$deviceType",
            count: { $addToSet: "$visitorId" },
          },
        },
        { $project: { type: "$_id", count: { $size: "$count" }, _id: 0 } },
      ]),

      // Traffic sources (from session UTM or referrer)
      Session.aggregate([
        {
          $match: {
            startedAt: { $gte: from, $lte: to },
          },
        },
        {
          $project: {
            source: {
              $cond: {
                if: {
                  $and: [
                    { $ne: ["$utmSource", null] },
                    { $ne: ["$utmSource", ""] },
                  ],
                },
                then: "$utmSource",
                else: {
                  $cond: {
                    if: {
                      $and: [
                        { $ne: ["$entryReferrer", null] },
                        { $ne: ["$entryReferrer", ""] },
                      ],
                    },
                    then: "$entryReferrer",
                    else: "direct",
                  },
                },
              },
            },
            visitorId: 1,
          },
        },
        {
          $group: {
            _id: "$source",
            visitors: { $addToSet: "$visitorId" },
          },
        },
        {
          $project: {
            source: "$_id",
            visitors: { $size: "$visitors" },
            _id: 0,
          },
        },
        { $sort: { visitors: -1 } },
        { $limit: 10 },
      ]),

      // Daily timeline
      AnalyticsEvent.aggregate([
        { $match: eventFilter },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$timestamp" },
            },
            visitors: { $addToSet: "$visitorId" },
            sessions: { $addToSet: "$sessionId" },
            pageViews: {
              $sum: {
                $cond: [{ $eq: ["$eventType", "page_view"] }, 1, 0],
              },
            },
          },
        },
        {
          $project: {
            date: "$_id",
            visitors: { $size: "$visitors" },
            sessions: { $size: "$sessions" },
            pageViews: 1,
            _id: 0,
          },
        },
        { $sort: { date: 1 } },
      ]),
    ]);

    // Build device breakdown object
    const deviceBreakdown = { mobile: 0, desktop: 0, tablet: 0 };
    for (const d of deviceBreakdownRaw) {
      if (d.type === "mobile") deviceBreakdown.mobile = d.count;
      else if (d.type === "desktop") deviceBreakdown.desktop = d.count;
      else if (d.type === "tablet") deviceBreakdown.tablet = d.count;
    }

    // Enrich topPages with listing titles
    const listingIds = topPages
      .map((p: any) => p.url?.match(/\/listing\/([a-f0-9]{24})/)?.[1])
      .filter(Boolean);
    if (listingIds.length > 0) {
      const listings = await Listing.find(
        { _id: { $in: listingIds } },
        { title: 1 }
      ).lean();
      const titleMap = new Map(listings.map((l: any) => [l._id.toString(), l.title]));
      for (const page of topPages as any[]) {
        const id = page.url?.match(/\/listing\/([a-f0-9]{24})/)?.[1];
        if (id && titleMap.has(id)) page.title = titleMap.get(id);
      }
    }

    const data: DashboardResponse = {
      range,
      from: from.toISOString(),
      to: to.toISOString(),
      metrics,
      ...(comparison ? { comparison } : {}),
      topPages,
      topSearches,
      topCategories,
      topCities,
      deviceBreakdown,
      trafficSources: trafficSourcesRaw,
      dailyTimeline: dailyTimelineRaw,
    };

    return ok(data, 200, {
      "Cache-Control": "private, max-age=30, stale-while-revalidate=60",
    });
  } catch (error) {
    return serverError(error, "GET /api/analytics/dashboard");
  }
}
