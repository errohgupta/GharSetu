import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { Listing } from "@/models/Listing";
import { requireAdmin } from "@/lib/api-middleware";
import { ok, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "50", 10) || 50));
    const skip = (page - 1) * limit;

    await connectDB();

    const [users, total] = await Promise.all([
      User.find({}).select("-password").sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments({}),
    ]);

    // Get listing counts per user in one aggregation
    const userIds = (users as any[]).map((u: any) => u._id.toString());
    const listingCounts = await Listing.aggregate([
      { $match: { "seller.id": { $in: userIds } } },
      { $group: { _id: "$seller.id", total: { $sum: 1 }, active: { $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] } } } },
    ]);
    const countMap = new Map(listingCounts.map((c: any) => [c._id, { total: c.total, active: c.active }]));

    const serialized = (users as any[]).map((u: any) => {
      const counts = countMap.get(u._id.toString()) || { total: 0, active: 0 };
      return {
        id: u._id.toString(),
        name: u.name,
        email: u.email,
        phone: u.phone,
        avatar: u.avatar,
        role: u.role,
        language: u.language,
        isVerified: u.isVerified,
        isBlocked: u.isBlocked || false,
        blockedReason: u.blockedReason || "",
        lastLoginAt: u.lastLoginAt?.toISOString?.() || u.lastLoginAt || null,
        loginCount: u.loginCount || 0,
        listingCount: counts.total,
        activeListingCount: counts.active,
        createdAt: u.createdAt?.toISOString?.() || u.createdAt,
      };
    });

    return ok({
      users: serialized,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: unknown) {
    return serverError(error, "GET /api/users");
  }
}
