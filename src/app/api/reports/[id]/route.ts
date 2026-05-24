import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Report } from "@/models/Report";
import { auth } from "@/lib/auth";
import { ok, fail, unauthorized, notFound, serverError } from "@/lib/api-response";
import { isValidObjectId } from "@/lib/validate-id";
import { ActivityLog } from "@/models/ActivityLog";

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!isValidObjectId(params.id)) return fail("Invalid report ID");

    const session = await auth();
    if (!session?.user || (session.user as any).role !== "admin") return unauthorized();

    let body: any;
    try { body = await req.json(); } catch { return fail("Invalid request body"); }

    const { status } = body;
    if (!status || !["reviewed", "dismissed"].includes(status)) {
      return fail("Status must be 'reviewed' or 'dismissed'");
    }

    await connectDB();

    const updated = await Report.findByIdAndUpdate(
      params.id,
      { $set: { status } },
      { returnDocument: "after" }
    ).lean();

    if (!updated) return notFound("Report not found");

    ActivityLog.create({
      action: `report_${status}`,
      entity: params.id,
      entityName: (updated as any).listingTitle || params.id,
      performedBy: (session.user as any).id || "admin",
      performedByName: session.user.name || "Admin",
      targetType: "report",
      targetId: params.id,
      details: { status, listingId: (updated as any).listingId },
      ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
    }).catch((e: Error) => console.error("ActivityLog failed:", e.message));

    const r: any = updated;
    return ok({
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
    });
  } catch (error) {
    return serverError(error, "PUT /api/reports/[id]");
  }
}
