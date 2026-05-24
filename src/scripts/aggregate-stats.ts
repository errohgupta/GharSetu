/**
 * Stats Aggregation Script
 *
 * Computes aggregated statistics from raw analytics events and sessions.
 * Designed to run as a cron job.
 *
 * Usage:
 *   npx tsx src/scripts/aggregate-stats.ts [daily|hourly|segments|cleanup|retention|all]
 *
 * If no argument is provided, defaults to "all".
 */

import mongoose from "mongoose";
import { AnalyticsEvent } from "../models/AnalyticsEvent";
import { Session } from "../models/Session";
import { DailyStats } from "../models/DailyStats";
import { HourlyStats } from "../models/HourlyStats";
import { UserSegment } from "../models/UserSegment";
import { User } from "../models/User";
import { Listing } from "../models/Listing";
import { Conversation } from "../models/Conversation";
import { Visitor } from "../models/Visitor";

// ── Helpers ─────────────────────────────────────────────────
function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function yesterdayStr(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

function dateRange(dateStr: string): { start: Date; end: Date } {
  const start = new Date(`${dateStr}T00:00:00.000Z`);
  const end = new Date(`${dateStr}T23:59:59.999Z`);
  return { start, end };
}

function log(msg: string) {
  console.log(`[${new Date().toISOString()}] ${msg}`);
}

// ── Connect ─────────────────────────────────────────────────
async function connect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not defined. Set it in your environment.");
  }
  await mongoose.connect(uri, {
    maxPoolSize: 10,
    connectTimeoutMS: 10000,
  });
  log("Connected to MongoDB");
}

