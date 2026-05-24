import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { AnalyticsEvent } from "@/models/AnalyticsEvent";
import { requireAdmin } from "@/lib/api-middleware";
import { ok, fail, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

// ─── GET /api/admin/system/errors ───────────────────────────────────────────

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get("page") || "1", 10);
    const limit = Math.min(parseInt(url.searchParams.get("limit") || "50", 10), 100);
    const errorType = url.searchParams.get("errorType"); // js, api
    const resolved = url.searchParams.get("resolved"); // true, false
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");

    // Build filter
    const filter: Record<string, any> = {
      eventType: { $in: ["error_occurred", "api_error"] },
    };

    if (errorType === "js") {
      filter.eventType = "error_occurred";
    } else if (errorType === "api") {
      filter.eventType = "api_error";
    }

    if (resolved === "true") {
      filter["properties.resolved"] = true;
    } else if (resolved === "false") {
      filter["properties.resolved"] = { $ne: true };
    }

    if (from || to) {
      filter.timestamp = {};
      if (from) filter.timestamp.$gte = new Date(from);
      if (to) filter.timestamp.$lte = new Date(to);
    }

    const skip = (page - 1) * limit;

    const [errors, total, errorFrequency, topErrors] = await Promise.all([
      // Recent errors
      AnalyticsEvent.find(filter)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AnalyticsEvent.countDocuments(filter),

      // Error frequency (last 24 hours, grouped by hour)
      AnalyticsEvent.aggregate([
        {
          $match: {
            eventType: { $in: ["error_occurred", "api_error"] },
            timestamp: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
          },
        },
        {
          $group: {
            _id: {
              hour: { $hour: "$timestamp" },
              day: { $dayOfMonth: "$timestamp" },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { "_id.day": 1, "_id.hour": 1 } },
      ]),

      // Top recurring errors
      AnalyticsEvent.aggregate([
        {
          $match: {
            eventType: { $in: ["error_occurred", "api_error"] },
            timestamp: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
          },
        },
        {
          $group: {
            _id: "$properties.message",
            count: { $sum: 1 },
            lastOccurred: { $max: "$timestamp" },
            errorType: { $first: "$eventType" },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
    ]);

    // Build 24-hour frequency array
    const now = new Date();
    const frequencyMap = new Map<string, number>();
    errorFrequency.forEach((item: any) => {
      frequencyMap.set(`${item._id.day}-${item._id.hour}`, item.count);
    });

    const hourlyFrequency = Array.from({ length: 24 }, (_, i) => {
      const hour = new Date(now.getTime() - (23 - i) * 60 * 60 * 1000);
      const key = `${hour.getDate()}-${hour.getHours()}`;
      return {
        hour: `${hour.getHours().toString().padStart(2, "0")}:00`,
        count: frequencyMap.get(key) || 0,
      };
    });

    const formatted = errors.map((err) => ({
      id: err._id,
      timestamp: err.timestamp,
      errorType: err.eventType === "api_error" ? "API" : "JS",
      message: err.properties?.message || "Unknown error",
      url: err.pageUrl || err.properties?.endpoint || "unknown",
      userId: err.userId || null,
      stackTrace: err.properties?.stackTrace || null,
      resolved: err.properties?.resolved || false,
      statusCode: err.properties?.statusCode || null,
    }));

    return ok({
      errors: formatted,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      hourlyFrequency,
      topErrors: topErrors.map((e: any) => ({
        message: e._id || "Unknown",
        count: e.count,
        lastOccurred: e.lastOccurred,
        errorType: e.errorType === "api_error" ? "API" : "JS",
      })),
    });
  } catch (error) {
    return serverError(error, "system/errors");
  }
}

// ─── PATCH /api/admin/system/errors ─────────────────────────────────────────

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const body = await req.json();
    const { id, resolved } = body;

    if (!id) {
      return fail("Missing error ID");
    }

    await AnalyticsEvent.findByIdAndUpdate(id, {
      $set: { "properties.resolved": resolved !== false },
    });

    const { ActivityLog } = await import("@/models/ActivityLog");
    ActivityLog.create({
      action: resolved !== false ? "error_resolved" : "error_reopened",
      entity: id,
      entityName: id,
      performedBy: (session as any).user?.id || "admin",
      performedByName: (session as any).user?.name || "Admin",
      targetType: "error",
      targetId: id,
      ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
    }).catch((e: Error) => console.error("ActivityLog failed:", e.message));

    return ok({ success: true });
  } catch (error) {
    return serverError(error, "system/errors PATCH");
  }
}
