import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { SupportTicket } from "@/models/SupportTicket";
import { auth } from "@/lib/auth";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { sanitizeLine, sanitizeText, truncate } from "@/lib/sanitize";
import { parsePage, parseLimit } from "@/lib/validate";
import { ok, created, fail, unauthorized, forbidden, rateLimited, serverError } from "@/lib/api-response";

function serializeTicket(t: any) {
  return {
    id: t._id.toString(),
    userId: t.userId,
    userName: t.userName,
    subject: t.subject,
    message: t.message,
    status: t.status,
    adminReply: t.adminReply,
    createdAt: t.createdAt?.toISOString?.() || t.createdAt,
    repliedAt: t.repliedAt?.toISOString?.() || t.repliedAt,
  };
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    await connectDB();

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    const page = parsePage(searchParams.get("page"));
    const limit = parseLimit(searchParams.get("limit"), 20, 100);

    const isAdmin = (session.user as any).role === "admin";

    let filter: any = {};
    if (userId) {
      // Non-admins can only view their own tickets
      if (!isAdmin && userId !== session.user.id) {
        return forbidden();
      }
      filter.userId = userId;
    } else if (!isAdmin) {
      filter.userId = session.user.id;
    }

    const skip = (page - 1) * limit;

    const [tickets, total] = await Promise.all([
      SupportTicket.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      SupportTicket.countDocuments(filter),
    ]);

    return ok({
      tickets: tickets.map((t: any) => serializeTicket(t)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return serverError(error, "GET /api/support");
  }
}

const RL_SUPPORT = { id: "support-create", limit: 5, windowSeconds: 3600 }; // 5/hr

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    // Rate limit by user
    const rl = rateLimit(RL_SUPPORT, session.user.id!);
    if (!rl.allowed) return rateLimited(rateLimitHeaders(rl));

    // H10: Body size limit
    const contentLength = parseInt(req.headers.get("content-length") || "0");
    if (contentLength > 2 * 1024 * 1024) return fail("Request too large");

    const body = await req.json();
    const subject = truncate(sanitizeLine(String(body.subject || "")), 200);
    const message = truncate(sanitizeText(String(body.message || "")), 2000);

    if (!subject) return fail("Subject is required");
    if (!message) return fail("Message is required");

    await connectDB();

    const ticket = await SupportTicket.create({
      userId: session.user.id,
      userName: session.user.name || "",
      subject,
      message,
      status: "open",
    });

    return created(
      serializeTicket(ticket),
      rateLimitHeaders(rl),
    );
  } catch (error) {
    return serverError(error, "POST /api/support");
  }
}
