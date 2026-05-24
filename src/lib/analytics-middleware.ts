/**
 * Analytics request-tracking middleware.
 *
 * Provides `extractRequestMeta(req)` which pulls every piece of
 * server-side metadata from an incoming NextRequest and returns a
 * flat object that can be merged into analytics events.
 */

import { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface RequestMeta {
  requestId: string;
  startTime: number;
  ipAddress: string;
  userAgent: string;

  // Parsed UA
  browserName: string;
  browserVersion: string;
  osName: string;
  osVersion: string;
  deviceType: string;
  deviceVendor: string;
  deviceModel: string;

  // Identity
  visitorId: string | null;
  sessionId: string | null;
  userId: string | null;

  // UTM
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmTerm: string | null;
  utmContent: string | null;
}

// ─── IP extraction ───────────────────────────────────────────────────────────

function extractIP(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

// ─── UA Parsing (server-side, same logic as device-collector.ts) ─────────────

function detectBrowser(ua: string): string {
  if (ua.includes("Edg/")) return "Edge";
  if (ua.includes("OPR/") || ua.includes("Opera")) return "Opera";
  if (ua.includes("Brave")) return "Brave";
  if (ua.includes("Vivaldi")) return "Vivaldi";
  if (ua.includes("Samsung")) return "Samsung Internet";
  if (ua.includes("UCBrowser")) return "UC Browser";
  if (ua.includes("Firefox/")) return "Firefox";
  if (ua.includes("CriOS")) return "Chrome iOS";
  if (ua.includes("FxiOS")) return "Firefox iOS";
  if (ua.includes("Chrome/") && !ua.includes("Edg/")) return "Chrome";
  if (ua.includes("Safari/") && !ua.includes("Chrome")) return "Safari";
  return "Unknown";
}

function detectBrowserVersion(ua: string): string {
  const patterns: RegExp[] = [
    /Edg\/(\d+[\d.]*)/,
    /(?:OPR|Opera)\/(\d+[\d.]*)/,
    /Firefox\/(\d+[\d.]*)/,
    /SamsungBrowser\/(\d+[\d.]*)/,
    /UCBrowser\/(\d+[\d.]*)/,
    /Chrome\/(\d+[\d.]*)/,
    /Version\/(\d+[\d.]*)/,
  ];
  for (const regex of patterns) {
    const m = ua.match(regex);
    if (m) return m[1];
  }
  return "Unknown";
}

function detectOS(ua: string): string {
  if (/Windows/.test(ua)) return "Windows";
  if (/Android/.test(ua)) return "Android";
  if (/iPhone|iPad|iPod/.test(ua)) return "iOS";
  if (/Mac OS X|macOS/.test(ua)) return "macOS";
  if (/Linux/.test(ua)) return "Linux";
  if (/CrOS/.test(ua)) return "Chrome OS";
  return "Unknown";
}

function detectOSVersion(ua: string): string {
  const patterns: RegExp[] = [
    /Windows NT (\d+\.\d+)/,
    /Android (\d+[\d.]*)/,
    /OS (\d+[_\d]*)/,
    /Mac OS X (\d+[_\d.]*)/,
  ];
  for (const regex of patterns) {
    const m = ua.match(regex);
    if (m) return m[1].replace(/_/g, ".");
  }
  return "Unknown";
}

function detectDeviceType(ua: string): string {
  if (/Tablet|iPad|PlayBook|Silk/.test(ua)) return "tablet";
  if (
    /Mobile|Android.*Mobile|iPhone|iPod|IEMobile|Opera Mini|Opera Mobi/.test(ua)
  )
    return "mobile";
  return "desktop";
}

function detectDeviceVendor(ua: string): string {
  if (/iPhone|iPad|iPod|Macintosh/.test(ua)) return "Apple";
  if (/Samsung/.test(ua)) return "Samsung";
  if (/Xiaomi|Redmi|POCO/.test(ua)) return "Xiaomi";
  if (/OnePlus/.test(ua)) return "OnePlus";
  if (/OPPO/.test(ua)) return "OPPO";
  if (/vivo/.test(ua)) return "Vivo";
  if (/Realme/.test(ua)) return "Realme";
  if (/Motorola|moto/.test(ua)) return "Motorola";
  if (/LG/.test(ua)) return "LG";
  if (/Huawei/.test(ua)) return "Huawei";
  if (/Google|Pixel/.test(ua)) return "Google";
  if (/Nokia/.test(ua)) return "Nokia";
  if (/Sony|Xperia/.test(ua)) return "Sony";
  return "Unknown";
}

function detectDeviceModel(ua: string): string {
  const androidMatch = ua.match(
    /Android[\s\d.]*;[^;]*;\s*([^)\/]+?)(?:\s*Build|\s*\))/
  );
  if (androidMatch) return androidMatch[1].trim();
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/iPod/.test(ua)) return "iPod";
  return "Unknown";
}

// ─── Cookie helpers ──────────────────────────────────────────────────────────

function getCookie(req: NextRequest, name: string): string | null {
  return req.cookies.get(name)?.value ?? null;
}

// ─── UTM extraction ──────────────────────────────────────────────────────────

function extractUTM(url: URL) {
  return {
    utmSource: url.searchParams.get("utm_source"),
    utmMedium: url.searchParams.get("utm_medium"),
    utmCampaign: url.searchParams.get("utm_campaign"),
    utmTerm: url.searchParams.get("utm_term"),
    utmContent: url.searchParams.get("utm_content"),
  };
}

// ─── Main extractor ──────────────────────────────────────────────────────────

/**
 * Extract all available metadata from an incoming request.
 * This is a pure extraction step — no DB writes, no side effects.
 */
export async function extractRequestMeta(
  req: NextRequest
): Promise<RequestMeta> {
  const startTime = Date.now();
  const requestId = crypto.randomUUID();
  const ipAddress = extractIP(req);
  const ua = req.headers.get("user-agent") || "";

  // Parse URL for UTM params
  let url: URL;
  try {
    url = new URL(req.url);
  } catch {
    url = new URL("http://localhost");
  }

  // Extract user_id from JWT (best-effort, never throw)
  let userId: string | null = null;
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    userId = token?.sub ?? null;
  } catch {
    // No valid token — that's fine
  }

  return {
    requestId,
    startTime,
    ipAddress,
    userAgent: ua,

    // Parsed UA
    browserName: detectBrowser(ua),
    browserVersion: detectBrowserVersion(ua),
    osName: detectOS(ua),
    osVersion: detectOSVersion(ua),
    deviceType: detectDeviceType(ua),
    deviceVendor: detectDeviceVendor(ua),
    deviceModel: detectDeviceModel(ua),

    // Identity (from cookies)
    visitorId: getCookie(req, "gs_vid"),
    sessionId: getCookie(req, "gs_sid"),
    userId,

    // UTM
    ...extractUTM(url),
  };
}
