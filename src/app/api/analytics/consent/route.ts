/**
 * POST /api/analytics/consent
 *
 * Records visitor consent preferences for analytics and marketing tracking.
 * Called from the client-side consent banner.
 *
 * Body: { visitorId, consent: { analytics: boolean, marketing: boolean }, timestamp }
 */

import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Visitor } from "@/models/Visitor";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { ok, fail, notFound, rateLimited, serverError } from "@/lib/api-response";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

const RL_CONFIG = { id: "analytics-consent", limit: 10, windowSeconds: 60 };

export async function POST(req: NextRequest) {
  try {
    // Rate limit by IP
    const ip =
      req.headers.get("x-real-ip") ||
      req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() ||
      "unknown";
    const rl = rateLimit(RL_CONFIG, ip);
    if (!rl.allowed) return rateLimited(rateLimitHeaders(rl));

    const body = await req.json().catch(() => null);
    if (!body) return fail("Invalid request body");

    const { visitorId, consent, timestamp } = body;

    if (!visitorId || typeof visitorId !== "string") {
      return fail("visitorId is required");
    }

    if (!consent || typeof consent !== "object") {
      return fail("consent object is required");
    }

    if (typeof consent.analytics !== "boolean") {
      return fail("consent.analytics must be a boolean");
    }

    await connectDB();

    // Update the visitor record with consent status
    const consentGiven = consent.analytics === true;
    const consentTimestamp = timestamp ? new Date(timestamp) : new Date();

    const result = await Visitor.updateOne(
      { visitorId },
      {
        $set: {
          consentGiven,
          consentTimestamp,
        },
      }
    );

    if (result.matchedCount === 0) {
      // Visitor doesn't exist yet — create a minimal record with consent
      await Visitor.create({
        visitorId,
        consentGiven,
        consentTimestamp,
        firstSeenAt: new Date(),
        lastSeenAt: new Date(),
        totalSessions: 0,
        totalPageViews: 0,
        totalEvents: 0,
      });
    }

    logger.info(
      `[Consent] Visitor ${visitorId} consent updated: analytics=${consent.analytics}, marketing=${consent.marketing ?? "n/a"}`
    );

    return ok({ visitorId, consentGiven, consentTimestamp: consentTimestamp.toISOString() });
  } catch (error) {
    return serverError(error, "POST /api/analytics/consent");
  }
}
