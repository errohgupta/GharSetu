/**
 * GharSetu Analytics Tracker — lightweight client-side event tracker.
 * Singleton pattern. Batches events, sends via sendBeacon on unload.
 * Target: < 5KB minified. All errors silently caught.
 */

import { collectDeviceInfo, type DeviceInfo } from "./device-collector";

// ============ Helpers ============

function uuid(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function now(): number {
  return Date.now();
}

function getUtmParams(): Record<string, string> {
  try {
    const params = new URLSearchParams(window.location.search);
    const utm: Record<string, string> = {};
    for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"]) {
      const val = params.get(key);
      if (val) utm[key] = val;
    }
    return utm;
  } catch {
    return {};
  }
}

// ============ Types ============

interface AnalyticsEvent {
  event_type: string;
  timestamp: string;
  properties?: Record<string, any>;
  url?: string;
  referrer?: string;
}

interface EventBatch {
  visitor_id: string;
  session_id: string;
  user_id?: string;
  device_info?: DeviceInfo;
  events: AnalyticsEvent[];
  sent_at: string;
}

// ============ Constants ============

const VISITOR_KEY = "gs_vid";
const SESSION_KEY = "gs_sid";
const LAST_ACTIVITY_KEY = "gs_last";
const SESSION_DATE_KEY = "gs_sdate";
const SESSION_UTM_KEY = "gs_sutm";
const CONSENT_KEY = "gharsetu_consent";
const INACTIVITY_MS = 30 * 60 * 1000; // 30 minutes
const BATCH_DEBOUNCE_MS = 500;
const ENDPOINT = "/api/analytics/collect";

// ============ Tracker ============

class GharSetuTracker {
  private static instance: GharSetuTracker | null = null;

