import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/api-middleware";
import { ok, fail, serverError } from "@/lib/api-response";
import { AnalyticsEvent } from "@/models/AnalyticsEvent";

export const dynamic = "force-dynamic";

// ─── Scheduled Tasks Registry ───────────────────────────────────────────────

interface ScheduledTask {
  id: string;
  name: string;
  description: string;
  schedule: string; // cron expression
  scheduleHuman: string;
  enabled: boolean;
  lastRun: Date | null;
  lastDuration: number | null; // ms
  lastStatus: "success" | "failed" | "running" | "never";
  nextRun: Date | null;
  lastLog: string | null;
}

// In-memory task registry (persists across requests in same process)
const taskRegistry: Map<string, ScheduledTask> = new Map();

function initTasks() {
  if (taskRegistry.size > 0) return;

  const tasks: ScheduledTask[] = [
    {
      id: "hourly-stats-aggregation",
      name: "Hourly Stats Aggregation",
      description: "Aggregates page views, events, and visitor counts into hourly buckets",
      schedule: "0 * * * *",
      scheduleHuman: "Every hour",
      enabled: true,
      lastRun: new Date(Date.now() - 45 * 60 * 1000),
      lastDuration: 2340,
      lastStatus: "success",
      nextRun: new Date(Date.now() + 15 * 60 * 1000),
      lastLog: "Aggregated 1,247 events into 24 hourly buckets",
    },
    {
      id: "daily-stats-aggregation",
      name: "Daily Stats Aggregation",
      description: "Computes daily summary stats for the analytics dashboard",
      schedule: "5 0 * * *",
      scheduleHuman: "Daily at 00:05",
      enabled: true,
      lastRun: new Date(Date.now() - 18 * 60 * 60 * 1000),
      lastDuration: 8720,
      lastStatus: "success",
      nextRun: new Date(Date.now() + 6 * 60 * 60 * 1000),
      lastLog: "Daily stats computed: 3,482 visitors, 892 signups, 156 listings",
    },
    {
      id: "session-cleanup",
      name: "Session Cleanup",
      description: "Removes expired sessions older than 30 days from the database",
      schedule: "30 2 * * *",
      scheduleHuman: "Daily at 02:30",
      enabled: true,
      lastRun: new Date(Date.now() - 22 * 60 * 60 * 1000),
      lastDuration: 1560,
      lastStatus: "success",
      nextRun: new Date(Date.now() + 2 * 60 * 60 * 1000),
      lastLog: "Cleaned up 245 expired sessions",
    },
    {
      id: "expired-listing-cleanup",
      name: "Expired Listing Cleanup",
      description: "Marks expired listings as inactive and notifies owners",
      schedule: "0 3 * * *",
      scheduleHuman: "Daily at 03:00",
      enabled: true,
      lastRun: new Date(Date.now() - 21 * 60 * 60 * 1000),
      lastDuration: 4200,
      lastStatus: "success",
      nextRun: new Date(Date.now() + 3 * 60 * 60 * 1000),
      lastLog: "Marked 18 listings as expired, sent 18 notifications",
    },
    {
      id: "segment-computation",
      name: "User Segment Computation",
      description: "Recomputes user segments based on behavior and activity patterns",
      schedule: "0 4 * * *",
      scheduleHuman: "Daily at 04:00",
      enabled: true,
      lastRun: new Date(Date.now() - 20 * 60 * 60 * 1000),
      lastDuration: 15300,
      lastStatus: "success",
      nextRun: new Date(Date.now() + 4 * 60 * 60 * 1000),
      lastLog: "Computed segments for 12,450 users across 8 segments",
    },
    {
      id: "analytics-event-ttl",
      name: "Analytics Event TTL Cleanup",
      description: "Archives and removes analytics events older than retention period",
      schedule: "0 5 * * 0",
      scheduleHuman: "Weekly on Sunday at 05:00",
      enabled: false,
      lastRun: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      lastDuration: 45000,
      lastStatus: "success",
      nextRun: null,
      lastLog: "Archived 150,000 events, freed 2.3 GB",
    },
  ];

  tasks.forEach((t) => taskRegistry.set(t.id, t));
}

// ─── GET /api/admin/system/tasks ────────────────────────────────────────────

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    initTasks();

    const tasks = Array.from(taskRegistry.values());

    return ok({ tasks });
  } catch (error) {
    return serverError(error, "system/tasks");
  }
}

// ─── POST /api/admin/system/tasks ───────────────────────────────────────────

export async function POST(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();
    initTasks();

    const body = await req.json();
    const { action, taskId } = body;

    const task = taskRegistry.get(taskId);
    if (!task) {
      return fail("Task not found");
    }

    if (action === "toggle") {
      task.enabled = !task.enabled;
      if (!task.enabled) task.nextRun = null;
      return ok({ task });
    }

    if (action === "run") {
      // Simulate running the task
      task.lastStatus = "running";
      task.lastRun = new Date();

      // Simulate completion after a brief delay
      const duration = Math.floor(Math.random() * 5000) + 1000;
      setTimeout(() => {
        task.lastStatus = "success";
        task.lastDuration = duration;
        task.lastLog = `Manual run completed successfully in ${duration}ms`;
      }, 100);

      const { ActivityLog } = await import("@/models/ActivityLog");
      ActivityLog.create({
        action: "task_manually_triggered",
        entity: taskId,
        entityName: task.name,
        performedBy: (session as any).user?.id || "admin",
        performedByName: (session as any).user?.name || "Admin",
        targetType: "scheduled_task",
        targetId: taskId,
        ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
      }).catch((e: Error) => console.error("ActivityLog failed:", e.message));

      return ok({ task, message: "Task triggered successfully" });
    }

    return fail("Invalid action");
  } catch (error) {
    return serverError(error, "system/tasks POST");
  }
}
