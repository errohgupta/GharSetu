import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { AnalyticsEvent } from "@/models/AnalyticsEvent";
import { Session } from "@/models/Session";
import { Visitor } from "@/models/Visitor";
import { extractRequestMeta } from "@/lib/analytics-middleware";
import { geolocateIP } from "@/lib/ip-geolocation";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { fail, rateLimited, serverError } from "@/lib/api-response";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

// ─── Allowed event types ─────────────────────────────────────────────────────

const ALLOWED_EVENT_TYPES = new Set([
  // Navigation
  "page_view",
  "page_exit",

  // Search
  "search_performed",
  "search_result_clicked",
  "search_no_results",
  "voice_search_used",

  // Listings
  "listing_viewed",
  "listing_created",
  "listing_edited",
  "listing_deleted",
  "listing_shared",
  "listing_favorited",
  "listing_unfavorited",
  "listing_reported",
  "listing_image_viewed",

  // Auth
  "signup_started",
  "signup_completed",
  "login_success",
  "login_failed",
  "logout",
  "password_reset_requested",
  "password_reset_completed",
  "otp_requested",
  "otp_verified",

  // Chat / messaging
  "chat_started",
  "chat_message_sent",
  "chat_message_received",
  "phone_revealed",
  "whatsapp_clicked",

  // Conversion
  "deal_completed",
  "deal_marked",

  // Profile
  "profile_viewed",
  "profile_edited",
  "avatar_uploaded",
  "verification_started",
  "verification_completed",

  // Engagement
  "notification_received",
  "notification_clicked",
  "notification_dismissed",
  "story_viewed",
  "story_created",
  "feedback_submitted",
  "share_clicked",
  "install_prompt_shown",
  "install_prompt_accepted",
  "install_prompt_dismissed",

  // Errors
  "error_occurred",
  "api_error",

  // System
  "session_start",
  "session_end",
  "app_backgrounded",
  "app_foregrounded",
  "consent_given",
  "consent_revoked",

  // Performance
  "performance_metric",
]);

// Map event types to categories
const EVENT_CATEGORY_MAP: Record<string, string> = {
  page_view: "navigation",
  page_exit: "navigation",
  search_performed: "search",
  search_result_clicked: "search",
  search_no_results: "search",
  voice_search_used: "search",
  listing_viewed: "listing",
  listing_created: "listing",
  listing_edited: "listing",
  listing_deleted: "listing",
  listing_shared: "listing",
  listing_favorited: "listing",
  listing_unfavorited: "listing",
  listing_reported: "listing",
  listing_image_viewed: "listing",
  signup_started: "auth",
  signup_completed: "auth",
  login_success: "auth",
  login_failed: "auth",
  logout: "auth",
  password_reset_requested: "auth",
  password_reset_completed: "auth",
  otp_requested: "auth",
  otp_verified: "auth",
  chat_started: "chat",
  chat_message_sent: "chat",
  chat_message_received: "chat",
  phone_revealed: "conversion",
  whatsapp_clicked: "conversion",
  deal_completed: "conversion",
  deal_marked: "conversion",
  profile_viewed: "engagement",
  profile_edited: "engagement",
  avatar_uploaded: "engagement",
  verification_started: "engagement",
  verification_completed: "engagement",
  notification_received: "engagement",
  notification_clicked: "engagement",
  notification_dismissed: "engagement",
  story_viewed: "engagement",
  story_created: "engagement",
  feedback_submitted: "engagement",
  share_clicked: "engagement",
  install_prompt_shown: "engagement",
  install_prompt_accepted: "engagement",
  install_prompt_dismissed: "engagement",
  performance_metric: "system",
  error_occurred: "system",
  api_error: "system",
  session_start: "system",
  session_end: "system",
  app_backgrounded: "system",
  app_foregrounded: "system",
  consent_given: "system",
  consent_revoked: "system",
};

// ─── Rate limit config ───────────────────────────────────────────────────────

const RL_COLLECT = { id: "analytics-collect", limit: 100, windowSeconds: 60 };

// ─── PII stripping ──────────────────────────────────────────────────────────

const PHONE_REGEX =
  /(\+?\d{1,3}[\s-]?)?\(?\d{2,5}\)?[\s.-]?\d{3,5}[\s.-]?\d{3,5}/g;
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

