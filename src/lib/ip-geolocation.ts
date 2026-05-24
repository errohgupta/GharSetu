/**
 * IP Geolocation using ip-api.com (free tier: 45 req/min).
 *
 * Features:
 * - 24-hour in-memory cache to minimise external calls
 * - Request queue to stay within rate limits
 * - Graceful handling of private / localhost IPs
 */

import { logger } from "@/lib/logger";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface GeoResult {
  country: string;
  countryCode: string;
  state: string;
  city: string;
  district: string | null;
  pincode: string | null;
  latitude: number;
  longitude: number;
  timezone: string;
  isp: string;
  asn: string;
}

// ─── Cache (24-hour TTL) ─────────────────────────────────────────────────────

interface CacheEntry {
  data: GeoResult | null;
  expiresAt: number;
}

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const geoCache = new Map<string, CacheEntry>();

// Periodic cleanup every 10 minutes
let cleanupScheduled = false;
function scheduleCleanup() {
  if (cleanupScheduled) return;
  cleanupScheduled = true;
  setInterval(() => {
    const now = Date.now();
    geoCache.forEach((entry, key) => {
      if (now > entry.expiresAt) geoCache.delete(key);
    });
  }, 10 * 60_000).unref?.();
}

// ─── Rate-limiting queue ─────────────────────────────────────────────────────

const RATE_LIMIT = 40; // stay under 45/min ceiling
const WINDOW_MS = 60_000;

let windowStart = Date.now();
let requestsInWindow = 0;
const pendingQueue: Array<{
  ip: string;
  resolve: (v: GeoResult | null) => void;
}> = [];

let draining = false;

async function drainQueue() {
  if (draining) return;
  draining = true;

  while (pendingQueue.length > 0) {
    const now = Date.now();
    if (now - windowStart > WINDOW_MS) {
      windowStart = now;
      requestsInWindow = 0;
    }

    if (requestsInWindow >= RATE_LIMIT) {
      // Wait until window resets
      const waitMs = WINDOW_MS - (now - windowStart) + 50;
      await new Promise((r) => setTimeout(r, waitMs));
      continue;
    }

    const item = pendingQueue.shift();
    if (!item) break;

    requestsInWindow++;
    const result = await fetchGeoUncached(item.ip);
    item.resolve(result);
  }

  draining = false;
}

// ─── Private IP detection ────────────────────────────────────────────────────

const PRIVATE_PATTERNS = [
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  /^0\./,
  /^::1$/,
  /^fe80:/i,
  /^fc00:/i,
  /^fd/i,
  /^localhost$/i,
  /^unknown$/i,
];

function isPrivateIP(ip: string): boolean {
  return PRIVATE_PATTERNS.some((p) => p.test(ip));
}

// ─── Core fetch ──────────────────────────────────────────────────────────────

async function fetchGeoUncached(ip: string): Promise<GeoResult | null> {
  try {
    const res = await fetch(
      `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,message,country,countryCode,region,regionName,city,district,zip,lat,lon,timezone,isp,as`,
      { signal: AbortSignal.timeout(5000) }
    );

    if (!res.ok) return null;

    const data = await res.json();
    if (data.status !== "success") return null;

    return {
      country: data.country || "",
      countryCode: data.countryCode || "",
      state: data.regionName || "",
      city: data.city || "",
      district: data.district || null,
      pincode: data.zip || null,
      latitude: data.lat ?? 0,
      longitude: data.lon ?? 0,
      timezone: data.timezone || "",
      isp: data.isp || "",
      asn: data.as || "",
    };
  } catch (err) {
    logger.warn({ err, ip }, "IP geolocation fetch failed");
    return null;
  }
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Resolve geolocation for an IP address.
 * Returns null for private/local IPs or on failure.
 */
export async function geolocateIP(ip: string): Promise<GeoResult | null> {
  if (!ip || isPrivateIP(ip)) return null;

  scheduleCleanup();

  // Check cache
  const cached = geoCache.get(ip);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }

  // Enqueue
  return new Promise<GeoResult | null>((resolve) => {
    pendingQueue.push({ ip, resolve });
    drainQueue().then(() => {
      // Cache the result (even null to avoid re-fetching failures)
      // The resolve already happened inside drainQueue
    });
  }).then((result) => {
    geoCache.set(ip, { data: result, expiresAt: Date.now() + CACHE_TTL_MS });
    return result;
  });
}
