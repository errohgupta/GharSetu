"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { tracker } from "@/lib/tracker";
import { useAuth } from "@/lib/auth-context";

const CONSENT_KEY = "gharsetu_consent";

function hasConsent(): boolean {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return true; // Not yet asked = essential tracking allowed
    const parsed = JSON.parse(raw);
    return parsed.accepted !== false;
  } catch {
    return true;
  }
}

export default function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const prevPathname = useRef<string>("");
  const initialized = useRef(false);

  // Initialize tracker once
  useEffect(() => {
    if (!tracker || initialized.current) return;
    if (!hasConsent()) return;

    initialized.current = true;
    tracker.init().then(() => {
      tracker.trackPageView();
    }).catch(() => {});

    // Performance metrics after load
    const onLoad = () => {
      setTimeout(() => {
        try { tracker.trackPerformance(); } catch {}
      }, 3000);
    };
    if (document.readyState === "complete") {
      onLoad();
    } else {
      window.addEventListener("load", onLoad, { once: true });
    }

    // Web Vitals via PerformanceObserver (LCP, CLS, FID)
    try {
      if (typeof PerformanceObserver !== "undefined") {
        // LCP
        const lcpObs = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const last = entries[entries.length - 1] as any;
          if (last) {
            tracker.track("performance_metric", { lcp: Math.round(last.startTime) });
          }
        });
        lcpObs.observe({ type: "largest-contentful-paint", buffered: true });

        // CLS
        let clsValue = 0;
        const clsObs = new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as any[]) {
            if (!entry.hadRecentInput) {
              clsValue += entry.value;
            }
          }
        });
        clsObs.observe({ type: "layout-shift", buffered: true });

        // Report CLS on page hide
        const reportCLS = () => {
          tracker.track("performance_metric", { cls: Math.round(clsValue * 1000) / 1000 });
        };
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "hidden") reportCLS();
        }, { once: true });

        // FID
        const fidObs = new PerformanceObserver((list) => {
          const entry = list.getEntries()[0] as any;
          if (entry) {
            tracker.track("performance_metric", { fid: Math.round(entry.processingStart - entry.startTime) });
          }
        });
        fidObs.observe({ type: "first-input", buffered: true });
      }
    } catch {}

    // Page exit on beforeunload
    const onBeforeUnload = () => {
      try {
        tracker.trackPageExit();
        tracker.flush();
      } catch {}
    };
    window.addEventListener("beforeunload", onBeforeUnload);

    // Global error tracking
    const onError = (event: ErrorEvent) => {
      try {
        tracker.track("error_occurred", {
          message: event.message,
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
        });
      } catch {}
    };
    window.addEventListener("error", onError);

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      try {
        tracker.track("error_occurred", {
          message: String(event.reason),
          type: "unhandled_rejection",
        });
      } catch {}
    };
    window.addEventListener("unhandledrejection", onUnhandledRejection);

    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onUnhandledRejection);
      window.removeEventListener("load", onLoad);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Track page views on route change
  useEffect(() => {
    if (!tracker || !initialized.current) return;
    if (!hasConsent()) return;
    if (prevPathname.current && prevPathname.current !== pathname) {
      // Exit previous page
      tracker.trackPageExit();
      // View new page
      tracker.trackPageView();
    }
    prevPathname.current = pathname;
  }, [pathname]);

  // Identify user on auth state change
  useEffect(() => {
    if (!tracker || !initialized.current) return;
    if (user?.id) {
      tracker.identify(user.id);
    }
  }, [user?.id]);

  return <>{children}</>;
}
