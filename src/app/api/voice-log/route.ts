import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { getToken } from "next-auth/jwt";
import { connectDB } from "@/lib/db";
import { VoiceSearchLog } from "@/models";
import { sanitizeLine } from "@/lib/sanitize";

function getIP(req: NextRequest): string {
  const realIP = req.headers.get("x-real-ip");
  if (realIP) return realIP;
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const ips = forwarded.split(",").map((ip) => ip.trim());
    return ips[ips.length - 1];
  }
  return "unknown";
}

export async function POST(req: NextRequest) {
  try {
    // H10/H12: Check content-length before parsing
    const contentLength = parseInt(req.headers.get("content-length") || "0");
    if (contentLength > 2 * 1024 * 1024) {
      return NextResponse.json({ ok: false, error: "Request too large" }, { status: 413 });
    }

    await connectDB();
    const body = await req.json();
    const token = await getToken({ req });

    // C4: Validate and sanitize every field
    const sanitized = {
      transcript: sanitizeLine(String(body.transcript || "")).slice(0, 500),
      alternatives: Array.isArray(body.alternatives)
        ? body.alternatives.slice(0, 3).map((a: any) => sanitizeLine(String(a || "")).slice(0, 500))
        : [],
      confidence: Math.max(0, Math.min(1, Number(body.confidence) || 0)),
      languageRequested: ["en-IN", "hi-IN", "en-US"].includes(body.languageRequested)
        ? body.languageRequested
        : "en-IN",
      duration: Math.max(0, Math.min(30000, Number(body.duration) || 0)),
      status: ["success", "error", "timeout", "cancelled", "no_speech", "denied"].includes(body.status)
        ? body.status
        : "error",
      errorType: sanitizeLine(String(body.errorType || "")).slice(0, 100),
      errorMessage: sanitizeLine(String(body.errorMessage || "")).slice(0, 200),
      searchPage: ["home", "search", "messages"].includes(body.searchPage)
        ? body.searchPage
        : "search",
      device: body.device
        ? {
            type: sanitizeLine(String(body.device.type || "")).slice(0, 50),
            os: sanitizeLine(String(body.device.os || "")).slice(0, 50),
            browser: sanitizeLine(String(body.device.browser || "")).slice(0, 50),
            browserVersion: sanitizeLine(String(body.device.browserVersion || "")).slice(0, 50),
          }
        : undefined,
    };

    const logEntry = await VoiceSearchLog.create({
      ...sanitized,
      userId: token?.id || undefined,
      sessionId: crypto.randomUUID(),
      searchExecuted: false,
      ipAddress: getIP(req),
    });

    return NextResponse.json({ ok: true, id: logEntry._id });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();

    if (!body.id || typeof body.id !== "string" || !mongoose.isValidObjectId(body.id)) {
      return NextResponse.json({ ok: false, error: "Invalid log id" }, { status: 400 });
    }

    const update: Record<string, any> = {};
    if (body.searchExecuted !== undefined) update.searchExecuted = Boolean(body.searchExecuted);
    if (body.searchResultCount !== undefined) update.searchResultCount = Math.max(0, Math.min(10000, Number(body.searchResultCount) || 0));
    if (body.resultClicked !== undefined) update.resultClicked = Boolean(body.resultClicked);

    await VoiceSearchLog.findByIdAndUpdate(body.id, { $set: update });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
