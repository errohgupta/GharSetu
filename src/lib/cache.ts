/**
 * Lightweight in-memory TTL cache with bounded size and periodic cleanup.
 *
 * Use cases: categories list, dashboard stats.
 * For multi-instance deployments, replace with Redis.
 */

const MAX_CACHE_SIZE = 1000;

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const store = new Map<string, CacheEntry<any>>();

// Periodic cleanup of expired entries (every 60s)
let cleanupScheduled = false;
function scheduleCleanup() {
  if (cleanupScheduled) return;
  cleanupScheduled = true;
  setInterval(() => {
    const now = Date.now();
    Array.from(store.entries()).forEach(([key, entry]) => {
      if (now > entry.expiresAt) store.delete(key);
    });
  }, 60_000).unref?.();
}

export function getCached<T>(key: string): T | null {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.data;
}

export function setCache<T>(key: string, data: T, ttlSeconds: number): void {
  scheduleCleanup();
  // Evict oldest entry if at capacity
  if (store.size >= MAX_CACHE_SIZE && !store.has(key)) {
    const firstKey = store.keys().next().value;
    if (firstKey) store.delete(firstKey);
  }
  store.set(key, { data, expiresAt: Date.now() + ttlSeconds * 1000 });
}

export function invalidateCache(key: string): void {
  store.delete(key);
}

export function invalidateCachePrefix(prefix: string): void {
  Array.from(store.keys()).forEach((key) => {
    if (key.startsWith(prefix)) store.delete(key);
  });
}