function maskPhone(match: string): string {
  const digits = match.replace(/\D/g, "");
  if (digits.length < 7) return match; // too short to be a real phone
  // Show country code + first 2 + mask + last 2
  if (digits.length >= 10) {
    const prefix = digits.slice(0, -8);
    const first2 = digits.slice(-8, -6);
    const last2 = digits.slice(-2);
    return `+${prefix || "91"} ${first2}XXX XXX${last2}`;
  }
  return match.slice(0, 3) + "XXX" + match.slice(-2);
}

function maskEmail(match: string): string {
  const [local, domain] = match.split("@");
  if (!local || !domain) return "***@***.***";
  const masked =
    local[0] + "***" + (local.length > 1 ? local[local.length - 1] : "");
  return `${masked}@${domain}`;
}

function stripPII(obj: Record<string, any>): Record<string, any> {
  const cleaned: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === "string") {
      cleaned[key] = value
        .replace(EMAIL_REGEX, maskEmail)
        .replace(PHONE_REGEX, maskPhone);
    } else if (value && typeof value === "object" && !Array.isArray(value)) {
      cleaned[key] = stripPII(value);
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

// ─── Async DB writes (fire-and-forget, never block response) ─────────────────

async function persistEvents(
  events: any[],
  meta: {
    visitorId: string;
    sessionId: string | null;
    userId: string | null;
    ipAddress: string;
    deviceType: string;
    osName: string;
    browserName: string;
    city: string;
    state: string;
    country: string;
  },
  deviceInfo?: Record<string, any>
) {
  try {
    await connectDB();

    // Build event documents
    const docs = events.map((evt: any) => ({
      eventType: evt.eventType,
      eventCategory:
        evt.eventCategory || EVENT_CATEGORY_MAP[evt.eventType] || "system",
      timestamp: evt.timestamp ? new Date(evt.timestamp) : new Date(),
      visitorId: meta.visitorId,
      userId: meta.userId || undefined,
      sessionId: meta.sessionId || undefined,
      pageUrl: evt.pageUrl,
      pageTitle: evt.pageTitle,
      referrerUrl: evt.referrerUrl,
      properties: evt.properties ? stripPII(evt.properties) : {},
      deviceType: meta.deviceType,
      osName: meta.osName,
      browserName: meta.browserName,
      city: meta.city,
      state: meta.state,
      country: meta.country,
      ipAddress: meta.ipAddress,
    }));

    // Bulk insert events
    await AnalyticsEvent.insertMany(docs, { ordered: false });

    // ── Session update ──────────────────────────────────────────────────
    if (meta.sessionId) {
      const now = new Date();
      const pageViews = events.filter(
        (e: any) => e.eventType === "page_view"
      ).length;
      const searches = events.filter(
        (e: any) => e.eventType === "search_performed"
      ).length;
      const listingViews = events.filter(
        (e: any) => e.eventType === "listing_viewed"
      ).length;
      const messages = events.filter(
        (e: any) => e.eventType === "chat_message_sent"
      ).length;

      const firstEvent = events[0];
      const entryPage = firstEvent?.pageUrl;
      const entryReferrer = firstEvent?.referrerUrl;

      // Extract UTM from first event properties
      const utmProps = firstEvent?.properties || {};

      await Session.findOneAndUpdate(
        { sessionId: meta.sessionId },
        {
          $setOnInsert: {
            sessionId: meta.sessionId,
            visitorId: meta.visitorId,
            startedAt: now,
            entryPage,
            entryReferrer,
            utmSource: utmProps.utm_source,
            utmMedium: utmProps.utm_medium,
            utmCampaign: utmProps.utm_campaign,
            utmTerm: utmProps.utm_term,
            utmContent: utmProps.utm_content,
            deviceType: meta.deviceType,
            osName: meta.osName,
            browserName: meta.browserName,
            city: meta.city,
            ipAddress: meta.ipAddress,
          },
          $set: {
            endedAt: now,
            isActive: true,
            ...(meta.userId ? { userId: meta.userId } : {}),
            exitPage: events[events.length - 1]?.pageUrl,
          },
          $inc: {
            pageCount: pageViews,
            eventCount: events.length,
            searchCount: searches,
            listingViews,
            messagesSent: messages,
          },
        },
        { upsert: true }
      );

      // Mark engaged if > 1 page view or > 10s duration
      await Session.updateOne(
        {
          sessionId: meta.sessionId,
          $or: [{ pageCount: { $gt: 1 } }, { eventCount: { $gt: 3 } }],
        },
        { $set: { engaged: true, bounce: false } }
      );

      // Compute duration
      await Session.updateOne(
        { sessionId: meta.sessionId },
        [
          {
            $set: {
              durationSeconds: {
                $divide: [
                  { $subtract: ["$endedAt", "$startedAt"] },
                  1000,
                ],
              },
            },
          },
        ]
      );
    }

    // ── Visitor update ──────────────────────────────────────────────────
    const pageViewCount = events.filter(
      (e: any) => e.eventType === "page_view"
    ).length;

    await Visitor.findOneAndUpdate(
      { visitorId: meta.visitorId },
      {
        $setOnInsert: {
          visitorId: meta.visitorId,
          firstSeenAt: new Date(),
          firstReferrer: events[0]?.referrerUrl,
          deviceType: meta.deviceType,
          osName: meta.osName,
          browserName: meta.browserName,
          ipAddress: meta.ipAddress,
          city: meta.city,
          state: meta.state,
          country: meta.country,
        },
        $set: {
          lastSeenAt: new Date(),
          ...(meta.userId ? { userId: meta.userId } : {}),
          ...(deviceInfo?.fingerprint
            ? { deviceFingerprint: deviceInfo.fingerprint }
            : {}),
        },
        $inc: {
          totalPageViews: pageViewCount,
          totalEvents: events.length,
        },
      },
      { upsert: true }
    );

    // Increment totalSessions only when session is new
    if (meta.sessionId) {
      await Visitor.updateOne(
        {
          visitorId: meta.visitorId,
          totalSessions: {
            $lt: await Session.countDocuments({
              visitorId: meta.visitorId,
            }),
          },
        },
        [
          {
            $set: {
              totalSessions: {
                $add: ["$totalSessions", 1],
              },
            },
          },
        ]
      );
    }
  } catch (err) {
    logger.error({ err }, "Failed to persist analytics events");
  }
}

// ─── POST handler ────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  try {
    // Extract server-side metadata
    const meta = await extractRequestMeta(req);

    // Determine visitor ID — prefer cookie, then body, then generate new
    let body: any;
    try {
      body = await req.json();
    } catch {
      return fail("Invalid JSON body");
    }

    const visitorId =
      meta.visitorId || body.visitorId || body.visitor_id || crypto.randomUUID();
    const sessionId = meta.sessionId || body.sessionId || body.session_id || null;

    // Rate limit by visitor ID
    const rl = rateLimit(RL_COLLECT, visitorId);
    if (!rl.allowed) return rateLimited(rateLimitHeaders(rl));

    // Validate events array
    const events: any[] = body.events;
    if (!Array.isArray(events) || events.length === 0) {
      return fail("events must be a non-empty array");
    }

    if (events.length > 50) {
      return fail("Maximum 50 events per batch");
    }

    // Normalize snake_case → camelCase (tracker sends event_type, url, referrer)
    for (const evt of events) {
      if (evt.event_type && !evt.eventType) evt.eventType = evt.event_type;
      if (evt.url && !evt.pageUrl) evt.pageUrl = evt.url;
      if (evt.referrer && !evt.referrerUrl) evt.referrerUrl = evt.referrer;
    }

    // Validate each event's eventType
    const invalidTypes = events
      .map((e: any) => e.eventType)
      .filter((t: string) => !ALLOWED_EVENT_TYPES.has(t));

    if (invalidTypes.length > 0) {
      return fail(`Invalid event types: ${Array.from(new Set(invalidTypes)).join(", ")}`);
    }

    // Resolve geolocation from server-side IP (never trust client)
    const geo = await geolocateIP(meta.ipAddress);

    // Fire-and-forget: persist events asynchronously
    persistEvents(
      events,
      {
        visitorId,
        sessionId,
        userId: meta.userId,
        ipAddress: meta.ipAddress,
        deviceType: meta.deviceType,
        osName: meta.osName,
        browserName: meta.browserName,
        city: geo?.city || "",
        state: geo?.state || "",
        country: geo?.country || "",
      },
      body.deviceInfo
    ).catch((err) => {
      logger.error({ err }, "Async analytics persistence failed");
    });

    // Set visitor_id cookie if not already present
    const response = new NextResponse(null, { status: 204 });

    if (!meta.visitorId) {
      response.cookies.set("gs_vid", visitorId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 2 * 365 * 24 * 60 * 60, // 2 years
      });
    }

    return response;
  } catch (error) {
    return serverError(error, "POST /api/analytics/collect");
  }
}
