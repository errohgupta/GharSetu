import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api-middleware";
import { connectDB } from "@/lib/db";
import { Listing } from "@/models/Listing";
import { ActivityLog } from "@/models/ActivityLog";
import { ok, fail, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 50);

    const [listings, total] = await Promise.all([
      Listing.find({ status: "pending" })
        .sort({ createdAt: 1 }) // oldest first (FIFO queue)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Listing.countDocuments({ status: "pending" }),
    ]);

    const formatDoc = (doc: any) => ({
      ...doc,
      id: doc._id.toString(),
      _id: undefined,
    });

    return ok({
      listings: listings.map(formatDoc),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return serverError(error, "GET /api/admin/listings/pending");
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    const body = await req.json();
    const { action, listingIds, reason } = body;
    const adminName = (session.user as any).name || "Admin";

    if (!action || !listingIds?.length) {
      return fail("action and listingIds required");
    }

    await connectDB();

    const newStatus = action === "approve" ? "active" : "rejected";

    const result = await Listing.updateMany(
      { _id: { $in: listingIds }, status: "pending" },
      {
        $set: {
          status: newStatus,
          ...(action === "reject" ? { rejectionReason: reason || "Rejected by admin" } : {}),
        },
        $push: {
          statusHistory: {
            status: newStatus,
            changedBy: adminName,
            changedAt: new Date(),
            reason: action === "approve" ? "Approved by admin" : reason || "Rejected by admin",
          },
        },
      }
    );

    // Log each action
    for (const lid of listingIds) {
      await ActivityLog.create({
        action: action === "approve" ? "approve" : "reject",
        entity: "listing",
        entityName: lid,
        details: `${action === "approve" ? "Approved" : "Rejected"} listing. ${reason ? `Reason: ${reason}` : ""}`,
        performedBy: adminName,
      });
    }

    return ok({
      message: `${result.modifiedCount} listing(s) ${action === "approve" ? "approved" : "rejected"}`,
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    return serverError(error, "POST /api/admin/listings/pending");
  }
}
