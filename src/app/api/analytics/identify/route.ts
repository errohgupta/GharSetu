/**
 * POST /api/analytics/identify
 *
 * Called from the client-side tracker after login/signup to trigger
 * identity resolution. Links the anonymous visitor to the authenticated user
 * and merges any related visitor profiles.
 *
 * Body: { userId, visitorId, deviceFingerprint?, email?, phone? }
 */

import { NextRequest } from "next/server";
import { resolveIdentity } from "@/lib/identity-resolution";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { ok, fail, rateLimited, serverError } from "@/lib/api-response";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

const RL_CONFIG = { id: "analytics-identify", limit: 10, windowSeconds: 60 };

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

    const { userId, visitorId, deviceFingerprint, email, phone } = body;

    if (!userId || typeof userId !== "string") {
      return fail("userId is required");
    }
    if (!visitorId || typeof visitorId !== "string") {
      return fail("visitorId is required");
    }

    const result = await resolveIdentity({
      userId,
      currentVisitorId: visitorId,
      deviceFingerprint: deviceFingerprint || undefined,
      ipAddress: ip !== "unknown" ? ip : undefined,
      email: email || undefined,
      phone: phone || undefined,
    });

    logger.info(
      `[Identify] User ${userId} identified as visitor ${visitorId}, merged ${result.totalMerged} additional visitors`
    );

    return ok({
      userId,
      visitorId,
      mergedVisitorIds: result.mergedVisitorIds,
      totalMerged: result.totalMerged,
    });
  } catch (error) {
    return serverError(error, "POST /api/analytics/identify");
  }
}
