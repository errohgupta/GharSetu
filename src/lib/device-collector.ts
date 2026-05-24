/**
 * Device Collector — captures 30+ browser data points for trust & safety logging.
 * Runs client-side only. All collection is best-effort (graceful fallbacks).
 */

export interface DeviceInfo {
  // Device & UA
  userAgent?: string;
  browserName?: string;
  browserVersion?: string;
  osName?: string;
  osVersion?: string;
  deviceType?: string;
  deviceVendor?: string;
  deviceModel?: string;

  // Screen
  screenWidth?: number;
  screenHeight?: number;
  screenColorDepth?: number;
  screenPixelRatio?: number;
  viewportWidth?: number;
  viewportHeight?: number;
  touchSupport?: boolean;
  maxTouchPoints?: number;

  // Hardware
  hardwareConcurrency?: number;
  deviceMemory?: number;
  gpuRenderer?: string;
  gpuVendor?: string;

  // Battery
  batteryLevel?: number;
  batteryCharging?: boolean;

  // Network
  connectionType?: string;
  connectionDownlink?: number;
  connectionRTT?: number;

  // Browser
  language?: string;
  languages?: string[];
  timezone?: string;
  timezoneOffset?: number;
  cookiesEnabled?: boolean;
  doNotTrack?: string;
  platform?: string;

  // Fingerprints
  canvasFingerprint?: string;
  webglFingerprint?: string;

  // Features
  pdfViewerEnabled?: boolean;
  webRTCEnabled?: boolean;
  webGLEnabled?: boolean;

  // Referrer
  referrer?: string;
  pageUrl?: string;

  // Permissions
  permissions?: {
    geolocation?: string;
    camera?: string;
    microphone?: string;
    notifications?: string;
  };

  // Composite
  fingerprint?: string;
}

// ========== UA Parsing ==========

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
  const patterns: [string, RegExp][] = [
    ["Edge", /Edg\/(\d+[\d.]*)/],
    ["Opera", /(?:OPR|Opera)\/(\d+[\d.]*)/],
    ["Firefox", /Firefox\/(\d+[\d.]*)/],
    ["Samsung", /SamsungBrowser\/(\d+[\d.]*)/],
    ["UC", /UCBrowser\/(\d+[\d.]*)/],
    ["Chrome", /Chrome\/(\d+[\d.]*)/],
    ["Safari", /Version\/(\d+[\d.]*)/],
  ];
  for (const [, regex] of patterns) {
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
  const patterns: [string, RegExp][] = [
    ["Windows", /Windows NT (\d+\.\d+)/],
    ["Android", /Android (\d+[\d.]*)/],
    ["iOS", /OS (\d+[_\d]*)/],
    ["macOS", /Mac OS X (\d+[_\d.]*)/],
  ];
  for (const [, regex] of patterns) {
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
  // Try Android model
  const androidMatch = ua.match(
    /Android[\s\d.]*;[^;]*;\s*([^)\/]+?)(?:\s*Build|\s*\))/
  );
  if (androidMatch) return androidMatch[1].trim();
  // iOS device
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/iPod/.test(ua)) return "iPod";
  return "Unknown";
}

// ========== Hashing ==========

