import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Report } from "@/models/Report";
import { auth } from "@/lib/auth";
import { ok, unauthorized, rateLimited, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";

const RL_REPORTS = { id: "admin-reports", limit: 60, windowSeconds: 60 };

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).role !== "admin") return unauthorized();

    const rl = rateLimit(RL_REPORTS, session.user.id!);
    if (!rl.allowed) return rateLimited(rateLimitHeaders(rl));

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "50")));

    await connectDB();

    const filter: any = {};
    if (status && ["pending", "reviewed", "dismissed"].includes(status)) {
      filter.status = status;
    }

    const [reports, total] = await Promise.all([
      Report.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Report.countDocuments(filter),
    ]);

    return ok({
      reports: reports.map((r: any) => ({
        id: r._id.toString(),
        listingId: r.listingId,
        listingTitle: r.listingTitle,
        reporterId: r.reporterId,
        reporterName: r.reporterName,
        reason: r.reason,
        details: r.details,
        status: r.status,
        createdAt: r.createdAt?.toISOString?.() || r.createdAt,
        updatedAt: r.updatedAt?.toISOString?.() || r.updatedAt,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return serverError(error, "GET /api/reports");
  }
}
