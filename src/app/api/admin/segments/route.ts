import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api-middleware";
import { connectDB } from "@/lib/db";
import { UserSegment } from "@/models/UserSegment";
import { User } from "@/models/User";
import { ok, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const { searchParams } = new URL(req.url);
    const segment = searchParams.get("segment");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 100);

    // If specific segment requested, return users in that segment
    if (segment) {
      const [segmentDocs, total] = await Promise.all([
        UserSegment.find({ segments: segment })
          .sort({ engagementScore: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        UserSegment.countDocuments({ segments: segment }),
      ]);

      // Fetch user details for each
      const userIds = segmentDocs.map((s: any) => s.userId);
      const users = await User.find({ _id: { $in: userIds } })
        .select("name email phone avatar isVerified isBlocked role loginCount createdAt lastLoginAt")
        .lean();

      const userMap = new Map(
        users.map((u: any) => [u._id.toString(), u])
      );

      const results = segmentDocs.map((s: any) => {
        const u = userMap.get(s.userId) as any;
        return {
          segmentData: {
            ...s,
            id: s._id?.toString(),
            _id: undefined,
          },
          user: u
            ? {
                ...u,
                id: u._id.toString(),
                _id: undefined,
              }
            : null,
        };
      });

      return ok({
        segment,
        users: results,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      });
    }

    // Overview: aggregate segment counts
    const allSegments = await UserSegment.find().lean();

    const segmentCounts: Record<string, number> = {};
    const segmentEngagement: Record<string, number[]> = {};

    for (const doc of allSegments as any[]) {
      for (const seg of doc.segments) {
        segmentCounts[seg] = (segmentCounts[seg] || 0) + 1;
        if (!segmentEngagement[seg]) segmentEngagement[seg] = [];
        segmentEngagement[seg].push(doc.engagementScore || 0);
      }
    }

    // Build segment summaries
    const SEGMENT_RULES: Record<string, string> = {
      power_user: "10+ sessions in 30 days, engagement score > 70",
      casual: "3-9 sessions in 30 days",
      one_time: "Only 1 session ever",
      dormant: "No activity in 30+ days",
      property_buyer: "Primary category is property, mostly views listings",
      vehicle_buyer: "Primary category is vehicles, mostly views listings",
      seller: "Created 3+ listings",
      new_user: "Signed up within last 7 days",
      high_value: "Listings totaling > 10 Lakh",
      at_risk: "Churn risk is high",
    };

    const segments = Object.entries(segmentCounts)
      .map(([name, count]) => {
        const scores = segmentEngagement[name] || [];
        const avgEngagement =
          scores.length > 0
            ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
            : 0;
        return {
          name,
          userCount: count,
          avgEngagement,
          rules: SEGMENT_RULES[name] || "Auto-computed segment",
        };
      })
      .sort((a, b) => b.userCount - a.userCount);

    // Churn risk distribution
    const churnDistribution = {
      low: allSegments.filter((s: any) => s.churnRisk === "low").length,
      medium: allSegments.filter((s: any) => s.churnRisk === "medium").length,
      high: allSegments.filter((s: any) => s.churnRisk === "high").length,
    };

    return ok({
      segments,
      totalUsers: allSegments.length,
      churnDistribution,
    });
  } catch (error) {
    return serverError(error, "GET /api/admin/segments");
  }
}
