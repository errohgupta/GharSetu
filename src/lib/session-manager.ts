/**
 * Session Lifecycle Manager
 *
 * Handles creation, updating, and ending of analytics sessions.
 * A session groups page views and events from a single visit into
 * one logical unit for engagement analysis.
 *
 * Session boundary rules:
 *   - New session if no active session for visitor
 *   - New session if last activity > 30 min ago
 *   - New session if midnight crossed since last activity
 *   - New session if UTM params changed (new campaign click)
 */

import { connectDB } from "@/lib/db";
import { Session } from "@/models/Session";
import { Visitor } from "@/models/Visitor";
import { logger } from "@/lib/logger";
import crypto from "crypto";

// ─── Constants ──────────────────────────────────────────────────────────────

const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
const ENGAGED_TIME_THRESHOLD_MS = 30 * 1000; // 30 seconds on one page = engaged

// ─── Types ──────────────────────────────────────────────────────────────────

interface GetOrCreateSessionParams {
  visitorId: string;
  userId?: string;
  entryPage: string;
  referrer?: string;
  utmParams?: Record<string, string>;
  deviceType?: string;
  osName?: string;
  browserName?: string;
  city?: string;
  ipAddress?: string;
}

interface GetOrCreateSessionResult {
  sessionId: string;
  isNew: boolean;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function generateSessionId(): string {
  return `ses_${crypto.randomBytes(16).toString("hex")}`;
}

function isMidnightCrossed(lastActivity: Date, now: Date): boolean {
  const lastDate = new Date(lastActivity);
  lastDate.setHours(0, 0, 0, 0);
  const nowDate = new Date(now);
  nowDate.setHours(0, 0, 0, 0);
  return nowDate.getTime() > lastDate.getTime();
}

function utmChanged(
  existing: { utmSource?: string; utmMedium?: string; utmCampaign?: string },
  incoming?: Record<string, string>
): boolean {
  if (!incoming) return false;
  const src = incoming.utm_source || incoming.utmSource || "";
  const med = incoming.utm_medium || incoming.utmMedium || "";
  const camp = incoming.utm_campaign || incoming.utmCampaign || "";
  // Only consider it changed if the incoming has actual UTM values
  if (!src && !med && !camp) return false;
  return (
    (existing.utmSource || "") !== src ||
    (existing.utmMedium || "") !== med ||
    (existing.utmCampaign || "") !== camp
  );
}

// ─── Core Functions ─────────────────────────────────────────────────────────

/**
 * Find or create a session for the given visitor.
 * Returns the sessionId and whether a new session was created.
 */
export async function getOrCreateSession(
  params: GetOrCreateSessionParams
): Promise<GetOrCreateSessionResult> {
  const {
    visitorId,
    userId,
    entryPage,
    referrer,
    utmParams,
    deviceType,
    osName,
    browserName,
    city,
    ipAddress,
  } = params;

  await connectDB();

  const now = new Date();

  // Look for most recent active session for this visitor
  const existingSession = await Session.findOne({
    visitorId,
    isActive: true,
  }).sort({ endedAt: -1 });

  if (existingSession) {
    const lastActivity = existingSession.endedAt || existingSession.startedAt;
    const elapsed = now.getTime() - lastActivity.getTime();
    const timedOut = elapsed > SESSION_TIMEOUT_MS;
    const midnightCross = isMidnightCrossed(lastActivity, now);
    const utmChange = utmChanged(existingSession, utmParams);

    if (!timedOut && !midnightCross && !utmChange) {
      // Continue existing session - update activity timestamp
      const durationSeconds = Math.floor(
        (now.getTime() - existingSession.startedAt.getTime()) / 1000
      );

      const updateFields: Record<string, any> = {
        endedAt: now,
        durationSeconds,
        exitPage: entryPage,
      };

      // Attach userId if it wasn't set before (user logged in mid-session)
      if (userId && !existingSession.userId) {
        updateFields.userId = userId;
      }

      await Session.updateOne(
        { sessionId: existingSession.sessionId },
        { $set: updateFields, $inc: { pageCount: 1 } }
      );

      // Check engagement: 2+ pages -> engaged, no longer a bounce
      if (existingSession.pageCount >= 1) {
        await Session.updateOne(
          { sessionId: existingSession.sessionId },
          { $set: { engaged: true, bounce: false } }
        );
      }

      return { sessionId: existingSession.sessionId, isNew: false };
    }

    // End the stale session before creating a new one
    await endSession(existingSession.sessionId);
  }

  // Create new session
  const sessionId = generateSessionId();

  await Session.create({
    sessionId,
    visitorId,
    userId: userId || undefined,
    startedAt: now,
    endedAt: now,
    durationSeconds: 0,
    isActive: true,
    entryPage,
    entryReferrer: referrer || undefined,
    utmSource: utmParams?.utm_source || utmParams?.utmSource || undefined,
    utmMedium: utmParams?.utm_medium || utmParams?.utmMedium || undefined,
    utmCampaign: utmParams?.utm_campaign || utmParams?.utmCampaign || undefined,
    utmTerm: utmParams?.utm_term || utmParams?.utmTerm || undefined,
    utmContent: utmParams?.utm_content || utmParams?.utmContent || undefined,
    pageCount: 1,
    eventCount: 0,
    searchCount: 0,
    listingViews: 0,
    messagesSent: 0,
    bounce: true, // Assume bounce until proven otherwise
    engaged: false,
    exitPage: entryPage,
    deviceType: deviceType || undefined,
    osName: osName || undefined,
    browserName: browserName || undefined,
    city: city || undefined,
    ipAddress: ipAddress || undefined,
  });

  // Increment visitor session count and update lastSeenAt
  await Visitor.updateOne(
    { visitorId },
    {
      $inc: { totalSessions: 1 },
      $set: { lastSeenAt: now },
    }
  );

  logger.info(`[Session] New session ${sessionId} for visitor ${visitorId}`);

  return { sessionId, isNew: true };
}

/**
 * Update a session with a new event.
 * Increments appropriate counters and updates engagement status.
 */
export async function updateSession(
  sessionId: string,
  event: { eventType: string; pageUrl?: string }
): Promise<void> {
  await connectDB();

  const now = new Date();
  const session = await Session.findOne({ sessionId });
  if (!session) {
    logger.warn(`[Session] updateSession called for unknown session: ${sessionId}`);
    return;
  }

  const durationSeconds = Math.floor(
    (now.getTime() - session.startedAt.getTime()) / 1000
  );

  const updateSet: Record<string, any> = {
    endedAt: now,
    durationSeconds,
  };

  if (event.pageUrl) {
    updateSet.exitPage = event.pageUrl;
  }

  const incFields: Record<string, number> = { eventCount: 1 };

  // Increment type-specific counters
  switch (event.eventType) {
    case "page_view":
      incFields.pageCount = 1;
      break;
    case "search_performed":
    case "voice_search_used":
      incFields.searchCount = 1;
      break;
    case "listing_viewed":
      incFields.listingViews = 1;
      break;
    case "chat_message_sent":
      incFields.messagesSent = 1;
      break;
  }

  await Session.updateOne(
    { sessionId },
    { $set: updateSet, $inc: incFields }
  );

  // Check engagement conditions
  // 2+ pages -> engaged
  const updatedPageCount = (session.pageCount || 0) + (incFields.pageCount || 0);
  // 30s+ duration on one page -> engaged
  const isTimeEngaged = durationSeconds >= ENGAGED_TIME_THRESHOLD_MS / 1000;

  if (updatedPageCount >= 2 || isTimeEngaged) {
    await Session.updateOne(
      { sessionId },
      { $set: { engaged: true, bounce: false } }
    );
  }

  // Update visitor aggregate counters
  if (session.visitorId) {
    const visitorInc: Record<string, number> = { totalEvents: 1 };
    if (event.eventType === "page_view") {
      visitorInc.totalPageViews = 1;
    }
    await Visitor.updateOne(
      { visitorId: session.visitorId },
      { $inc: visitorInc, $set: { lastSeenAt: now } }
    );
  }
}

/**
 * Mark a session as ended (no longer active).
 * Computes final duration and engagement flags.
 */
export async function endSession(sessionId: string): Promise<void> {
  await connectDB();

  const session = await Session.findOne({ sessionId });
  if (!session || !session.isActive) return;

  const now = new Date();
  const durationSeconds = Math.floor(
    (now.getTime() - session.startedAt.getTime()) / 1000
  );

  // Final engagement check
  const isBounce = session.pageCount <= 1 && durationSeconds < 30;
  const isEngaged = session.pageCount >= 2 || durationSeconds >= 30;

  await Session.updateOne(
    { sessionId },
    {
      $set: {
        isActive: false,
        endedAt: now,
        durationSeconds,
        bounce: isBounce,
        engaged: isEngaged,
      },
    }
  );

  logger.info(
    `[Session] Ended ${sessionId} (${durationSeconds}s, ${session.pageCount} pages, bounce=${isBounce})`
  );
}
