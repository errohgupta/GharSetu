import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { AnalyticsEvent } from "@/models/AnalyticsEvent";
import { User } from "@/models/User";
import { requireAdmin } from "@/lib/api-middleware";
import { ok, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

// ─── Types ──────────────────────────────────────────────────────────────────

type RangeKey = "30d" | "90d";

const RANGE_DAYS: Record<RangeKey, number> = {
  "30d": 30,
  "90d": 90,
};

// ─── Helpers ────────────────────────────────────────────────────────────────

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday start
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatWeek(date: Date): string {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  return `${date.getFullYear()}-${month < 10 ? "0" : ""}${month}-${day < 10 ? "0" : ""}${day}`;
}

function formatDate(date: Date): string {
  return date.toISOString().split("T")[0];
}

// ─── GET /api/admin/analytics/retention ─────────────────────────────────────

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const url = new URL(req.url);
    const rangeParam = (url.searchParams.get("range") || "90d") as RangeKey;
    const rangeDays = RANGE_DAYS[rangeParam] || 90;

    const now = new Date();
    const from = new Date(now.getTime() - rangeDays * 24 * 60 * 60 * 1000);

    // ── Cohort Retention ────────────────────────────────────────────────────

    // Get users grouped by signup week
    const usersRaw = await User.find(
      { createdAt: { $gte: from } },
      { _id: 1, createdAt: 1 }
    ).lean();

    // Group users by signup week
    const weekCohorts: Map<string, string[]> = new Map();
    usersRaw.forEach((u: any) => {
      const week = formatWeek(startOfWeek(new Date(u.createdAt)));
      if (!weekCohorts.has(week)) weekCohorts.set(week, []);
      weekCohorts.get(week)!.push(u._id.toString());
    });

    // For each cohort, check return visits in subsequent weeks
    const cohortWeeks = Array.from(weekCohorts.keys()).sort();
    const cohorts = await Promise.all(
      cohortWeeks.slice(0, 12).map(async (weekStr) => {
        const userIds = weekCohorts.get(weekStr)!;
        const cohortStart = new Date(weekStr);
        const retention: number[] = [];

        // Check weeks 0-12
        const maxWeeks = Math.min(13, Math.floor((now.getTime() - cohortStart.getTime()) / (7 * 24 * 60 * 60 * 1000)) + 1);

        for (let w = 0; w < maxWeeks; w++) {
          const weekStart = new Date(cohortStart.getTime() + w * 7 * 24 * 60 * 60 * 1000);
          const weekEnd = new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000);

          if (weekStart > now) break;

          const activeUsers = await AnalyticsEvent.distinct("userId", {
            userId: { $in: userIds },
            timestamp: { $gte: weekStart, $lt: weekEnd },
          });

          const retentionPct = userIds.length > 0 ? Math.round((activeUsers.length / userIds.length) * 100) : 0;
          retention.push(retentionPct);
        }

        return {
          week: weekStr,
          usersCount: userIds.length,
          retention,
        };
      })
    );

    // ── DAU / WAU / MAU ─────────────────────────────────────────────────────

    // Compute daily active users for each day in the range
    const dauDays = Math.min(rangeDays, 90);
    const dauPromises = [];
    for (let d = 0; d < dauDays; d++) {
      const dayStart = startOfDay(new Date(now.getTime() - (dauDays - 1 - d) * 24 * 60 * 60 * 1000));
      const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
      dauPromises.push(
        AnalyticsEvent.distinct("userId", {
          userId: { $exists: true, $ne: null },
          timestamp: { $gte: dayStart, $lt: dayEnd },
        }).then((ids: string[]) => ({
          date: formatDate(dayStart),
          count: ids.length,
        }))
      );
    }
    const dau = await Promise.all(dauPromises);

    // WAU: for each week in range, count distinct users
    const wauWeeks = Math.min(Math.ceil(rangeDays / 7), 13);
    const wauPromises = [];
    for (let w = 0; w < wauWeeks; w++) {
      const weekStart = new Date(now.getTime() - (wauWeeks - w) * 7 * 24 * 60 * 60 * 1000);
      const weekEnd = new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000);
      wauPromises.push(
        AnalyticsEvent.distinct("userId", {
          userId: { $exists: true, $ne: null },
          timestamp: { $gte: weekStart, $lt: weekEnd },
        }).then((ids: string[]) => ({
          date: formatDate(weekStart),
          count: ids.length,
        }))
      );
    }
    const wau = await Promise.all(wauPromises);

    // MAU: for each month in range
    const mauMonths = Math.min(Math.ceil(rangeDays / 30), 6);
    const mauPromises = [];
    for (let m = 0; m < mauMonths; m++) {
      const monthStart = new Date(now.getTime() - (mauMonths - m) * 30 * 24 * 60 * 60 * 1000);
      const monthEnd = new Date(monthStart.getTime() + 30 * 24 * 60 * 60 * 1000);
      mauPromises.push(
        AnalyticsEvent.distinct("userId", {
          userId: { $exists: true, $ne: null },
          timestamp: { $gte: monthStart, $lt: monthEnd },
        }).then((ids: string[]) => ({
          date: formatDate(monthStart),
          count: ids.length,
        }))
      );
    }
    const mau = await Promise.all(mauPromises);

    // ── Stickiness (DAU/MAU) ────────────────────────────────────────────────

    const latestMAU = mau.length > 0 ? mau[mau.length - 1].count : 1;
    const stickiness = dau.map((d) => ({
      date: d.date,
      ratio: latestMAU > 0 ? Math.round((d.count / latestMAU) * 1000) / 1000 : 0,
    }));

    // ── Churn Rate ──────────────────────────────────────────────────────────
    // Simple churn: % of previous week's users who didn't return this week

    const churnRate = wau.map((w, i) => {
      if (i === 0) return { date: w.date, rate: 0 };
      const prev = wau[i - 1].count;
      if (prev === 0) return { date: w.date, rate: 0 };
      // Approximate: users who were active last week but not this week
      const churned = Math.max(0, prev - w.count);
      return {
        date: w.date,
        rate: Math.round((churned / prev) * 100 * 10) / 10,
      };
    });

    return ok({
      cohorts,
      dau,
      wau,
      mau,
      stickiness,
      churnRate,
    });
  } catch (error) {
    return serverError(error, "GET /api/admin/analytics/retention");
  }
}
