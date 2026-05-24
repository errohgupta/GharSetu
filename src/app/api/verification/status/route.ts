import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { connectDB } from "@/lib/db";
import { UserVerification } from "@/models";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.sub) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    await connectDB();

    const verification = await UserVerification.findOne({
      userId: token.sub,
    })
      .select("-idFrontImage -idBackImage -selfieImage -addressProofImage")
      .lean();

    if (!verification) {
      return NextResponse.json({
        success: true,
        data: null,
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        id: (verification as any)._id.toString(),
        userId: verification.userId,
        idType: verification.idType,
        status: verification.status,
        trustScore: verification.trustScore,
        rejectionReason: verification.rejectionReason,
        reviewedAt: verification.reviewedAt,
        createdAt: verification.createdAt,
        updatedAt: verification.updatedAt,
      },
    });
  } catch (error: any) {
    console.error("Verification status error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch verification status" },
      { status: 500 }
    );
  }
}