async function hashString(str: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(str);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// ========== Main Collector ==========

export async function collectDeviceInfo(): Promise<DeviceInfo> {
  const info: DeviceInfo = {};

  try {
    // 1. User Agent parsing
    const ua = navigator.userAgent;
    info.userAgent = ua;
    info.browserName = detectBrowser(ua);
    info.browserVersion = detectBrowserVersion(ua);
    info.osName = detectOS(ua);
    info.osVersion = detectOSVersion(ua);
    info.deviceType = detectDeviceType(ua);
    info.deviceVendor = detectDeviceVendor(ua);
    info.deviceModel = detectDeviceModel(ua);

    // 2. Screen
    info.screenWidth = screen.width;
    info.screenHeight = screen.height;
    info.screenColorDepth = screen.colorDepth;
    info.screenPixelRatio = window.devicePixelRatio;
    info.viewportWidth = window.innerWidth;
    info.viewportHeight = window.innerHeight;
    info.touchSupport = "ontouchstart" in window;
    info.maxTouchPoints = navigator.maxTouchPoints || 0;

    // 3. Hardware
    info.hardwareConcurrency = navigator.hardwareConcurrency || 0;
    info.deviceMemory = (navigator as any).deviceMemory || 0;

    // 4. GPU (WebGL)
    try {
      const canvas = document.createElement("canvas");
      const gl =
        canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      if (gl) {
        const debugInfo = (gl as any).getExtension("WEBGL_debug_renderer_info");
        if (debugInfo) {
          info.gpuVendor = (gl as any).getParameter(
            debugInfo.UNMASKED_VENDOR_WEBGL
          );
          info.gpuRenderer = (gl as any).getParameter(
            debugInfo.UNMASKED_RENDERER_WEBGL
          );
        }
      }
    } catch {}

    // 5. Battery
    try {
      if ("getBattery" in navigator) {
        const battery = await (navigator as any).getBattery();
        info.batteryLevel = battery.level;
        info.batteryCharging = battery.charging;
      }
    } catch {}

    // 6. Network
    try {
      const conn = (navigator as any).connection;
      if (conn) {
        info.connectionType = conn.effectiveType;
        info.connectionDownlink = conn.downlink;
        info.connectionRTT = conn.rtt;
      }
    } catch {}

    // 7. Browser info
    info.language = navigator.language;
    info.languages = Array.from(navigator.languages || []);
    info.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    info.timezoneOffset = new Date().getTimezoneOffset();
    info.cookiesEnabled = navigator.cookieEnabled;
    info.doNotTrack = navigator.doNotTrack || "unspecified";
    info.platform = navigator.platform;

    // 8. Canvas fingerprint
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 200;
      canvas.height = 50;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.textBaseline = "top";
        ctx.font = "14px Arial";
        ctx.fillStyle = "#f60";
        ctx.fillRect(125, 1, 62, 20);
        ctx.fillStyle = "#069";
        ctx.fillText("GharSetu fingerprint", 2, 15);
        ctx.fillStyle = "rgba(102, 204, 0, 0.7)";
        ctx.fillText("GharSetu fingerprint", 4, 17);
        info.canvasFingerprint = await hashString(canvas.toDataURL());
      }
    } catch {}

    // 9. Permissions status
    try {
      if ("permissions" in navigator) {
        const [geo, cam, mic, notif] = await Promise.allSettled([
          navigator.permissions.query({ name: "geolocation" }),
          navigator.permissions.query({ name: "camera" as PermissionName }),
          navigator.permissions.query({ name: "microphone" as PermissionName }),
          navigator.permissions.query({ name: "notifications" }),
        ]);
        info.permissions = {
          geolocation:
            geo.status === "fulfilled" ? geo.value.state : "unknown",
          camera: cam.status === "fulfilled" ? cam.value.state : "unknown",
          microphone: mic.status === "fulfilled" ? mic.value.state : "unknown",
          notifications:
            notif.status === "fulfilled" ? notif.value.state : "unknown",
        };
      }
    } catch {}

    // 10. Features
    info.pdfViewerEnabled = (navigator as any).pdfViewerEnabled || false;
    info.webRTCEnabled = !!window.RTCPeerConnection;
    info.webGLEnabled = !!document.createElement("canvas").getContext("webgl");

    // 11. Referrer
    info.referrer = document.referrer || "";
    info.pageUrl = window.location.href;

    // 12. Composite fingerprint
    const fpString = [
      info.userAgent,
      info.screenWidth,
      info.screenHeight,
      info.screenColorDepth,
      info.screenPixelRatio,
      info.hardwareConcurrency,
      info.deviceMemory,
      info.gpuRenderer,
      info.timezone,
      info.platform,
      info.canvasFingerprint,
      info.language,
    ].join("|");
    info.fingerprint = await hashString(fpString);
  } catch {
    // Graceful degradation — return whatever we collected
  }

  return info;
}
