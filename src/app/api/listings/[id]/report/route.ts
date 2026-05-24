import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Report } from "@/models/Report";
import { Listing } from "@/models/Listing";
import { auth } from "@/lib/auth";
import { sanitizeLine, sanitizeText } from "@/lib/sanitize";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { ok, fail, unauthorized, notFound, rateLimited, serverError } from "@/lib/api-response";
import { isValidObjectId } from "@/lib/validate-id";

const VALID_REASONS = [
  "spam",
  "misleading",
  "prohibited",
  "duplicate",
  "fraud",
  "offensive",
  "other",
];

const RL_REPORT = { id: "listing-report", limit: 10, windowSeconds: 3600 }; // 10 reports/hr

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!isValidObjectId(params.id)) return fail("Invalid listing ID");

    const session = await auth();
    if (!session?.user) return unauthorized();

    const rl = rateLimit(RL_REPORT, session.user.id!);
    if (!rl.allowed) return rateLimited(rateLimitHeaders(rl));

    const body = await req.json().catch(() => null);
    if (!body) return fail("Invalid request body");

    const reason = sanitizeLine(String(body.reason || "")).toLowerCase();
    if (!VALID_REASONS.includes(reason)) {
      return fail(`Invalid reason. Must be one of: ${VALID_REASONS.join(", ")}`);
    }

    const details = sanitizeText(String(body.details || "")).slice(0, 500);

    await connectDB();

    const listing = await Listing.findById(params.id).select("title seller").lean();
    if (!listing) return notFound("Listing not found");

    // Can't report own listing
    if ((listing as any).seller?.id === session.user.id) {
      return fail("You cannot report your own listing");
    }

    try {
      await Report.create({
        listingId: params.id,
        listingTitle: (listing as any).title,
        reporterId: session.user.id,
        reporterName: session.user.name || "User",
        reason,
        details,
      });
    } catch (err: any) {
      if (err?.code === 11000) {
        return fail("You have already reported this listing");
      }
      throw err;
    }

    return ok({ reported: true }, 201, rateLimitHeaders(rl));
  } catch (error) {
    return serverError(error, "POST /api/listings/[id]/report");
  }
}
