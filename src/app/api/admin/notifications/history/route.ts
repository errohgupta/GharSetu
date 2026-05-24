import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { AnalyticsEvent } from "@/models/AnalyticsEvent";
import { Notification } from "@/models/Notification";
import { requireAdmin } from "@/lib/api-middleware";
import { ok, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

// ─── GET /api/admin/notifications/history ───────────────────────────────────

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get("page") || "1", 10);
    const limit = Math.min(
      parseInt(url.searchParams.get("limit") || "20", 10),
      100
    );
    const type = url.searchParams.get("type"); // push, in-app, email
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");

    // Query notification_sent events from analytics
    const filter: Record<string, any> = {
      eventType: "notification_sent",
    };

    if (type) {
      filter["properties.notificationType"] = type;
    }

    if (from || to) {
      filter.timestamp = {};
      if (from) filter.timestamp.$gte = new Date(from);
      if (to) filter.timestamp.$lte = new Date(to);
    }

    const skip = (page - 1) * limit;

    const [events, total] = await Promise.all([
      AnalyticsEvent.find(filter)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AnalyticsEvent.countDocuments(filter),
    ]);

    // For each sent notification event, get delivery/read metrics
    const history = await Promise.all(
      events.map(async (event) => {
        const props = event.properties || {};
        const sentAt = event.timestamp;

        // Count how many were read (approximate by matching message pattern)
        const messagePattern = props.title
          ? `${props.title}: ${props.message}`
          : props.message;

        let readCount = 0;
        let deliveryCount = props.recipientCount || 0;

        if (messagePattern) {
          readCount = await Notification.countDocuments({
            message: messagePattern,
            read: true,
            createdAt: {
              $gte: new Date(sentAt.getTime() - 60000),
              $lte: new Date(sentAt.getTime() + 60000),
            },
          });
        }

        // Click count from analytics events
        const clickCount = await AnalyticsEvent.countDocuments({
          eventType: "notification_clicked",
          "properties.batchId": props.batchId,
        });

        return {
          id: event._id,
          title: props.title || "Untitled",
          message: props.message || "",
          type: props.notificationType || "in-app",
          target: props.target || "all",
          targetValue: props.targetValue || "all",
          sentAt,
          deliveryCount,
          readCount,
          clickCount,
          scheduled: props.scheduled || false,
        };
      })
    );

    return ok({
      history,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return serverError(error, "notifications/history");
  }
}
