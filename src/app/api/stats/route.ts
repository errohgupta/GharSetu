import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Listing } from "@/models/Listing";
import { User } from "@/models/User";
import { Category } from "@/models/Category";
import { SupportTicket } from "@/models/SupportTicket";
import { Conversation } from "@/models/Conversation";
import { auth } from "@/lib/auth";
import { ok, unauthorized, serverError } from "@/lib/api-response";
import { getCached, setCache } from "@/lib/cache";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).role !== "admin") {
      return unauthorized();
    }

    // Cache stats for 30 seconds to reduce DB load on admin dashboard
    const cached = getCached<any>("admin:stats");
    if (cached) return ok(cached);

    await connectDB();

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [
      totalListings,
      activeListings,
      pendingListings,
      rejectedListings,
      soldListings,
      totalUsers,
      verifiedUsers,
      totalCategories,
      totalViewsResult,
      todayListings,
      todayUsers,
      openTickets,
      todayMessages,
    ] = await Promise.all([
      Listing.countDocuments({}),
      Listing.countDocuments({ status: "active" }),
      Listing.countDocuments({ status: "pending" }),
      Listing.countDocuments({ status: "rejected" }),
      Listing.countDocuments({ status: "sold" }),
      User.countDocuments({}),
      User.countDocuments({ isVerified: true }),
      Category.countDocuments({ isActive: true }),
      Listing.aggregate([{ $group: { _id: null, total: { $sum: "$views" } } }]),
      Listing.countDocuments({ createdAt: { $gte: todayStart } }),
      User.countDocuments({ createdAt: { $gte: todayStart } }),
      SupportTicket.countDocuments({ status: "open" }),
      Conversation.countDocuments({ lastMessageAt: { $gte: todayStart } }),
    ]);

    const stats = {
      totalListings,
      activeListings,
      pendingListings,
      rejectedListings,
      soldListings,
      totalUsers,
      verifiedUsers,
      unverifiedUsers: totalUsers - verifiedUsers,
      totalCategories,
      totalViews: totalViewsResult[0]?.total || 0,
      todayListings,
      todayUsers,
      openTickets,
      todayMessages,
    };

    setCache("admin:stats", stats, 30);
    return ok(stats);
  } catch (error: unknown) {
    return serverError(error, "GET /api/stats");
  }
}
