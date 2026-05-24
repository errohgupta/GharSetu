/**
 * Identity Resolution System
 *
 * Links anonymous visitor_ids to authenticated user_ids and merges
 * multiple visitor profiles that belong to the same person.
 *
 * Called on login/signup to stitch the pre-auth browsing history
 * into the authenticated user's identity graph.
 */

import { connectDB } from "@/lib/db";
import { Visitor, IVisitor } from "@/models/Visitor";
import { AnalyticsEvent } from "@/models/AnalyticsEvent";
import { IdentityMerge } from "@/models/IdentityMerge";
import { Session } from "@/models/Session";
import { logger } from "@/lib/logger";

// ─── Types ──────────────────────────────────────────────────────────────────

interface ResolveIdentityParams {
  userId: string;
  currentVisitorId: string;
  deviceFingerprint?: string;
  ipAddress?: string;
  email?: string;
  phone?: string;
}

interface ResolveIdentityResult {
  mergedVisitorIds: string[];
  totalMerged: number;
}

interface IdentityGraph {
  user: { userId: string };
  visitors: Array<{
    visitorId: string;
    deviceFingerprint?: string;
    deviceType?: string;
    osName?: string;
    browserName?: string;
    firstSeenAt: Date;
    lastSeenAt: Date;
    totalSessions: number;
    totalPageViews: number;
    totalEvents: number;
    mergedInto?: string;
  }>;
  devices: Array<{
    fingerprint: string;
    deviceType?: string;
    osName?: string;
    browserName?: string;
    visitorIds: string[];
  }>;
  merges: Array<{
    fromVisitorId: string;
    toVisitorId: string;
    mergeReason: string;
    confidence: number;
    mergedAt: Date;
  }>;
  ips: string[];
}

// ─── Core Resolution ────────────────────────────────────────────────────────

/**
 * Called when a user signs up or logs in.
 * Links the current visitor_id to the user_id, and finds+merges
 * any other visitor_ids that likely belong to the same person.
 */
export async function resolveIdentity(
  params: ResolveIdentityParams
): Promise<ResolveIdentityResult> {
  const { userId, currentVisitorId, deviceFingerprint, ipAddress, email, phone } = params;

  await connectDB();

  // 1. Link current visitor to user
  await Visitor.updateOne(
    { visitorId: currentVisitorId },
    { $set: { userId, lastSeenAt: new Date() } }
  );

  // Also backfill userId on the active session
  await Session.updateMany(
    { visitorId: currentVisitorId, userId: { $exists: false } },
    { $set: { userId } }
  );
  await Session.updateMany(
    { visitorId: currentVisitorId, userId: null },
    { $set: { userId } }
  );

  // Backfill events for current visitor
  await AnalyticsEvent.updateMany(
    { visitorId: currentVisitorId, $or: [{ userId: null }, { userId: "" }] },
    { $set: { userId } }
  );

  // 2. Find OTHER visitors that might be the same person
  const mergedVisitorIds: string[] = [];
  const currentVisitor = await Visitor.findOne({ visitorId: currentVisitorId }).lean();

  // Build candidate match queries
  const matchQueries: Array<{
    filter: Record<string, any>;
    reason: "same_fingerprint" | "same_ip_device" | "same_phone" | "same_email";
    confidence: number;
  }> = [];

  // 2a. Same device fingerprint -> likely same device, different session
  if (deviceFingerprint) {
    matchQueries.push({
      filter: {
        deviceFingerprint,
        visitorId: { $ne: currentVisitorId },
        userId: null,
        mergedInto: null,
      },
      reason: "same_fingerprint",
      confidence: 0.9,
    });
  }

  // 2b. Same IP + same deviceType + same osName + same browserName
  if (ipAddress && currentVisitor) {
    const { deviceType, osName, browserName } = currentVisitor;
    if (deviceType && osName && browserName) {
      matchQueries.push({
        filter: {
          ipAddress,
          deviceType,
          osName,
          browserName,
          visitorId: { $ne: currentVisitorId },
          userId: null,
          mergedInto: null,
        },
        reason: "same_ip_device",
        confidence: 0.7,
      });
    }
  }

  // 2c. Look through AnalyticsEvents for matching phone/email in properties
  if (phone) {
    const phoneEvents = await AnalyticsEvent.find({
      "properties.phone": phone,
      visitorId: { $ne: currentVisitorId },
      userId: null,
    } as any)
      .distinct("visitorId")
      .lean();

    for (const vid of phoneEvents) {
      const visitor = await Visitor.findOne({
        visitorId: vid,
        userId: null,
        mergedInto: null,
      }).lean();
      if (visitor) {
        matchQueries.push({
          filter: { visitorId: vid },
          reason: "same_phone",
          confidence: 0.95,
        });
      }
    }
  }

  if (email) {
    const emailEvents = await AnalyticsEvent.find({
      "properties.email": email,
      visitorId: { $ne: currentVisitorId },
      userId: null,
    } as any)
      .distinct("visitorId")
      .lean();

    for (const vid of emailEvents) {
      const visitor = await Visitor.findOne({
        visitorId: vid,
        userId: null,
        mergedInto: null,
      }).lean();
      if (visitor) {
        matchQueries.push({
          filter: { visitorId: vid },
          reason: "same_email",
          confidence: 0.95,
        });
      }
    }
  }

  // 3. Process each match - deduplicate by visitorId
  const processedIds = new Set<string>();

  for (const { filter, reason, confidence } of matchQueries) {
    const candidates = await Visitor.find(filter).lean();

    for (const candidate of candidates) {
      if (processedIds.has(candidate.visitorId)) continue;
      processedIds.add(candidate.visitorId);

      try {
        // Set visitor.userId and mergedInto
        await Visitor.updateOne(
          { visitorId: candidate.visitorId },
          {
            $set: {
              userId,
              mergedInto: currentVisitorId,
              mergeReason: reason,
            },
          }
        );

        // Create audit record
        await IdentityMerge.create({
          userId,
          fromVisitorId: candidate.visitorId,
          toVisitorId: currentVisitorId,
          mergeReason: reason,
          confidence,
          mergedAt: new Date(),
        });

        // Update all events for this visitor to include userId
        await AnalyticsEvent.updateMany(
          { visitorId: candidate.visitorId, userId: null },
          { $set: { userId } }
        );

        // Update sessions too
        await Session.updateMany(
          { visitorId: candidate.visitorId, userId: null },
          { $set: { userId } }
        );

        mergedVisitorIds.push(candidate.visitorId);

        logger.info(
          `[Identity] Merged visitor ${candidate.visitorId} -> ${currentVisitorId} for user ${userId} (${reason}, confidence=${confidence})`
        );
      } catch (err) {
        logger.error(
          `[Identity] Failed to merge visitor ${candidate.visitorId}: ${err instanceof Error ? err.message : String(err)}`
        );
      }
    }
  }

  // 4. Return results
  return {
    mergedVisitorIds,
    totalMerged: mergedVisitorIds.length,
  };
}