// ── Daily Stats ─────────────────────────────────────────────
async function aggregateDaily(dateStr?: string) {
  const target = dateStr || yesterdayStr();
  const { start, end } = dateRange(target);
  log(`Aggregating daily stats for ${target}...`);

  const events = await AnalyticsEvent.find({
    timestamp: { $gte: start, $lte: end },
  }).lean();

  const sessions = await Session.find({
    startedAt: { $gte: start, $lte: end },
  }).lean();

  // Unique visitors
  const visitorIds = new Set(events.map((e: any) => e.visitorId));
  const userIds = new Set(events.filter((e: any) => e.userId).map((e: any) => e.userId));

  // Count event types
  const pageViews = events.filter((e: any) => e.eventType === "page_view").length;
  const searches = events.filter((e: any) => e.eventType === "search").length;
  const listingCreates = events.filter((e: any) => e.eventType === "listing_create").length;
  const listingViews = events.filter((e: any) => e.eventType === "listing_view").length;
  const messagesSent = events.filter((e: any) => e.eventType === "message_send").length;
  const phoneReveals = events.filter((e: any) => e.eventType === "phone_reveal").length;
  const whatsappClicks = events.filter((e: any) => e.eventType === "whatsapp_click").length;
  const dealsCompleted = events.filter((e: any) => e.eventType === "deal_complete").length;
  const signups = events.filter((e: any) => e.eventType === "signup").length;
  const errors = events.filter((e: any) => e.eventCategory === "system" && e.eventType.includes("error")).length;
  const apiErrors = events.filter((e: any) => e.eventType === "api_error").length;

  // Session metrics
  const totalSessions = sessions.length;
  const sessionDurations = sessions.map((s: any) => s.durationSeconds || 0);
  const avgSessionDuration =
    totalSessions > 0
      ? sessionDurations.reduce((a: number, b: number) => a + b, 0) / totalSessions
      : 0;
  const bounces = sessions.filter((s: any) => s.bounce).length;
  const bounceRate = totalSessions > 0 ? (bounces / totalSessions) * 100 : 0;
  const engagedSessions = sessions.filter((s: any) => s.engaged).length;

  // New vs returning visitors
  const newVisitors = await Visitor.countDocuments({
    firstSeenAt: { $gte: start, $lte: end },
  });
  const returningVisitors = Math.max(0, visitorIds.size - newVisitors);

  // Top pages
  const pageMap = new Map<string, number>();
  events
    .filter((e: any) => e.eventType === "page_view" && e.pageUrl)
    .forEach((e: any) => {
      pageMap.set(e.pageUrl, (pageMap.get(e.pageUrl) || 0) + 1);
    });
  const topPages = Array.from(pageMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([url, views]) => ({ url, views }));

  // Top searches
  const searchMap = new Map<string, number>();
  events
    .filter((e: any) => e.eventType === "search" && e.properties?.query)
    .forEach((e: any) => {
      const q = String(e.properties.query).toLowerCase().trim();
      if (q) searchMap.set(q, (searchMap.get(q) || 0) + 1);
    });
  const topSearches = Array.from(searchMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([query, count]) => ({ query, count }));

  // Top categories
  const catMap = new Map<string, number>();
  events
    .filter((e: any) => e.eventType === "listing_view" && e.properties?.category)
    .forEach((e: any) => {
      const c = String(e.properties.category);
      catMap.set(c, (catMap.get(c) || 0) + 1);
    });
  const topCategories = Array.from(catMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([category, views]) => ({ category, views }));

  // Top cities
  const cityMap = new Map<string, number>();
  events
    .filter((e: any) => e.city)
    .forEach((e: any) => {
      cityMap.set(e.city, (cityMap.get(e.city) || 0) + 1);
    });
  const topCities = Array.from(cityMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([city, visitors]) => ({ city, visitors }));

  // Device breakdown
  const deviceBreakdown = { mobile: 0, desktop: 0, tablet: 0 };
  sessions.forEach((s: any) => {
    const dt = (s.deviceType || "").toLowerCase();
    if (dt === "mobile") deviceBreakdown.mobile++;
    else if (dt === "tablet") deviceBreakdown.tablet++;
    else deviceBreakdown.desktop++;
  });

  // Traffic sources
  const srcMap = new Map<string, number>();
  sessions
    .filter((s: any) => s.utmSource || s.entryReferrer)
    .forEach((s: any) => {
      const src = s.utmSource || extractDomain(s.entryReferrer) || "direct";
      srcMap.set(src, (srcMap.get(src) || 0) + 1);
    });
  const trafficSources = Array.from(srcMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([source, visitors]) => ({ source, visitors }));

  // Upsert
  await DailyStats.findOneAndUpdate(
    { date: target },
    {
      $set: {
        totalVisitors: visitorIds.size,
        uniqueVisitors: visitorIds.size,
        newVisitors,
        returningVisitors,
        totalSignups: signups,
        totalSessions,
        avgSessionDuration: Math.round(avgSessionDuration),
        bounceRate: Math.round(bounceRate * 100) / 100,
        engagedSessions,
        totalPageViews: pageViews,
        totalSearches: searches,
        totalListingsCreated: listingCreates,
        totalListingsViewed: listingViews,
        totalMessagessSent: messagesSent,
        totalPhoneReveals: phoneReveals,
        totalWhatsappClicks: whatsappClicks,
        totalDealsCompleted: dealsCompleted,
        topPages,
        topSearches,
        topCategories,
        topCities,
        deviceBreakdown,
        trafficSources,
        totalErrors: errors,
        totalApiErrors: apiErrors,
        computedAt: new Date(),
      },
    },
    { upsert: true }
  );

  log(`Daily stats for ${target}: ${events.length} events, ${totalSessions} sessions, ${visitorIds.size} visitors`);
}

function extractDomain(url?: string): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace("www.", "");
  } catch {
    return null;
  }
}

