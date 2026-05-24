import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { Listing } from "@/models/Listing";
import { Conversation } from "@/models/Conversation";
import { Notification } from "@/models/Notification";
import { requireAuth } from "@/lib/api-middleware";
import { ok, fail, unauthorized, forbidden, notFound, rateLimited, serverError } from "@/lib/api-response";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { sanitizeLine, sanitizePhone } from "@/lib/sanitize";
import { isValidObjectId } from "@/lib/validate-id";
import { logger } from "@/lib/logger";
import { processImage } from "@/lib/image-processor";

const RL_USER_UPDATE = { id: "user-update", limit: 20, windowSeconds: 3600 };

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!isValidObjectId(params.id)) return fail("Invalid user ID");

    const session = await requireAuth();
    if (session instanceof Response) return session;

    // Non-admins can only fetch their own profile
    const isAdmin = (session.user as any).role === "admin";
    const isSelf = session.user.id === params.id;
    if (!isAdmin && !isSelf) {
      return forbidden();
    }

    await connectDB();

    const user = await User.findById(params.id).select("-password").lean();
    if (!user) {
      return notFound("User not found");
    }

    const u: any = user;
    return ok({
      id: u._id.toString(),
      name: u.name,
      email: u.email,
      phone: u.phone,
      avatar: u.avatar,
      role: u.role,
      language: u.language,
      isVerified: u.isVerified,
      isBlocked: u.isBlocked || false,
      createdAt: u.createdAt?.toISOString?.() || u.createdAt,
    });
  } catch (error: unknown) {
    return serverError(error, "GET /api/users/[id]");
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!isValidObjectId(params.id)) return fail("Invalid user ID");

    const session = await requireAuth();
    if (session instanceof Response) return session;

    // Users can only update themselves, admins can update anyone
    const isAdmin = (session.user as any).role === "admin";
    const isSelf = session.user.id === params.id;
    if (!isAdmin && !isSelf) {
      return forbidden();
    }

    const rl = rateLimit(RL_USER_UPDATE, session.user.id!);
    if (!rl.allowed) return rateLimited(rateLimitHeaders(rl));

    let body: any;
    try { body = await req.json(); } catch { return fail("Invalid request body"); }

    // Whitelist allowed fields — prevent mass assignment
    const allowed: Record<string, any> = {};
    const { name, phone, language, avatar } = body;
    if (name !== undefined) allowed.name = sanitizeLine(name);
    if (phone !== undefined) allowed.phone = sanitizePhone(phone);
    if (language !== undefined && ["en", "hi"].includes(language)) allowed.language = language;
    if (avatar !== undefined) {
      if (typeof avatar === "string" && avatar.length === 0) {
        allowed.avatar = ""; // allow clearing avatar
      } else if (typeof avatar === "string" && avatar.startsWith("data:image/") && avatar.length <= 10 * 1024 * 1024) {
        // Compress avatar to small thumbnail for efficient storage & JWT cookie
        try {
          allowed.avatar = await processImage(avatar, 200, 60);
        } catch (err: any) {
          console.error("[GharSetu] Avatar compression failed:", err.message);
          return fail("Failed to process avatar image");
        }
      } else if (typeof avatar === "string" && avatar.length > 10 * 1024 * 1024) {
        return fail("Avatar is too large. Maximum 10MB.");
      } else if (typeof avatar !== "string") {
        return fail("Invalid avatar format");
      } else {
        return fail("Avatar must be a valid image (data:image/... format)");
      }
    }

    // Admin-only fields
    if (isAdmin) {
      if (body.role !== undefined) {
        if (!["admin", "user"].includes(body.role)) return fail("Invalid role");
        allowed.role = body.role;
      }
      if (body.isVerified !== undefined) allowed.isVerified = Boolean(body.isVerified);
      if (body.isBlocked !== undefined) {
        // M2: Admin cannot block themselves
        if (params.id === session.user.id) return fail("Cannot modify your own account");
        allowed.isBlocked = Boolean(body.isBlocked);
        if (allowed.isBlocked) {
          allowed.blockedAt = new Date();
          allowed.blockedReason = body.blockedReason ? String(body.blockedReason).slice(0, 200) : "";
        } else {
          allowed.blockedAt = null;
          allowed.blockedReason = "";
        }
      }
    }

    await connectDB();

    const updated = await User.findByIdAndUpdate(
      params.id,
      { $set: allowed },
      { returnDocument: "after", runValidators: true }
    )
      .select("-password")
      .lean();

    if (!updated) {
      return notFound("User not found");
    }

    const u: any = updated;

    // C1: When blocking a user, deactivate all their active listings + notify
    if (allowed.isBlocked === true) {
      try {
        await Listing.updateMany(
          { "seller.id": params.id, status: "active" },
          {
            $set: { status: "rejected" },
            $push: {
              statusHistory: {
                status: "rejected",
                changedBy: (session.user as any).name || session.user.id,
                changedAt: new Date(),
                reason: "User account blocked by admin",
              },
            },
          }
        );
      } catch (err: any) {
        console.error("[GharSetu] Failed to deactivate blocked user listings:", err.message);
      }

      await Notification.create({
        userId: params.id,
        type: "system",
        message: "Your account has been suspended. Your listings have been deactivated. Contact support for more information.",
      });
    }

    // When unblocking, optionally reactivate listings
    if (allowed.isBlocked === false && body.reactivateListings) {
      const reactivateMode = body.reactivateListings; // "all" or array of listing IDs
      const filter: any = { "seller.id": params.id, status: "rejected" };
      if (Array.isArray(reactivateMode)) {
        // Partial reactivation — validate each ID before using in query
        const validIds = reactivateMode.filter((id: unknown) => typeof id === "string" && isValidObjectId(id));
        if (validIds.length === 0) {
          // Skip reactivation if no valid IDs
        } else {
          filter._id = { $in: validIds };
        }
      }
      // Only reactivate listings that were blocked by admin
      await Listing.updateMany(
        filter,
        {
          $set: { status: "active" },
          $push: {
            statusHistory: {
              status: "active",
              changedBy: (session.user as any).name || session.user.id,
              changedAt: new Date(),
              reason: "User account unblocked — listings reactivated",
            },
          },
        }
      ).exec();

      await Notification.create({
        userId: params.id,
        type: "system",
        message: "Your account has been reactivated. Your listings are now visible again.",
      });
    }

    // Sync denormalized seller data in listings and conversations (fire-and-forget, parallel)
    const syncOps: Promise<any>[] = [];
    const sellerUpdate: Record<string, any> = {};
    if (allowed.name !== undefined) sellerUpdate["seller.name"] = allowed.name;
    if (allowed.phone !== undefined) sellerUpdate["seller.phone"] = allowed.phone;
    if (allowed.avatar !== undefined) sellerUpdate["seller.avatar"] = allowed.avatar;
    if (allowed.isVerified !== undefined) sellerUpdate["seller.isVerified"] = allowed.isVerified;

    if (Object.keys(sellerUpdate).length > 0) {
      syncOps.push(Listing.updateMany({ "seller.id": params.id }, { $set: sellerUpdate }).exec());
    }
    if (allowed.name !== undefined) {
      syncOps.push(
        Conversation.updateMany(
          { participants: params.id },
          { $set: { [`participantNames.${params.id}`]: allowed.name } }
        ).exec()
      );
    }
    if (syncOps.length > 0) {
      Promise.all(syncOps).catch((err) => logger.error({ err, context: "user_sync" }, "Denorm sync failed"));
    }

    return ok({
      id: u._id.toString(),
      name: u.name,
      email: u.email,
      phone: u.phone,
      avatar: u.avatar,
      role: u.role,
      language: u.language,
      isVerified: u.isVerified,
      isBlocked: u.isBlocked || false,
      createdAt: u.createdAt?.toISOString?.() || u.createdAt,
    });
  } catch (error: unknown) {
    return serverError(error, "PUT /api/users/[id]");
  }
}
