import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { AnalyticsEvent } from "@/models/AnalyticsEvent";
import { requireAdmin } from "@/lib/api-middleware";
import { ok, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

// ─── Types ──────────────────────────────────────────────────────────────────

type RangeKey = "7d" | "30d" | "90d";

const RANGE_MS: Record<RangeKey, number> = {
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
  "90d": 90 * 24 * 60 * 60 * 1000,
};

// ─── GET /api/admin/analytics/search ────────────────────────────────────────

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const url = new URL(req.url);
    const rangeParam = (url.searchParams.get("range") || "7d") as RangeKey;
    const rangeMs = RANGE_MS[rangeParam] || RANGE_MS["7d"];

    const now = new Date();
    const from = new Date(now.getTime() - rangeMs);
    const previousFrom = new Date(from.getTime() - rangeMs);

    const searchFilter = {
      eventType: { $in: ["search_performed", "search_no_results", "search_result_clicked", "search_filter_applied"] },
      timestamp: { $gte: from, $lte: now },
    };

    // Run all aggregations in parallel
    const [
      topQueriesRaw,
      zeroResultsRaw,
      totalSearches,
      uniqueSearchers,
      filterUsageRaw,
      dailyVolumeRaw,
      clickedSearches,
      previousPeriodSearches,
      previousTopQueriesRaw,
    ] = await Promise.all([
      // Top queries with result counts and clicks
      AnalyticsEvent.aggregate([
        {
          $match: {
            eventType: "search_performed",
            timestamp: { $gte: from, $lte: now },
            "properties.query": { $exists: true, $ne: "" },
          },
        },
        {
          $group: {
            _id: { $toLower: "$properties.query" },
            count: { $sum: 1 },
            avgResults: { $avg: { $ifNull: ["$properties.resultCount", 0] } },
            sessions: { $addToSet: "$sessionId" },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 30 },
        {
          $project: {
            query: "$_id",
            count: 1,
            avgResults: { $round: ["$avgResults", 0] },
            uniqueSessions: { $size: "$sessions" },
            _id: 0,
          },
        },
      ]),

      // Zero-result searches
      AnalyticsEvent.aggregate([
        {
          $match: {
            eventType: "search_no_results",
            timestamp: { $gte: from, $lte: now },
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

      // Total searches
      AnalyticsEvent.countDocuments({
        eventType: "search_performed",
        timestamp: { $gte: from, $lte: now },
      }),

      // Unique searchers
      AnalyticsEvent.distinct("visitorId", {
        eventType: "search_performed",
        timestamp: { $gte: from, $lte: now },
      }).then((ids: string[]) => ids.length),

      // Filter usage
      AnalyticsEvent.aggregate([
        {
          $match: {
            eventType: "search_filter_applied",
            timestamp: { $gte: from, $lte: now },
            "properties.filterName": { $exists: true },
          },
        },
        {
          $group: {
            _id: "$properties.filterName",
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 10 },
        { $project: { filter: "$_id", count: 1, _id: 0 } },
      ]),

      // Daily search volume
      AnalyticsEvent.aggregate([
        {
          $match: {
            eventType: "search_performed",
            timestamp: { $gte: from, $lte: now },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$timestamp" },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $project: { date: "$_id", count: 1, _id: 0 } },
      ]),

      // Clicked searches (for CTR)
      AnalyticsEvent.aggregate([
        {
          $match: {
            eventType: "search_result_clicked",
            timestamp: { $gte: from, $lte: now },
            "properties.query": { $exists: true, $ne: "" },
          },
        },
        {
          $group: {
            _id: { $toLower: "$properties.query" },
            clicks: { $sum: 1 },
          },
        },
        { $project: { query: "$_id", clicks: 1, _id: 0 } },
      ]),

      // Previous period total searches (for trending comparison)
      AnalyticsEvent.countDocuments({
        eventType: "search_performed",
        timestamp: { $gte: previousFrom, $lt: from },
      }),

      // Previous period top queries (for trending)
      AnalyticsEvent.aggregate([
        {
          $match: {
            eventType: "search_performed",
            timestamp: { $gte: previousFrom, $lt: from },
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
        { $limit: 50 },
        { $project: { query: "$_id", count: 1, _id: 0 } },
      ]),
    ]);

    // Build click map for CTR calculation
    const clickMap: Record<string, number> = {};
    clickedSearches.forEach((c: any) => {
      clickMap[c.query] = c.clicks;
    });

    // Build previous period map for trending
    const previousMap: Record<string, number> = {};
    previousTopQueriesRaw.forEach((q: any) => {
      previousMap[q.query] = q.count;
    });

    // Top queries with CTR
    const topQueries = topQueriesRaw.map((q: any) => ({
      query: q.query,
      count: q.count,
      avgResults: q.avgResults,
      ctr: q.count > 0 ? Math.round(((clickMap[q.query] || 0) / q.count) * 1000) / 10 : 0,
    }));

    // Trending: queries with biggest increase vs previous period
    const trending = topQueriesRaw
      .map((q: any) => {
        const prev = previousMap[q.query] || 0;
        const change = prev > 0 ? Math.round(((q.count - prev) / prev) * 100) : q.count > 0 ? 100 : 0;
        return {
          query: q.query,
          count: q.count,
          previousCount: prev,
          change,
        };
      })
      .sort((a: any, b: any) => b.change - a.change)
      .slice(0, 15);

    // Average results per search
    const avgResultsPerSearch =
      topQueriesRaw.length > 0
        ? topQueriesRaw.reduce((sum: number, q: any) => sum + q.avgResults, 0) / topQueriesRaw.length
        : 0;

    // Conversion rate: clicks / searches
    const totalClicks = clickedSearches.reduce((sum: number, c: any) => sum + c.clicks, 0);
    const conversionRate = totalSearches > 0 ? (totalClicks / totalSearches) * 100 : 0;

    return ok({
      topQueries,
      zeroResults: zeroResultsRaw,
      trending,
      conversionRate: Math.round(conversionRate * 10) / 10,
      totalSearches,
      uniqueSearchers,
      avgResultsPerSearch: Math.round(avgResultsPerSearch * 10) / 10,
      filtersUsage: filterUsageRaw,
      searchVolume: dailyVolumeRaw,
    });
  } catch (error) {
    return serverError(error, "GET /api/admin/analytics/search");
  }
}
