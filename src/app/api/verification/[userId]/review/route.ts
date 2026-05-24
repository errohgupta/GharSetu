import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { connectDB } from "@/lib/db";
import { UserVerification, User, Notification, ActivityLog } from "@/models";
import { isValidObjectId } from "@/lib/validate-id";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token || token.role !== "admin") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 403 }
      );
    }

    const { userId } = await params;
    if (!isValidObjectId(userId)) {
      return NextResponse.json({ success: false, error: "Invalid user ID" }, { status: 400 });
    }
    const body = await req.json();
    const { status, rejectionReason, adminNotes } = body;

    if (!status || !["approved", "rejected"].includes(status)) {
      return NextResponse.json(
        { success: false, error: "Invalid status" },
        { status: 400 }
      );
    }

    await connectDB();

    const verification = await UserVerification.findOne({ userId });
    if (!verification) {
      return NextResponse.json(
        { success: false, error: "Verification not found" },
        { status: 404 }
      );
    }

    verification.status = status;
    verification.reviewedBy = token.sub;
    verification.reviewedAt = new Date();
    if (rejectionReason) verification.rejectionReason = rejectionReason;
    if (adminNotes) verification.adminNotes = adminNotes;

    if (status === "approved") {
      verification.trustScore = 80;
      // Update user as verified
      await User.findByIdAndUpdate(userId, {
        isVerified: true,
        verificationStatus: "approved",
        trustScore: 80,
      });
    } else {
      verification.trustScore = 0;
      await User.findByIdAndUpdate(userId, {
        verificationStatus: "rejected",
      });
    }

    await verification.save();

    // Send notification to user
    await Notification.create({
      userId,
      type: status === "approved" ? "system" : "system",
      message:
        status === "approved"
          ? "Your identity has been verified! You now have a verified badge."
          : `Your verification was rejected: ${rejectionReason || "Please re-submit with valid documents."}`,
    });

    // Auto-create activity log
    const user = await User.findById(userId).select("name").lean();
    await ActivityLog.create({
      action: status === "approved" ? "approve" : "reject",
      entity: "verification",
      entityName: (user as any)?.name || userId,
      details: status === "approved" ? "Identity verified" : `Rejected: ${rejectionReason || "N/A"}`,
      performedBy: (token as any).name || "Admin",
    });

    return NextResponse.json({
      success: true,
      data: {
        id: verification._id.toString(),
        userId: verification.userId,
        status: verification.status,
        reviewedAt: verification.reviewedAt,
      },
    });
  } catch (error: any) {
    console.error("Verification review error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to review verification" },
      { status: 500 }
    );
  }
}
