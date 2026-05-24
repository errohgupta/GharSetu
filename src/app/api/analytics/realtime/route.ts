import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { AnalyticsEvent } from "@/models/AnalyticsEvent";
import { Session } from "@/models/Session";
import { requireAdmin } from "@/lib/api-middleware";
import { ok, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

// ─── Types ───────────────────────────────────────────────────────────────────

interface ComparisonMetric {
  value: number;
  changePercent: number;
}

interface RealtimeResponse {
  activeVisitors: number;
  activeSessions: number;
  todayStats: {
    visitors: number;
    sessions: number;
    signups: number;
    listings: number;
    pageViews: number;
    searches: number;
  };
  yesterdayComparison: {
    visitors: ComparisonMetric;
    sessions: ComparisonMetric;
    signups: ComparisonMetric;
    listings: ComparisonMetric;
    pageViews: ComparisonMetric;
    searches: ComparisonMetric;
  };
  topPagesNow: Array<{ url: string; activeVisitors: number }>;
  topSearchesToday: Array<{ query: string; count: number }>;
  recentActivity: Array<{
    type: string;
    description: string;
    timestamp: string;
    userId?: string;
    visitorId: string;
  }>;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function calcChange(current: number, previous: number): ComparisonMetric {
  const changePercent =
    previous === 0 ? (current > 0 ? 100 : 0) : Math.round(((current - previous) / previous) * 100);
  return { value: current, changePercent };
}

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

const ACTIVITY_DESCRIPTIONS: Record<string, string> = {
  page_view: "Viewed a page",
  search_performed: "Performed a search",
  listing_viewed: "Viewed a listing",
  listing_created: "Created a listing",
  signup_completed: "Signed up",
  login_success: "Logged in",
  chat_message_sent: "Sent a message",
  deal_completed: "Completed a deal",
  phone_revealed: "Revealed phone number",
  whatsapp_clicked: "Clicked WhatsApp",
  listing_favorited: "Favorited a listing",
  listing_shared: "Shared a listing",
  feedback_submitted: "Submitted feedback",
};

// ─── GET handler ─────────────────────────────────────────────────────────────

export async function GET(req: NextRequest) {
  try {
    // Admin-only
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const now = new Date();
    const fiveMinAgo = new Date(now.getTime() - 5 * 60 * 1000);

    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);

    const yesterdayStart = new Date(todayStart);
    yesterdayStart.setDate(yesterdayStart.getDate() - 1);
    const yesterdayEnd = new Date(todayEnd);
    yesterdayEnd.setDate(yesterdayEnd.getDate() - 1);

    // Run all queries in parallel
    const [
      activeVisitors,
      activeSessions,
      todayVisitors,
      todaySessionCount,
      todaySignups,
      todayListings,
      todayPageViews,
      todaySearches,
      yesterdayVisitors,
      yesterdaySessionCount,
      yesterdaySignups,
      yesterdayListings,
      yesterdayPageViews,
      yesterdaySearches,
      topPagesNowRaw,
      topSearchesRaw,
      recentActivityRaw,
    ] = await Promise.all([
      // Active visitors (distinct visitorId in last 5 min)
      AnalyticsEvent.distinct("visitorId", {
        timestamp: { $gte: fiveMinAgo },
      }).then((ids: string[]) => ids.length),

      // Active sessions
      Session.countDocuments({
        isActive: true,
        endedAt: { $gte: fiveMinAgo },
      }),

      // Today: unique visitors
      AnalyticsEvent.distinct("visitorId", {
        timestamp: { $gte: todayStart, $lte: todayEnd },
      }).then((ids: string[]) => ids.length),

      // Today: sessions
      Session.countDocuments({
        startedAt: { $gte: todayStart, $lte: todayEnd },
      }),

      // Today: signups
      AnalyticsEvent.countDocuments({
        eventType: "signup_completed",
        timestamp: { $gte: todayStart, $lte: todayEnd },
      }),

      // Today: listings created
      AnalyticsEvent.countDocuments({
        eventType: "listing_created",
        timestamp: { $gte: todayStart, $lte: todayEnd },
      }),

      // Today: page views
      AnalyticsEvent.countDocuments({
        eventType: "page_view",
        timestamp: { $gte: todayStart, $lte: todayEnd },
      }),

      // Today: searches
      AnalyticsEvent.countDocuments({
        eventType: "search_performed",
        timestamp: { $gte: todayStart, $lte: todayEnd },
      }),

      // Yesterday comparisons
      AnalyticsEvent.distinct("visitorId", {
        timestamp: { $gte: yesterdayStart, $lte: yesterdayEnd },
      }).then((ids: string[]) => ids.length),

      Session.countDocuments({
        startedAt: { $gte: yesterdayStart, $lte: yesterdayEnd },
      }),

      AnalyticsEvent.countDocuments({
        eventType: "signup_completed",
        timestamp: { $gte: yesterdayStart, $lte: yesterdayEnd },
      }),

      AnalyticsEvent.countDocuments({
        eventType: "listing_created",
        timestamp: { $gte: yesterdayStart, $lte: yesterdayEnd },
      }),

      AnalyticsEvent.countDocuments({
        eventType: "page_view",
        timestamp: { $gte: yesterdayStart, $lte: yesterdayEnd },
      }),

      AnalyticsEvent.countDocuments({
        eventType: "search_performed",
        timestamp: { $gte: yesterdayStart, $lte: yesterdayEnd },
      }),

      // Top pages now (last 5 min)
      AnalyticsEvent.aggregate([
        {
          $match: {
            eventType: "page_view",
            timestamp: { $gte: fiveMinAgo },
            pageUrl: { $ne: null },
          },
        },
        {
          $group: {
            _id: "$pageUrl",
            visitors: { $addToSet: "$visitorId" },
          },
        },
        { $project: { url: "$_id", activeVisitors: { $size: "$visitors" } } },
        { $sort: { activeVisitors: -1 } },
        { $limit: 10 },
      ]),

      // Top searches today
      AnalyticsEvent.aggregate([
        {
          $match: {
            eventType: "search_performed",
            timestamp: { $gte: todayStart, $lte: todayEnd },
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

      // Recent activity (last 50 events, excluding page_view noise)
      AnalyticsEvent.find({
        timestamp: { $gte: new Date(now.getTime() - 30 * 60 * 1000) },
        eventType: {
          $in: [
            "listing_created",
            "listing_viewed",
            "signup_completed",
            "login_success",
            "chat_message_sent",
            "deal_completed",
            "phone_revealed",
            "whatsapp_clicked",
            "search_performed",
            "listing_favorited",
            "listing_shared",
            "feedback_submitted",
          ],
        },
      })
        .sort({ timestamp: -1 })
        .limit(50)
        .lean(),
    ]);

    const data: RealtimeResponse = {
      activeVisitors,
      activeSessions,
      todayStats: {
        visitors: todayVisitors,
        sessions: todaySessionCount,
        signups: todaySignups,
        listings: todayListings,
        pageViews: todayPageViews,
        searches: todaySearches,
      },
      yesterdayComparison: {
        visitors: calcChange(todayVisitors, yesterdayVisitors),
        sessions: calcChange(todaySessionCount, yesterdaySessionCount),
        signups: calcChange(todaySignups, yesterdaySignups),
        listings: calcChange(todayListings, yesterdayListings),
        pageViews: calcChange(todayPageViews, yesterdayPageViews),
        searches: calcChange(todaySearches, yesterdaySearches),
      },
      topPagesNow: topPagesNowRaw.map((p: any) => ({
        url: p.url,
        activeVisitors: p.activeVisitors,
      })),
      topSearchesToday: topSearchesRaw,
      recentActivity: recentActivityRaw.map((e: any) => ({
        type: e.eventType,
        description:
          ACTIVITY_DESCRIPTIONS[e.eventType] || e.eventType.replace(/_/g, " "),
        timestamp: e.timestamp.toISOString(),
        ...(e.userId ? { userId: e.userId } : {}),
        visitorId: e.visitorId,
      })),
    };

    return ok(data, 200, {
      "Cache-Control": "no-store, max-age=0",
    });
  } catch (error) {
    return serverError(error, "GET /api/analytics/realtime");
  }
}