// ── Hourly Stats ────────────────────────────────────────────
async function aggregateHourly(dateStr?: string) {
  const target = dateStr || todayStr();
  const { start, end } = dateRange(target);
  log(`Aggregating hourly stats for ${target}...`);

  const events = await AnalyticsEvent.find({
    timestamp: { $gte: start, $lte: end },
  }).lean();

  const sessions = await Session.find({
    startedAt: { $gte: start, $lte: end },
  }).lean();

  // Group by hour
  for (let hour = 0; hour < 24; hour++) {
    const hourStart = new Date(`${target}T${String(hour).padStart(2, "0")}:00:00.000Z`);
    const hourEnd = new Date(`${target}T${String(hour).padStart(2, "0")}:59:59.999Z`);

    const hourEvents = events.filter((e: any) => {
      const t = new Date(e.timestamp);
      return t >= hourStart && t <= hourEnd;
    });

    const hourSessions = sessions.filter((s: any) => {
      const t = new Date(s.startedAt);
      return t >= hourStart && t <= hourEnd;
    });

    const visitorIds = new Set(hourEvents.map((e: any) => e.visitorId));

    await HourlyStats.findOneAndUpdate(
      { date: target, hour },
      {
        $set: {
          visitors: visitorIds.size,
          sessions: hourSessions.length,
          pageViews: hourEvents.filter((e: any) => e.eventType === "page_view").length,
          signups: hourEvents.filter((e: any) => e.eventType === "signup").length,
          listingsCreated: hourEvents.filter((e: any) => e.eventType === "listing_create").length,
          searches: hourEvents.filter((e: any) => e.eventType === "search").length,
          messages: hourEvents.filter((e: any) => e.eventType === "message_send").length,
          errors: hourEvents.filter(
            (e: any) => e.eventCategory === "system" && e.eventType.includes("error")
          ).length,
          avgResponseTime: 0,
          computedAt: new Date(),
        },
      },
      { upsert: true }
    );
  }

  log(`Hourly stats for ${target}: 24 hours computed from ${events.length} events`);
}

