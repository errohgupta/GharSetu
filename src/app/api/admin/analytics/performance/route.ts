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

// ─── Helpers ────────────────────────────────────────────────────────────────

function rateWebVital(
  name: string,
  value: number
): { rating: "good" | "needs-improvement" | "poor"; threshold: { good: number; poor: number } } {
  const thresholds: Record<string, { good: number; poor: number }> = {
    LCP: { good: 2500, poor: 4000 },
    FCP: { good: 1800, poor: 3000 },
    CLS: { good: 0.1, poor: 0.25 },
    FID: { good: 100, poor: 300 },
    TTFB: { good: 800, poor: 1800 },
  };

  const t = thresholds[name] || { good: 1000, poor: 3000 };
  const rating = value <= t.good ? "good" : value <= t.poor ? "needs-improvement" : "poor";
  return { rating, threshold: t };
}

// ─── GET /api/admin/analytics/performance ───────────────────────────────────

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
    const dateFilter = { timestamp: { $gte: from, $lte: now } };

    const [
      webVitalsRaw,
      apiEndpointsRaw,
      topErrorsRaw,
      errorTimelineRaw,
      slowestPagesRaw,
    ] = await Promise.all([
      // Core Web Vitals from performance_metric events
      AnalyticsEvent.aggregate([
        {
          $match: {
            eventType: "performance_metric",
            ...dateFilter,
            "properties.metricName": { $exists: true },
          },
        },
        {
          $group: {
            _id: "$properties.metricName",
            avgValue: { $avg: "$properties.metricValue" },
            p75Value: {
              $percentile: {
                input: "$properties.metricValue",
                p: [0.75],
                method: "approximate",
              },
            },
            count: { $sum: 1 },
          },
        },
        { $project: { name: "$_id", avgValue: 1, p75Value: 1, count: 1, _id: 0 } },
      ] as any[]).catch(() => []),

      // API response times by endpoint
      AnalyticsEvent.aggregate([
        {
          $match: {
            eventType: "api_request",
            ...dateFilter,
            "properties.endpoint": { $exists: true },
          },
        },
        {
          $group: {
            _id: "$properties.endpoint",
            avgResponseTime: { $avg: "$properties.responseTime" },
            p95ResponseTime: {
              $percentile: {
                input: "$properties.responseTime",
                p: [0.95],
                method: "approximate",
              },
            },
            requestCount: { $sum: 1 },
            errorCount: {
              $sum: {
                $cond: [
                  { $gte: [{ $ifNull: ["$properties.statusCode", 200] }, 400] },
                  1,
                  0,
                ],
              },
            },
          },
        },
        { $sort: { avgResponseTime: -1 } },
        { $limit: 20 },
        {
          $project: {
            endpoint: "$_id",
            avgResponseTime: 1,
            p95ResponseTime: { $arrayElemAt: ["$p95ResponseTime", 0] },
            requestCount: 1,
            errorRate: {
              $multiply: [{ $divide: ["$errorCount", { $max: ["$requestCount", 1] }] }, 100],
            },
            _id: 0,
          },
        },
      ] as any[]).catch(() => []),

      // Top errors
      AnalyticsEvent.aggregate([
        {
          $match: {
            eventType: { $in: ["js_error", "api_error", "error"] },
            ...dateFilter,
          },
        },
        {
          $group: {
            _id: { $ifNull: ["$properties.errorMessage", "$properties.message"] },
            count: { $sum: 1 },
            lastOccurrence: { $max: "$timestamp" },
            affectedUsers: { $addToSet: "$visitorId" },
            type: { $first: "$eventType" },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 20 },
        {
          $project: {
            message: "$_id",
            count: 1,
            lastOccurrence: 1,
            affectedUsers: { $size: "$affectedUsers" },
            type: {
              $cond: [{ $eq: ["$type", "js_error"] }, "js", "api"],
            },
            _id: 0,
          },
        },
      ]).catch(() => []),

      // Error rate timeline (daily)
      AnalyticsEvent.aggregate([
        {
          $match: {
            eventType: { $in: ["js_error", "api_error", "error"] },
            ...dateFilter,
          },
        },
        {
          $group: {
            _id: {
              date: { $dateToString: { format: "%Y-%m-%d", date: "$timestamp" } },
              type: "$eventType",
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { "_id.date": 1 } },
      ]).catch(() => []),

      // Slowest pages
      AnalyticsEvent.aggregate([
        {
          $match: {
            eventType: "performance_metric",
            "properties.metricName": "LCP",
            ...dateFilter,
            pageUrl: { $exists: true, $ne: null },
          },
        },
        {
          $group: {
            _id: "$pageUrl",
            avgLoadTime: { $avg: "$properties.metricValue" },
            p95LoadTime: {
              $percentile: {
                input: "$properties.metricValue",
                p: [0.95],
                method: "approximate",
              },
            },
          },
        },
        { $sort: { avgLoadTime: -1 } },
        { $limit: 10 },
        {
          $project: {
            url: "$_id",
            avgLoadTime: 1,
            p95LoadTime: { $arrayElemAt: ["$p95LoadTime", 0] },
            _id: 0,
          },
        },
      ] as any[]).catch(() => []),
    ]);

    // Process Web Vitals
    const vitalNames = ["LCP", "FCP", "CLS", "FID", "TTFB"];
    const vitalUnits: Record<string, string> = {
      LCP: "ms",
      FCP: "ms",
      CLS: "score",
      FID: "ms",
      TTFB: "ms",
    };

    const webVitalsMap: Record<string, number> = {};
    webVitalsRaw.forEach((v: any) => {
      webVitalsMap[v.name] = v.p75Value?.[0] ?? v.avgValue;
    });

    const webVitals = vitalNames.map((name) => {
      const value = webVitalsMap[name] ?? 0;
      const { rating, threshold } = rateWebVital(name, value);
      return {
        name,
        value: Math.round(value * 100) / 100,
        unit: vitalUnits[name] || "ms",
        rating,
        threshold,
      };
    });

    // Process error timeline
    const errorDates: Record<string, { jsErrors: number; apiErrors: number }> = {};
    errorTimelineRaw.forEach((e: any) => {
      const date = e._id.date;
      if (!errorDates[date]) errorDates[date] = { jsErrors: 0, apiErrors: 0 };
      if (e._id.type === "js_error") {
        errorDates[date].jsErrors += e.count;
      } else {
        errorDates[date].apiErrors += e.count;
      }
    });

    const errorRateTimeline = Object.entries(errorDates)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, counts]) => ({ date, ...counts }));

    // Process API endpoints
    const apiEndpoints = apiEndpointsRaw.map((ep: any) => ({
      endpoint: ep.endpoint,
      avgResponseTime: Math.round(ep.avgResponseTime * 10) / 10,
      p95ResponseTime: Math.round((ep.p95ResponseTime ?? ep.avgResponseTime * 1.5) * 10) / 10,
      requestCount: ep.requestCount,
      errorRate: Math.round(ep.errorRate * 10) / 10,
    }));

    // Process top errors
    const topErrors = topErrorsRaw.map((err: any) => ({
      message: err.message || "Unknown error",
      count: err.count,
      lastOccurrence: err.lastOccurrence?.toISOString() || now.toISOString(),
      affectedUsers: err.affectedUsers,
      type: err.type,
    }));

    // Process slowest pages
    const slowestPages = slowestPagesRaw.map((p: any) => ({
      url: p.url,
      avgLoadTime: Math.round(p.avgLoadTime),
      p95LoadTime: Math.round(p.p95LoadTime ?? p.avgLoadTime * 1.3),
    }));

    return ok({
      webVitals,
      apiEndpoints,
      topErrors,
      errorRateTimeline,
      slowestPages,
    });
  } catch (error) {
    return serverError(error, "GET /api/admin/analytics/performance");
  }
}
