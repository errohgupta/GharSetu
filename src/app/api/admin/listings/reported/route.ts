import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api-middleware";
import { connectDB } from "@/lib/db";
import { Report } from "@/models/Report";
import { Listing } from "@/models/Listing";
import { ActivityLog } from "@/models/ActivityLog";
import { ok, fail, notFound, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = Math.min(parseInt(searchParams.get("limit") || "30"), 100);
    const status = searchParams.get("status") || "pending";

    const filter: Record<string, any> = {};
    if (status !== "all") filter.status = status;

    const [reports, total] = await Promise.all([
      Report.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Report.countDocuments(filter),
    ]);

    // Enrich with listing data
    const listingIds = Array.from(new Set(reports.map((r: any) => r.listingId)));
    const listings = await Listing.find({ _id: { $in: listingIds } })
      .select("title category price status images seller location")
      .lean();
    const listingMap = new Map(
      listings.map((l: any) => [l._id.toString(), l])
    );

    const formatDoc = (doc: any) => ({
      ...doc,
      id: doc._id.toString(),
      _id: undefined,
    });

    const enrichedReports = reports.map((r: any) => ({
      ...formatDoc(r),
      listing: listingMap.has(r.listingId)
        ? formatDoc(listingMap.get(r.listingId))
        : null,
    }));

    return ok({
      reports: enrichedReports,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return serverError(error, "GET /api/admin/listings/reported");
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    const body = await req.json();
    const { action, reportId, reason } = body;
    const adminName = (session.user as any).name || "Admin";

    if (!action || !reportId) {
      return fail("action and reportId required");
    }

    await connectDB();

    const report = await Report.findById(reportId).lean();
    if (!report) {
      return notFound("Report not found");
    }

    switch (action) {
      case "dismiss": {
        await Report.findByIdAndUpdate(reportId, { status: "dismissed" });
        await ActivityLog.create({
          action: "dismissReport",
          entity: "report",
          entityName: report.listingTitle,
          details: `Dismissed report on listing "${report.listingTitle}"`,
          performedBy: adminName,
        });
        return ok({ message: "Report dismissed" });
      }

      case "removeListing": {
        await Promise.all([
          Report.findByIdAndUpdate(reportId, { status: "reviewed" }),
          Listing.findByIdAndUpdate(report.listingId, {
            $set: {
              status: "rejected",
              rejectionReason: reason || "Removed due to reports",
            },
            $push: {
              statusHistory: {
                status: "rejected",
                changedBy: adminName,
                changedAt: new Date(),
                reason: reason || "Removed due to reports",
              },
            },
          }),
        ]);
        await ActivityLog.create({
          action: "removeListing",
          entity: "listing",
          entityName: report.listingTitle,
          details: `Removed listing "${report.listingTitle}" due to report. Reason: ${reason || report.reason}`,
          performedBy: adminName,
        });
        return ok({ message: "Listing removed" });
      }

      case "warnSeller": {
        await Report.findByIdAndUpdate(reportId, { status: "reviewed" });
        const listing = await Listing.findById(report.listingId).lean();
        const sellerId = (listing as any)?.seller?.id;
        if (sellerId) {
          await ActivityLog.create({
            action: "warnSeller",
            entity: "user",
            entityName: (listing as any).seller.name,
            details: `Warning issued for listing "${report.listingTitle}". Reason: ${reason || report.reason}`,
            performedBy: adminName,
          });
        }
        return ok({ message: "Seller warned" });
      }

      default:
        return fail(`Unknown action: ${action}`);
    }
  } catch (error) {
    return serverError(error, "POST /api/admin/listings/reported");
  }
}