  private visitorId = "";
  private sessionId = "";
  private userId?: string;
  private deviceInfo?: DeviceInfo;
  private deviceSent = false;
  private queue: AnalyticsEvent[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private pageEntryTime = now();
  private maxScrollDepth = 0;
  private initialized = false;

  private constructor() {}

  static getInstance(): GharSetuTracker {
    if (!GharSetuTracker.instance) {
      GharSetuTracker.instance = new GharSetuTracker();
    }
    return GharSetuTracker.instance;
  }

  // ---- Initialization ----

  async init(): Promise<void> {
    if (this.initialized) return;
    try {
      this.visitorId = this.getOrCreateVisitorId();
      this.sessionId = this.resolveSessionId();
      this.initialized = true;
      this.pageEntryTime = now();
      this.maxScrollDepth = 0;

      // Track scroll depth
      if (typeof window !== "undefined") {
        window.addEventListener("scroll", this.onScroll, { passive: true });
      }

      // Collect device info once per session
      if (!this.deviceSent) {
        try {
          this.deviceInfo = await collectDeviceInfo();
        } catch {}
      }
    } catch {}
  }

  // ---- Visitor ID ----

  private getOrCreateVisitorId(): string {
    try {
      // Try cookie first (server-set httpOnly won't be readable, but we can set our own)
      const cookieMatch = document.cookie.match(/gs_vid=([^;]+)/);
      if (cookieMatch) {
        localStorage.setItem(VISITOR_KEY, cookieMatch[1]);
        return cookieMatch[1];
      }
      // Fallback to localStorage
      let vid = localStorage.getItem(VISITOR_KEY);
      if (!vid) {
        vid = uuid();
        localStorage.setItem(VISITOR_KEY, vid);
      }
      // Set a long-lived cookie as well (365 days)
      document.cookie = `gs_vid=${vid};path=/;max-age=31536000;SameSite=Lax`;
      return vid;
    } catch {
      return uuid();
    }
  }

  // ---- Session Management ----

  private resolveSessionId(): string {
    try {
      const existing = sessionStorage.getItem(SESSION_KEY);
      const lastActivity = parseInt(sessionStorage.getItem(LAST_ACTIVITY_KEY) || "0", 10);
      const sessionDate = sessionStorage.getItem(SESSION_DATE_KEY);
      const storedUtm = sessionStorage.getItem(SESSION_UTM_KEY) || "{}";
      const currentUtm = JSON.stringify(getUtmParams());
      const today = new Date().toDateString();

      const needsNew =
        !existing ||
        (lastActivity > 0 && now() - lastActivity > INACTIVITY_MS) ||
        sessionDate !== today ||
        (currentUtm !== "{}" && currentUtm !== storedUtm);

      if (needsNew) {
        const sid = uuid();
        sessionStorage.setItem(SESSION_KEY, sid);
        sessionStorage.setItem(SESSION_UTM_KEY, currentUtm);
        this.deviceSent = false;
        this.updateActivity();
        return sid;
      }

      this.updateActivity();
      return existing;
    } catch {
      return uuid();
    }
  }

  private updateActivity(): void {
    try {
      sessionStorage.setItem(LAST_ACTIVITY_KEY, String(now()));
      sessionStorage.setItem(SESSION_DATE_KEY, new Date().toDateString());
    } catch {}
  }

  // ---- Consent Check ----

  private hasConsent(): boolean {
    try {
      const raw = localStorage.getItem(CONSENT_KEY);
      if (!raw) return true; // Not yet asked = allow (essential tracking)
      const parsed = JSON.parse(raw);
      return parsed.accepted !== false;
    } catch {
      return true;
    }
  }

  // ---- Scroll tracking ----

  private onScroll = (): void => {
    try {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      const depth = Math.round((scrollTop / docHeight) * 100);
      if (depth > this.maxScrollDepth) this.maxScrollDepth = depth;
    } catch {}
  };

  // ---- Core track method ----

  track(eventType: string, properties?: Record<string, any>): void {
    if (!this.initialized || !this.hasConsent()) return;
    try {
      this.updateActivity();
      this.queue.push({
        event_type: eventType,
        timestamp: new Date().toISOString(),
        properties,
        url: window.location.href,
        referrer: document.referrer,
      });
      this.scheduleSend();
    } catch {}
  }

  // ---- Convenience methods ----

  trackPageView(url?: string, title?: string): void {
    this.pageEntryTime = now();
    this.maxScrollDepth = 0;
    const utm = getUtmParams();
    this.track("page_view", {
      url: url || window.location.href,
      path: window.location.pathname,
      title: title || document.title,
      ...(Object.keys(utm).length > 0 ? { utm } : {}),
    });
  }

  trackPageExit(): void {
    const timeOnPage = Math.round((now() - this.pageEntryTime) / 1000);
    this.track("page_exit", {
      url: window.location.href,
      path: window.location.pathname,
      time_on_page_seconds: timeOnPage,
      scroll_depth_percent: this.maxScrollDepth,
    });
  }

  trackSearch(query: string, filters?: object, resultsCount?: number): void {
    this.track("search_performed", {
      query,
      filters,
      results_count: resultsCount,
    });
  }

  trackListingView(listingId: string, category: string, price: number, source: string): void {
    this.track("listing_viewed", {
      listing_id: listingId,
      category,
      price,
      source,
    });
  }

  trackConversion(type: string, props: Record<string, any>): void {
    this.track(type, props);
  }

  identify(userId: string): void {
    this.userId = userId;
  }

  reset(): void {
    this.userId = undefined;
    this.deviceSent = false;
    try {
      sessionStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(LAST_ACTIVITY_KEY);
      sessionStorage.removeItem(SESSION_DATE_KEY);
      sessionStorage.removeItem(SESSION_UTM_KEY);
    } catch {}
    this.sessionId = uuid();
    try {
      sessionStorage.setItem(SESSION_KEY, this.sessionId);
    } catch {}
  }

  // ---- Performance metrics ----

  trackPerformance(): void {
    try {
      const entries = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
      const nav = entries[0];
      if (!nav) return;

      const metrics: Record<string, number> = {
        ttfb: Math.round(nav.responseStart - nav.requestStart),
        dom_interactive: Math.round(nav.domInteractive - nav.fetchStart),
        dom_complete: Math.round(nav.domComplete - nav.fetchStart),
        load_time: Math.round(nav.loadEventEnd - nav.fetchStart),
      };

      // Web Vitals via PerformanceObserver entries if available
      const paintEntries = performance.getEntriesByType("paint");
      for (const entry of paintEntries) {
        if (entry.name === "first-contentful-paint") {
          metrics.fcp = Math.round(entry.startTime);
        }
      }

      this.track("performance_metric", metrics);
    } catch {}
  }

  // ---- Batching & sending ----

  private scheduleSend(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), BATCH_DEBOUNCE_MS);
  }

  flush(): void {
    if (this.queue.length === 0) return;
    try {
      const batch: EventBatch = {
        visitor_id: this.visitorId,
        session_id: this.sessionId,
        user_id: this.userId,
        events: [...this.queue],
        sent_at: new Date().toISOString(),
      };

      // Include device_info only once per session
      if (!this.deviceSent && this.deviceInfo) {
        batch.device_info = this.deviceInfo;
        this.deviceSent = true;
      }

      this.queue = [];
      this.send(batch);
    } catch {}
  }

  private send(batch: EventBatch): void {
    try {
      const basePath = typeof process !== "undefined"
        ? (process.env?.NEXT_PUBLIC_BASE_PATH || "")
        : "";
      const url = `${basePath}${ENDPOINT}`;
      const body = JSON.stringify(batch);

      // Prefer sendBeacon for reliability during page unload
      if (typeof navigator !== "undefined" && navigator.sendBeacon) {
        const sent = navigator.sendBeacon(url, body);
        if (sent) return;
      }

      // Fallback to fetch
      fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    } catch {}
  }

  // ---- Cleanup ----

  destroy(): void {
    if (typeof window !== "undefined") {
      window.removeEventListener("scroll", this.onScroll);
    }
    if (this.timer) clearTimeout(this.timer);
    this.flush();
  }
}

// ============ Export singleton ============

export const tracker = typeof window !== "undefined"
  ? GharSetuTracker.getInstance()
  : (null as unknown as GharSetuTracker);

export type { AnalyticsEvent, EventBatch };
export { GharSetuTracker };
