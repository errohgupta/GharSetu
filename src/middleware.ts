import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

const PROTECTED_ROUTES = ["/my-listings", "/post-ad", "/profile", "/messages"];
const ADMIN_ROUTES = ["/admin"];
const AUTH_ROUTES = ["/login", "/signup"];

const MAINTENANCE_SKIP = ["/admin", "/api", "/maintenance", "/_next", "/favicon.ico"];

// In-memory cache for maintenance mode (refreshed via API on toggle)
let maintenanceCache: { enabled: boolean; checkedAt: number } = { enabled: false, checkedAt: 0 };
const CACHE_TTL_MS = 30_000; // 30 seconds

/** Check maintenance mode via lightweight API call (cached) */
async function isMaintenanceMode(req: NextRequest): Promise<boolean> {
  const now = Date.now();
  if (now - maintenanceCache.checkedAt < CACHE_TTL_MS) {
    return maintenanceCache.enabled;
  }
  try {
    const url = new URL("/api/admin/maintenance", req.nextUrl.origin);
    const res = await fetch(url, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      maintenanceCache = { enabled: !!data.enabled, checkedAt: now };
      return maintenanceCache.enabled;
    }
  } catch { /* ignore */ }
  maintenanceCache.checkedAt = now;
  return false;
}

/** Security headers applied to every response */
function addSecurityHeaders(res: NextResponse): NextResponse {
  // Prevent MIME-type sniffing
  res.headers.set("X-Content-Type-Options", "nosniff");
  // Prevent clickjacking
  res.headers.set("X-Frame-Options", "DENY");
  // XSS protection (legacy browsers)
  res.headers.set("X-XSS-Protection", "1; mode=block");
  // Restrict referrer
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  // Permissions policy — microphone needed for voice search
  res.headers.set(
    "Permissions-Policy",
    "camera=(self), microphone=(self), geolocation=(self), payment=(), usb=()"
  );
  // CSP — unsafe-eval removed; unsafe-inline kept for styles (Next.js requirement)
  res.headers.set(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self'",
      "connect-src 'self' https://nominatim.openstreetmap.org",
      "frame-ancestors 'none'",
    ].join("; ")
  );
  // HSTS — enforces HTTPS after first visit (enable once TLS is configured)
  // res.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  return res;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Maintenance mode: redirect non-admin, non-API routes to /maintenance
  if (!MAINTENANCE_SKIP.some((p) => pathname.startsWith(p)) && await isMaintenanceMode(req)) {
    const maintenanceUrl = req.nextUrl.clone();
    maintenanceUrl.pathname = "/maintenance";
    maintenanceUrl.search = "";
    return addSecurityHeaders(NextResponse.redirect(maintenanceUrl));
  }

  const token = await getToken({
    req,
    secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
  });

  // Redirect logged-in users away from login/signup
  if (token && AUTH_ROUTES.some((r) => pathname.startsWith(r))) {
    const homeUrl = req.nextUrl.clone();
    homeUrl.pathname = "/";
    homeUrl.search = "";
    return addSecurityHeaders(NextResponse.redirect(homeUrl));
  }

  // Protected routes require valid session
  const isProtected = PROTECTED_ROUTES.some((r) => pathname.startsWith(r));
  if (isProtected && !token) {
    const loginUrl = req.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("callbackUrl", pathname);
    return addSecurityHeaders(NextResponse.redirect(loginUrl));
  }

  // Admin routes require admin role
  const isAdmin = ADMIN_ROUTES.some((r) => pathname.startsWith(r));
  if (isAdmin) {
    if (!token) {
      const loginUrl = req.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("callbackUrl", pathname);
      return addSecurityHeaders(NextResponse.redirect(loginUrl));
    }
    if (token.role !== "admin") {
      const homeUrl = req.nextUrl.clone();
      homeUrl.pathname = "/";
      homeUrl.search = "";
      return addSecurityHeaders(NextResponse.redirect(homeUrl));
    }
  }

  return addSecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: [
    // Auth & protected pages
    "/admin/:path*",
    "/my-listings",
    "/post-ad",
    "/profile",
    "/login",
    "/signup",
    // Also apply security headers to all pages and API routes
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
