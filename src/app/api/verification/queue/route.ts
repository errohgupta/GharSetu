import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { connectDB } from "@/lib/db";
import { UserVerification, User } from "@/models";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token || token.role !== "admin") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 403 }
      );
    }

    await connectDB();

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "pending";

    const verifications = await UserVerification.find({
      status,
    })
      .sort({ createdAt: -1 })
      .lean();

    // Fetch user names for each verification
    const userIds = verifications.map((v) => v.userId);
    const users = await User.find({ _id: { $in: userIds } })
      .select("name email avatar phone")
      .lean();

    const userMap = new Map(
      users.map((u: any) => [u._id.toString(), u])
    );

    const data = verifications.map((v: any) => {
      const user = userMap.get(v.userId);
      return {
        id: v._id.toString(),
        userId: v.userId,
        userName: (user as any)?.name || "Unknown",
        userEmail: (user as any)?.email || "",
        userAvatar: (user as any)?.avatar,
        userPhone: (user as any)?.phone,
        idType: v.idType,
        idFrontImage: v.idFrontImage,
        idBackImage: v.idBackImage,
        selfieImage: v.selfieImage,
        status: v.status,
        trustScore: v.trustScore,
        submissionIP: v.submissionIP,
        submissionLocation: v.submissionLocation,
        rejectionReason: v.rejectionReason,
        adminNotes: v.adminNotes,
        reviewedBy: v.reviewedBy,
        reviewedAt: v.reviewedAt,
        createdAt: v.createdAt,
        updatedAt: v.updatedAt,
      };
    });

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error("Verification queue error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch verification queue" },
      { status: 500 }
    );
  }
}