// ── User Segments ───────────────────────────────────────────
async function computeSegments() {
  log("Computing user segments...");

  const users = await User.find({ isBlocked: false }).select("_id createdAt lastLoginAt").lean();
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  let processed = 0;

  for (const user of users) {
    const userId = (user as any)._id.toString();
    const createdAt = new Date((user as any).createdAt);
    const lastLogin = (user as any).lastLoginAt ? new Date((user as any).lastLoginAt) : createdAt;

    const daysSinceSignup = Math.floor((now.getTime() - createdAt.getTime()) / (24 * 60 * 60 * 1000));
    const daysSinceLastActive = Math.floor((now.getTime() - lastLogin.getTime()) / (24 * 60 * 60 * 1000));

    // Get 30-day activity counts
    const [sessionsCount, listingsCreated, listingViewEvents, searchEvents, messageEvents] =
      await Promise.all([
        Session.countDocuments({ userId, startedAt: { $gte: thirtyDaysAgo } }),
        Listing.countDocuments({ "seller.id": userId }),
        AnalyticsEvent.countDocuments({
          userId,
          eventType: "listing_view",
          timestamp: { $gte: thirtyDaysAgo },
        }),
        AnalyticsEvent.countDocuments({
          userId,
          eventType: "search",
          timestamp: { $gte: thirtyDaysAgo },
        }),
        Conversation.countDocuments({ participants: userId }),
      ]);

    // Avg session duration
    const recentSessions = await Session.find({
      userId,
      startedAt: { $gte: thirtyDaysAgo },
    })
      .select("durationSeconds")
      .lean();
    const avgDuration =
      recentSessions.length > 0
        ? recentSessions.reduce((sum: number, s: any) => sum + (s.durationSeconds || 0), 0) /
          recentSessions.length
        : 0;

    // Primary category
    const categoryAgg = await AnalyticsEvent.aggregate([
      {
        $match: {
          userId,
          eventType: "listing_view",
          "properties.category": { $exists: true },
          timestamp: { $gte: thirtyDaysAgo },
        },
      },
      { $group: { _id: "$properties.category", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 1 },
    ]);
    const primaryCategory = categoryAgg[0]?._id || undefined;

    // Engagement score (0-100)
    let engagementScore = 0;
    engagementScore += Math.min(sessionsCount * 5, 25); // up to 25 for sessions
    engagementScore += Math.min(listingViewEvents, 20); // up to 20 for views
    engagementScore += Math.min(searchEvents * 2, 15); // up to 15 for searches
    engagementScore += Math.min(messageEvents * 5, 20); // up to 20 for conversations
    engagementScore += Math.min(listingsCreated * 10, 20); // up to 20 for listings
    engagementScore = Math.min(engagementScore, 100);

    // Churn risk
    let churnRisk: "low" | "medium" | "high" = "low";
    if (daysSinceLastActive > 30) churnRisk = "high";
    else if (daysSinceLastActive > 14) churnRisk = "medium";

    // Segments
    const segments: string[] = [];
    if (daysSinceSignup <= 7) segments.push("new_user");
    if (listingsCreated > 0) segments.push("seller");
    if (messageEvents > 0) segments.push("buyer");
    if (engagementScore >= 50) segments.push("power_user");
    if (churnRisk === "high") segments.push("at_risk");
    if (sessionsCount === 0 && daysSinceSignup > 3) segments.push("dormant");

    await UserSegment.findOneAndUpdate(
      { userId },
      {
        $set: {
          segments,
          engagementScore,
          primaryCategory,
          avgSessionDuration: Math.round(avgDuration),
          sessionsLast30Days: sessionsCount,
          listingsCreatedTotal: listingsCreated,
          listingsViewedLast30Days: listingViewEvents,
          searchesLast30Days: searchEvents,
          messagesLast30Days: messageEvents,
          daysSinceSignup,
          daysSinceLastActive,
          churnRisk,
          lastComputedAt: new Date(),
        },
      },
      { upsert: true }
    );

    processed++;
  }

  log(`User segments computed for ${processed} users`);
}

// ── Session Cleanup ─────────────────────────────────────────
async function cleanupSessions() {
  log("Cleaning up stale sessions...");

  // Mark sessions as inactive if they haven't been updated in 30 minutes
  const thirtyMinAgo = new Date(Date.now() - 30 * 60 * 1000);
  const result = await Session.updateMany(
    { isActive: true, endedAt: { $lt: thirtyMinAgo } },
    { $set: { isActive: false } }
  );

  log(`Marked ${result.modifiedCount} stale sessions as inactive`);
}

// ── Data Retention ──────────────────────────────────────────
async function enforceRetention() {
  log("Enforcing data retention policies...");

  const twelveMonthsAgo = new Date();
  twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

  // Delete raw events older than 12 months
  // (AnalyticsEvent already has TTL index, but this is a safety net)
  const eventsDeleted = await AnalyticsEvent.deleteMany({
    timestamp: { $lt: twelveMonthsAgo },
  });
  log(`Deleted ${eventsDeleted.deletedCount} analytics events older than 12 months`);

  // Delete sessions older than 12 months
  const sessionsDeleted = await Session.deleteMany({
    startedAt: { $lt: twelveMonthsAgo },
  });
  log(`Deleted ${sessionsDeleted.deletedCount} sessions older than 12 months`);

  // Note: DeviceLog (180 days), VoiceSearchLog (180 days), HourlyStats (90 days)
  // are handled by their own MongoDB TTL indexes
}

// ── Main ────────────────────────────────────────────────────
async function main() {
  const command = process.argv[2] || "all";
  const validCommands = ["daily", "hourly", "segments", "cleanup", "retention", "all"];

  if (!validCommands.includes(command)) {
    console.error(`Invalid command: ${command}`);
    console.error(`Usage: npx tsx src/scripts/aggregate-stats.ts [${validCommands.join("|")}]`);
    process.exit(1);
  }

  await connect();

  try {
    if (command === "daily" || command === "all") {
      await aggregateDaily();
    }
    if (command === "hourly" || command === "all") {
      await aggregateHourly();
    }
    if (command === "segments" || command === "all") {
      await computeSegments();
    }
    if (command === "cleanup" || command === "all") {
      await cleanupSessions();
    }
    if (command === "retention" || command === "all") {
      await enforceRetention();
    }

    log("Done.");
  } catch (error) {
    console.error("Aggregation failed:", error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

main();
