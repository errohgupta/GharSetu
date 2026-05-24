import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Notification } from "@/models/Notification";
import { requireAdmin } from "@/lib/api-middleware";
import { ok, fail, serverError } from "@/lib/api-response";
import mongoose from "mongoose";

export const dynamic = "force-dynamic";

// ─── POST /api/admin/notifications/send ─────────────────────────────────────

export async function POST(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const body = await req.json();
    const {
      title,
      message,
      type = "system", // push, in-app, email
      target = "all", // all, segment, user
      targetValue, // segment name or userId
      scheduledFor, // ISO date string or null
    } = body;

    if (!title || !message) {
      return fail("Title and message are required");
    }

    // Determine target users
    let userIds: string[] = [];

    if (target === "user" && targetValue) {
      userIds = [targetValue];
    } else if (target === "segment" && targetValue) {
      // Get users from segment - query users collection
      const User =
        mongoose.models.User ||
        mongoose.model(
          "User",
          new mongoose.Schema({}, { strict: false, collection: "users" })
        );
      const users = await User.find(
        { segment: targetValue },
        { _id: 1 }
      ).lean();
      userIds = users.map((u: any) => u._id.toString());
    } else {
      // All users
      const User =
        mongoose.models.User ||
        mongoose.model(
          "User",
          new mongoose.Schema({}, { strict: false, collection: "users" })
        );
      const users = await User.find({}, { _id: 1 }).lean();
      userIds = users.map((u: any) => u._id.toString());
    }

    if (userIds.length === 0) {
      return fail("No users found for the specified target");
    }

    const isScheduled = scheduledFor && new Date(scheduledFor) > new Date();

    // Create notifications for each user
    const notifications = userIds.map((userId) => ({
      userId,
      type: "system" as const,
      message: `${title}: ${message}`,
      read: false,
      // Store extra metadata in a way compatible with the existing schema
    }));

    // Batch insert
    const result = await Notification.insertMany(notifications, {
      ordered: false,
    });

    // Also log this as an analytics event for tracking
    const { AnalyticsEvent } = await import("@/models/AnalyticsEvent");
    await AnalyticsEvent.create({
      eventType: "notification_sent",
      eventCategory: "system",
      timestamp: new Date(),
      visitorId: "admin",
      sessionId: "admin-session",
      userId: (session as any).user?.id || "admin",
      properties: {
        title,
        message,
        notificationType: type,
        target,
        targetValue,
        recipientCount: userIds.length,
        scheduled: isScheduled,
        scheduledFor: scheduledFor || null,
        batchId: result[0]?._id?.toString() || null,
      },
    });

    const { ActivityLog } = await import("@/models/ActivityLog");
    ActivityLog.create({
      action: "notification_broadcast",
      entity: result[0]?._id?.toString() || "batch",
      entityName: title,
      performedBy: (session as any).user?.id || "admin",
      performedByName: (session as any).user?.name || "Admin",
      targetType: "notification",
      details: { target, targetValue, recipientCount: result.length, type, scheduled: isScheduled },
      ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
    }).catch((e: Error) => console.error("ActivityLog failed:", e.message));

    return ok({
      sent: result.length,
      target,
      targetValue: targetValue || "all",
      scheduled: isScheduled,
      scheduledFor: scheduledFor || null,
    });
  } catch (error) {
    return serverError(error, "notifications/send");
  }
}
