/**
 * In-memory sliding-window rate limiter.
 *
 * For multi-instance deployments swap the Map for Redis (e.g. @upstash/ratelimit).
 * This is safe for single-process / serverless-cold-start environments like Vercel
 * because each cold start gets a fresh map — worst case is a slightly more lenient
 * window on redeploy, which is acceptable.
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateLimitEntry>();

// Periodic cleanup to prevent memory leaks (every 60s)
let cleanupScheduled = false;
function scheduleCleanup() {
  if (cleanupScheduled) return;
  cleanupScheduled = true;
  setInterval(() => {
    const now = Date.now();
    Array.from(buckets.entries()).forEach(([key, entry]) => {
      if (now > entry.resetAt) buckets.delete(key);
    });
  }, 60_000).unref?.();
}

export interface RateLimitConfig {
  /** Unique namespace for the limiter (e.g. "auth", "listing-create") */
  id: string;
  /** Maximum requests allowed in the window */
  limit: number;
  /** Window size in seconds */
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

/**
 * Check and consume one token from the rate limiter.
 * @param key - unique identifier (usually IP or userId)
 */
export function rateLimit(
  config: RateLimitConfig,
  key: string
): RateLimitResult {
  scheduleCleanup();

  const bucketKey = `${config.id}:${key}`;
  const now = Date.now();
  const entry = buckets.get(bucketKey);

  // Window expired or first request → fresh bucket
  if (!entry || now > entry.resetAt) {
    const resetAt = now + config.windowSeconds * 1000;
    buckets.set(bucketKey, { count: 1, resetAt });
    return { allowed: true, remaining: config.limit - 1, resetAt };
  }

  // Within window
  if (entry.count < config.limit) {
    entry.count += 1;
    return {
      allowed: true,
      remaining: config.limit - entry.count,
      resetAt: entry.resetAt,
    };
  }

  // Rate limited
  return { allowed: false, remaining: 0, resetAt: entry.resetAt };
}

/** Headers to include in rate-limited responses */
export function rateLimitHeaders(result: RateLimitResult): HeadersInit {
  return {
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
    ...(result.allowed ? {} : { "Retry-After": String(Math.ceil((result.resetAt - Date.now()) / 1000)) }),
  };
}
