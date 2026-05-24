import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { AnalyticsEvent } from "@/models/AnalyticsEvent";
import { requireAdmin } from "@/lib/api-middleware";
import { ok, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

// ─── GET /api/admin/system/api-logs ─────────────────────────────────────────

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get("page") || "1", 10);
    const limit = Math.min(parseInt(url.searchParams.get("limit") || "50", 10), 100);
    const method = url.searchParams.get("method"); // GET, POST, etc.
    const statusRange = url.searchParams.get("statusRange"); // 2xx, 3xx, 4xx, 5xx
    const urlPattern = url.searchParams.get("urlPattern");
    const minResponseTime = parseInt(url.searchParams.get("minResponseTime") || "0", 10);

    // Build filter
    const filter: Record<string, any> = {
      eventType: "api_request",
    };

    if (method) {
      filter["properties.method"] = method.toUpperCase();
    }

    if (statusRange) {
      const base = parseInt(statusRange.replace("xx", "00"), 10);
      filter["properties.statusCode"] = { $gte: base, $lt: base + 100 };
    }

    if (urlPattern) {
      filter["properties.url"] = { $regex: urlPattern, $options: "i" };
    }

    if (minResponseTime > 0) {
      filter["properties.responseTime"] = { $gte: minResponseTime };
    }

    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      AnalyticsEvent.find(filter)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AnalyticsEvent.countDocuments(filter),
    ]);

    const formatted = logs.map((log) => ({
      id: log._id,
      timestamp: log.timestamp,
      method: log.properties?.method || "GET",
      url: log.properties?.url || log.pageUrl || "unknown",
      statusCode: log.properties?.statusCode || 200,
      responseTime: log.properties?.responseTime || 0,
      ip: log.ipAddress || "unknown",
      userId: log.userId || null,
      userAgent: log.properties?.userAgent || null,
    }));

    return ok({
      logs: formatted,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return serverError(error, "system/api-logs");
  }
}