// ─── Identity Graph ─────────────────────────────────────────────────────────

/**
 * Returns the complete identity graph for a user:
 * all linked visitors, all devices, all IPs, and merge history.
 */
export async function getIdentityGraph(userId: string): Promise<IdentityGraph> {
  await connectDB();

  // All visitors linked to this user (both primary and merged)
  const visitors = await Visitor.find({ userId })
    .sort({ lastSeenAt: -1 })
    .lean();

  // Build device map from visitors
  const deviceMap = new Map<
    string,
    {
      fingerprint: string;
      deviceType?: string;
      osName?: string;
      browserName?: string;
      visitorIds: string[];
    }
  >();

  const ipSet = new Set<string>();

  for (const v of visitors) {
    // Collect IPs
    if (v.ipAddress) {
      ipSet.add(v.ipAddress);
    }

    // Build device entries from fingerprints
    if (v.deviceFingerprint) {
      const existing = deviceMap.get(v.deviceFingerprint);
      if (existing) {
        existing.visitorIds.push(v.visitorId);
      } else {
        deviceMap.set(v.deviceFingerprint, {
          fingerprint: v.deviceFingerprint,
          deviceType: v.deviceType,
          osName: v.osName,
          browserName: v.browserName,
          visitorIds: [v.visitorId],
        });
      }
    }
  }

  // Merge history
  const merges = await IdentityMerge.find({ userId })
    .sort({ mergedAt: -1 })
    .lean();

  return {
    user: { userId },
    visitors: visitors.map((v) => ({
      visitorId: v.visitorId,
      deviceFingerprint: v.deviceFingerprint,
      deviceType: v.deviceType,
      osName: v.osName,
      browserName: v.browserName,
      firstSeenAt: v.firstSeenAt,
      lastSeenAt: v.lastSeenAt,
      totalSessions: v.totalSessions,
      totalPageViews: v.totalPageViews,
      totalEvents: v.totalEvents,
      mergedInto: v.mergedInto,
    })),
    devices: Array.from(deviceMap.values()),
    merges: merges.map((m) => ({
      fromVisitorId: m.fromVisitorId,
      toVisitorId: m.toVisitorId,
      mergeReason: m.mergeReason,
      confidence: m.confidence,
      mergedAt: m.mergedAt,
    })),
    ips: Array.from(ipSet),
  };
}
