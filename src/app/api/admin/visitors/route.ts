import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api-middleware";
import { connectDB } from "@/lib/db";
import { Visitor } from "@/models/Visitor";
import { Session } from "@/models/Session";
import { AnalyticsEvent } from "@/models/AnalyticsEvent";
import { ok, notFound, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 100);
    const city = searchParams.get("city");
    const deviceType = searchParams.get("deviceType");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const visitorId = searchParams.get("visitorId");

    // Build filter: anonymous visitors only (no userId, not merged)
    const filter: Record<string, any> = {
      userId: { $in: [null, undefined, ""] },
      mergedInto: { $in: [null, undefined, ""] },
    };

    if (city) filter.city = { $regex: city, $options: "i" };
    if (deviceType) filter.deviceType = deviceType;
    if (dateFrom || dateTo) {
      filter.lastSeenAt = {};
      if (dateFrom) filter.lastSeenAt.$gte = new Date(dateFrom);
      if (dateTo) filter.lastSeenAt.$lte = new Date(dateTo);
    }

    // Single visitor detail mode
    if (visitorId) {
      const visitor = await Visitor.findOne({ visitorId }).lean();
      if (!visitor) {
        return notFound("Visitor not found");
      }

      const [sessions, events] = await Promise.all([
        Session.find({ visitorId })
          .sort({ startedAt: -1 })
          .limit(50)
          .lean(),
        AnalyticsEvent.find({ visitorId })
          .sort({ timestamp: -1 })
          .limit(100)
          .lean(),
      ]);

      const formatDoc = (doc: any) => ({
        ...doc,
        id: doc._id?.toString(),
        _id: undefined,
      });

      return ok({
        visitor: formatDoc(visitor),
        sessions: sessions.map(formatDoc),
        events: events.map(formatDoc),
      });
    }

    const [visitors, total] = await Promise.all([
      Visitor.find(filter)
        .sort({ lastSeenAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Visitor.countDocuments(filter),
    ]);

    const formatDoc = (doc: any) => ({
      ...doc,
      id: doc._id?.toString(),
      _id: undefined,
    });

    return ok({
      visitors: visitors.map(formatDoc),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return serverError(error, "GET /api/admin/visitors");
  }
}
