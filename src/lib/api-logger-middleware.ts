import { NextRequest, NextResponse } from "next/server";
import { createRequestLogger, logApiRequest } from "@/lib/logger";
import { auth } from "@/lib/auth";

type RouteHandler = (
  req: NextRequest,
  context?: any
) => Promise<NextResponse | Response>;

/**
 * Wraps an API route handler to automatically log requests and responses.
 *
 * Usage:
 *   export const GET = withApiLogging(async (req) => {
 *     // your handler
 *     return ok({ data: "hello" });
 *   });
 *
 *   export const POST = withApiLogging(async (req, context) => {
 *     // your handler with route params
 *     return ok({ id: context.params.id });
 *   });
 */
export function withApiLogging(handler: RouteHandler): RouteHandler {
  return async (req: NextRequest, context?: any) => {
    const start = Date.now();
    const method = req.method;
    const url = req.nextUrl.pathname + req.nextUrl.search;
    const ip = getClientIp(req);
    const userAgent = req.headers.get("user-agent") || undefined;

    // Create a request-scoped logger
    const reqLogger = createRequestLogger({
      method,
      url,
      ip,
    });

    // Try to get authenticated user (non-blocking)
    let userId: string | undefined;
    try {
      const session = await auth();
      userId = session?.user?.id;
      if (userId) {
        reqLogger.child({ user_id: userId });
      }
    } catch {
      // Auth check is best-effort for logging
    }

    // Sanitize and log request body (for non-GET requests)
    if (method !== "GET" && method !== "HEAD") {
      try {
        const clonedReq = req.clone();
        const bodyText = await clonedReq.text();
        if (bodyText) {
          const bodySize = Buffer.byteLength(bodyText, "utf8");
          // Only log body summary, never raw body (may contain PII)
          reqLogger.debug(
            { body_size: bodySize },
            `Request body: ${bodySize} bytes`
          );
        }
      } catch {
        // Body may not be readable, that's fine
      }
    }

    reqLogger.debug(`--> ${method} ${url}`);

    let response: NextResponse | Response;
    let statusCode: number;

    try {
      response = await handler(req, context);
      statusCode = response.status;
    } catch (error: unknown) {
      const elapsed = Date.now() - start;
      const err =
        error instanceof Error ? error : new Error(String(error));

      reqLogger.error(
        {
          err,
          response_time_ms: elapsed,
          user_id: userId,
        },
        `!!! ${method} ${url} unhandled error: ${err.message}`
      );

      // Re-throw so Next.js handles the error response
      throw error;
    }

    const elapsed = Date.now() - start;

    // Determine response body size from headers if available
    const contentLength = response.headers.get("content-length");
    const bodySize = contentLength ? parseInt(contentLength, 10) : undefined;

    // Log the completed request
    logApiRequest({
      method,
      url,
      userId,
      ip,
      userAgent,
      statusCode,
      responseTimeMs: elapsed,
      bodySize,
    });

    // Log slow requests as warnings
    if (elapsed > 3000) {
      reqLogger.warn(
        {
          response_time_ms: elapsed,
          status: statusCode,
          user_id: userId,
        },
        `Slow request: ${method} ${url} took ${elapsed}ms`
      );
    }

    // Log errors
    if (statusCode >= 500) {
      reqLogger.error(
        {
          status: statusCode,
          response_time_ms: elapsed,
          user_id: userId,
        },
        `<-- ${method} ${url} ${statusCode} ${elapsed}ms`
      );
    } else if (statusCode >= 400) {
      reqLogger.warn(
        {
          status: statusCode,
          response_time_ms: elapsed,
          user_id: userId,
        },
        `<-- ${method} ${url} ${statusCode} ${elapsed}ms`
      );
    } else {
      reqLogger.debug(
        {
          status: statusCode,
          response_time_ms: elapsed,
        },
        `<-- ${method} ${url} ${statusCode} ${elapsed}ms`
      );
    }

    return response;
  };
}

/**
 * Extract client IP from request headers.
 * Checks standard proxy headers in priority order.
 */
function getClientIp(req: NextRequest): string {
  // Check forwarded headers (set by reverse proxy / load balancer)
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    // x-forwarded-for may contain multiple IPs: client, proxy1, proxy2
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim();

  // Fallback: Next.js may provide IP on the request
  return (req as any).ip || "unknown";
}
