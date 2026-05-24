import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api-middleware";
import { connectDB } from "@/lib/db";
import { VoiceSearchLog } from "@/models/VoiceSearchLog";
import { ok, fail, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

function getPeriodFilter(period: string): Date {
  const now = new Date();
  switch (period) {
    case "today":
      return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    case "week":
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    case "month":
      return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    default:
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || "stats";
    const period = searchParams.get("period") || "week";
    const since = getPeriodFilter(period);

    if (type === "stats") {
      const [total, success, failed, langEn, langHi, uniqueUsers, avgPipeline] = await Promise.all([
        VoiceSearchLog.countDocuments({ createdAt: { $gte: since } }),
        VoiceSearchLog.countDocuments({ createdAt: { $gte: since }, status: "success" }),
        VoiceSearchLog.countDocuments({ createdAt: { $gte: since }, status: { $ne: "success" } }),
        VoiceSearchLog.countDocuments({ createdAt: { $gte: since }, languageRequested: /en/i }),
        VoiceSearchLog.countDocuments({ createdAt: { $gte: since }, languageRequested: /hi/i }),
        VoiceSearchLog.distinct("userId", { createdAt: { $gte: since }, userId: { $ne: null } }),
        VoiceSearchLog.aggregate([
          { $match: { createdAt: { $gte: since } } },
          {
            $group: {
              _id: null,
              avgDuration: { $avg: "$duration" },
              avgConfidence: { $avg: { $cond: [{ $eq: ["$status", "success"] }, "$confidence", null] } },
            },
          },
        ]),
      ]);

      const avg = avgPipeline[0] || { avgDuration: 0, avgConfidence: 0 };

      return ok({
        total,
        success,
        failed,
        successRate: total > 0 ? Math.round((success / total) * 100) : 0,
        avgDuration: Math.round((avg.avgDuration || 0) / 100) / 10,
        avgConfidence: Math.round((avg.avgConfidence || 0) * 100) / 100,
        languageSplit: { en: langEn, hi: langHi },
        uniqueUsers: uniqueUsers.length,
      });
    }

    if (type === "logs") {
      const page = parseInt(searchParams.get("page") || "1");
      const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 50);
      const statusFilter = searchParams.get("status");
      const langFilter = searchParams.get("language");

      const filter: Record<string, any> = { createdAt: { $gte: since } };
      if (statusFilter) filter.status = statusFilter;
      if (langFilter) filter.languageRequested = new RegExp(langFilter, "i");

      const logs = await VoiceSearchLog.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean();

      const totalCount = await VoiceSearchLog.countDocuments(filter);

      return ok({ logs, total: totalCount, page, pages: Math.ceil(totalCount / limit) });
    }

    if (type === "top-searches") {
      const limit = parseInt(searchParams.get("limit") || "20");
      const topSearches = await VoiceSearchLog.aggregate([
        { $match: { createdAt: { $gte: since }, status: "success", transcript: { $ne: "" } } },
        {
          $group: {
            _id: { $toLower: "$transcript" },
            count: { $sum: 1 },
            avgConfidence: { $avg: "$confidence" },
            successCount: { $sum: { $cond: [{ $eq: ["$searchExecuted", true] }, 1, 0] } },
          },
        },
        { $sort: { count: -1 } },
        { $limit: limit },
        {
          $project: {
            transcript: "$_id",
            count: 1,
            avgConfidence: { $round: ["$avgConfidence", 2] },
            successRate: {
              $round: [{ $multiply: [{ $divide: ["$successCount", { $max: ["$count", 1] }] }, 100] }, 0],
            },
          },
        },
      ]);

      return ok(topSearches);
    }

    if (type === "failures") {
      const failures = await VoiceSearchLog.aggregate([
        { $match: { createdAt: { $gte: since }, status: { $ne: "success" } } },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            commonBrowser: { $first: "$device.browser" },
            commonOS: { $first: "$device.os" },
          },
        },
        { $sort: { count: -1 } },
      ]);

      const total = failures.reduce((acc, f) => acc + f.count, 0);
      return ok(
        failures.map((f) => ({
          errorType: f._id,
          count: f.count,
          percentage: total > 0 ? Math.round((f.count / total) * 100) : 0,
          commonDevice: `${f.commonOS || "Unknown"} ${f.commonBrowser || ""}`.trim(),
        }))
      );
    }

    return fail("Invalid type");
  } catch (error) {
    return serverError(error, "GET /api/admin/voice-analytics");
  }
}
