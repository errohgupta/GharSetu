/**
 * Standardised API response helpers.
 *
 * Every API route should use these instead of raw NextResponse.json()
 * so the client always gets a predictable shape:
 *
 *   { success: true,  data: ... }
 *   { success: false, error: "..." }
 */

import { NextResponse } from "next/server";

export function ok<T>(data: T, status = 200, headers?: HeadersInit) {
  return NextResponse.json({ success: true, data }, { status, headers });
}

export function created<T>(data: T, headers?: HeadersInit) {
  return ok(data, 201, headers);
}

export function fail(
  error: string,
  status = 400,
  headers?: HeadersInit
) {
  return NextResponse.json({ success: false, error }, { status, headers });
}

/** 401 Unauthorized */
export function unauthorized(msg = "Unauthorized") {
  return fail(msg, 401);
}

/** 403 Forbidden */
export function forbidden(msg = "Forbidden") {
  return fail(msg, 403);
}

/** 404 Not Found */
export function notFound(msg = "Not found") {
  return fail(msg, 404);
}

/** 409 Conflict */
export function conflict(msg: string) {
  return fail(msg, 409);
}

/** 413 Payload Too Large */
export function tooLarge(msg = "Payload too large") {
  return fail(msg, 413);
}

/** 429 Rate Limited */
export function rateLimited(headers: HeadersInit) {
  return fail("Too many requests. Please try again later.", 429, headers);
}

/** 500 — never leaks stack traces or internal details */
export function serverError(error: unknown, context?: string) {
  // Log full error server-side for debugging
  console.error(`[API Error]${context ? ` ${context}:` : ""}`, error);
  return fail("Internal server error", 500);
}
