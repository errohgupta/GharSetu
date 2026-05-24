import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { ActivityLog } from "@/models/ActivityLog";
import { auth } from "@/lib/auth";
import { ok, created, fail, unauthorized, rateLimited, serverError } from "@/lib/api-response";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { sanitizeLine, sanitizeText } from "@/lib/sanitize";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).role !== "admin") {
      return unauthorized();
    }

    await connectDB();

    const logs = await ActivityLog.find({}).sort({ createdAt: -1 }).limit(200).lean();

    const serialized = logs.map((l: any) => ({
      id: l._id.toString(),
      action: l.action,
      entity: l.entity,
      entityName: l.entityName,
      details: l.details,
      performedBy: l.performedBy,
      createdAt: l.createdAt?.toISOString?.() || l.createdAt,
    }));

    return ok(serialized);
  } catch (error: unknown) {
    return serverError(error, "GET /api/logs");
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).role !== "admin") {
      return unauthorized();
    }

    // Rate limit: 30 requests per minute per user
    const rl = rateLimit(
      { id: "logs-post", limit: 30, windowSeconds: 60 },
      session.user.id!
    );
    if (!rl.allowed) {
      return rateLimited(rateLimitHeaders(rl));
    }

    const body = await req.json();
    const { action, entity, entityName, details } = body;

    if (!action || !entity || !entityName) {
      return fail("action, entity, and entityName are required");
    }

    const cleanAction = sanitizeLine(action);
    const cleanEntity = sanitizeLine(entity);
    const cleanEntityName = sanitizeLine(entityName);
    const cleanDetails = details ? sanitizeText(details) : "";

    await connectDB();

    const log = await ActivityLog.create({
      action: cleanAction,
      entity: cleanEntity,
      entityName: cleanEntityName,
      details: cleanDetails,
      performedBy: session.user.name || "Unknown",
    });

    return created(
      {
        id: log._id.toString(),
        action: log.action,
        entity: log.entity,
        entityName: log.entityName,
        details: log.details,
        performedBy: log.performedBy,
        createdAt: log.createdAt.toISOString(),
      },
      rateLimitHeaders(rl)
    );
  } catch (error: unknown) {
    return serverError(error, "POST /api/logs");
  }
}
