import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { connectDB } from "@/lib/db";
import { UserVerification, User } from "@/models";

function getIP(req: NextRequest): string {
  return (
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() ||
    "unknown"
  );
}

export async function POST(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.sub) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    // H10: Body size limit (images included, allow 10MB)
    const contentLength = parseInt(req.headers.get("content-length") || "0");
    if (contentLength > 10 * 1024 * 1024) {
      return NextResponse.json({ success: false, error: "Request too large" }, { status: 413 });
    }

    const body = await req.json();
    const { idType, idFrontImage, idBackImage, idNumber, selfieImage, geoLocation } = body;

    if (!idType || !idFrontImage) {
      return NextResponse.json(
        { success: false, error: "ID type and front image are required" },
        { status: 400 }
      );
    }

    await connectDB();

    // Check for existing pending/approved verification
    const existing = await UserVerification.findOne({ userId: token.sub });
    if (existing) {
      if (existing.status === "approved") {
        return NextResponse.json(
          { success: false, error: "You are already verified" },
          { status: 400 }
        );
      }
      if (existing.status === "pending") {
        return NextResponse.json(
          { success: false, error: "You already have a pending verification" },
          { status: 400 }
        );
      }
      // If rejected/expired, allow re-submission — update existing
      existing.idType = idType;
      existing.idFrontImage = idFrontImage;
      existing.idBackImage = idBackImage || undefined;
      existing.idNumber = idNumber ? idNumber.slice(-4) : undefined;
      existing.selfieImage = selfieImage || undefined;
      existing.status = "pending";
      existing.submissionIP = getIP(req);
      existing.rejectionReason = undefined;
      existing.reviewedBy = undefined;
      existing.reviewedAt = undefined;
      if (geoLocation) {
        existing.submissionLocation = {
          latitude: geoLocation.latitude,
          longitude: geoLocation.longitude,
          city: geoLocation.city,
        };
      }
      await existing.save();

      // Update user verification status
      await User.findByIdAndUpdate(token.sub, {
        verificationStatus: "pending",
      });

      return NextResponse.json({
        success: true,
        data: {
          id: existing._id.toString(),
          userId: existing.userId,
          status: existing.status,
          createdAt: existing.createdAt,
          updatedAt: existing.updatedAt,
        },
      });
    }

    // Create new verification
    const verification = await UserVerification.create({
      userId: token.sub,
      idType,
      idFrontImage,
      idBackImage: idBackImage || undefined,
      idNumber: idNumber ? idNumber.slice(-4) : undefined,
      selfieImage: selfieImage || undefined,
      status: "pending",
      submissionIP: getIP(req),
      submissionLocation: geoLocation
        ? {
            latitude: geoLocation.latitude,
            longitude: geoLocation.longitude,
            city: geoLocation.city,
          }
        : undefined,
    });

    // Update user verification status
    await User.findByIdAndUpdate(token.sub, {
      verificationStatus: "pending",
    });

    return NextResponse.json({
      success: true,
      data: {
        id: verification._id.toString(),
        userId: verification.userId,
        status: verification.status,
        createdAt: verification.createdAt,
        updatedAt: verification.updatedAt,
      },
    });
  } catch (error: any) {
    console.error("Verification submit error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to submit verification" },
      { status: 500 }
    );
  }
}
