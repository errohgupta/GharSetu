import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Listing } from "@/models/Listing";
import { Notification } from "@/models/Notification";
import { Message } from "@/models/Message";
import { auth } from "@/lib/auth";
import { sanitizeLine, sanitizeText, truncate } from "@/lib/sanitize";
import { validateListingTitle, validateListingDescription, validatePrice, validateImages, validateLocation } from "@/lib/validate";
import { Category } from "@/models/Category";
import { ActivityLog } from "@/models/ActivityLog";
import { User } from "@/models/User";
import { Conversation } from "@/models/Conversation";
import { ok, fail, unauthorized, forbidden, notFound, rateLimited, serverError } from "@/lib/api-response";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { isValidObjectId } from "@/lib/validate-id";
import { logger } from "@/lib/logger";

function serializeListing(l: any) {
  return {
    id: l._id.toString(),
    title: l.title,
    description: l.description,
    price: l.price,
    priceType: l.priceType,
    listingType: l.listingType || "sell",
    category: l.category,
    categorySlug: l.categorySlug,
    subcategory: l.subcategory,
    images: l.images || [],
    thumbnail: l.thumbnail || "",
    location: l.location,
    specs: l.specs instanceof Map ? Object.fromEntries(l.specs) : (l.specs || {}),
    seller: l.seller,
    contactPhone: l.contactPhone || "",
    contactName: l.contactName || "",
    useAccountPhone: l.useAccountPhone !== false,
    contactWhatsApp: l.contactWhatsApp || "",
    showPhoneOnListing: l.showPhoneOnListing !== false,
    status: l.status,
    isFeatured: l.isFeatured,
    featuredAt: l.featuredAt?.toISOString?.() || l.featuredAt || null,
    featuredBy: l.featuredBy || null,
    views: l.views,
    favorites: l.favorites,
    createdAt: l.createdAt?.toISOString?.() || l.createdAt,
    updatedAt: l.updatedAt?.toISOString?.() || l.updatedAt,
  };
}

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!isValidObjectId(params.id)) return fail("Invalid listing ID");

    await connectDB();

    // Increment views with basic IP dedup (fire-and-forget)
    const viewerIp = req.headers.get("x-real-ip")
      || req.headers.get("x-forwarded-for")?.split(",").pop()?.trim()
      || "unknown";
    const viewRl = rateLimit({ id: "view-count", limit: 1, windowSeconds: 86400 }, `${params.id}:${viewerIp}`);
    if (viewRl.allowed) {
      Listing.updateOne({ _id: params.id }, { $inc: { views: 1 } }).exec().catch((err) => logger.error({ err, listingId: params.id }, "View increment failed"));
    }

    const listing = await Listing.findById(params.id)
      .select("-statusHistory")
      .lean();
    if (!listing) return notFound("Listing not found");

    const session = await auth();

    // Only active listings are publicly visible; others require auth
    if ((listing as any).status !== "active") {
      const isOwner = session?.user?.id === (listing as any).seller?.id;
      const isAdmin = (session?.user as any)?.role === "admin";
      if (!isOwner && !isAdmin) return notFound("Listing not found");
    }

    // Strip seller phone for unauthenticated users; logged-in users see full number
    const serialized = serializeListing(listing);
    if (!session?.user) {
      serialized.seller = { ...serialized.seller, phone: "" };
    }

    const res = NextResponse.json({ success: true, data: serialized });
    // Response varies by auth (phone visible to logged-in users only) — always private
    res.headers.set("Cache-Control", "private, no-cache, no-store");
    return res;
  } catch (error) {
    return serverError(error, "GET /api/listings/[id]");
  }
}

const RL_UPDATE = { id: "listing-update", limit: 30, windowSeconds: 3600 };
const RL_DELETE = { id: "listing-delete", limit: 10, windowSeconds: 3600 };

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    if (!isValidObjectId(params.id)) return fail("Invalid listing ID");

    const rl = rateLimit(RL_UPDATE, session.user.id!);
    if (!rl.allowed) return rateLimited(rateLimitHeaders(rl));

    await connectDB();

    const listing = await Listing.findById(params.id);
    if (!listing) return notFound("Listing not found");

    const isOwner = listing.seller.id === session.user.id;
    const isAdmin = (session.user as any).role === "admin";
    if (!isOwner && !isAdmin) return forbidden();

    const body = await req.json().catch(() => null);
    if (!body) return fail("Invalid request body");

    // Build allowed update fields with validation
    const allowed: Record<string, any> = {};

    if (body.title !== undefined) {
      const t = sanitizeLine(String(body.title));
      const err = validateListingTitle(t);
      if (err) return fail(err);
      allowed.title = t;
    }
    if (body.description !== undefined) {
      const d = sanitizeText(String(body.description));
      const err = validateListingDescription(d);
      if (err) return fail(err);
      allowed.description = d;
    }
    if (body.price !== undefined) {
      const err = validatePrice(body.price);
      if (err) return fail(err);
      allowed.price = body.price;
    }
    if (body.priceType !== undefined) {
      if (["fixed", "negotiable", "monthly", "yearly"].includes(body.priceType)) {
        allowed.priceType = body.priceType;
      }
    }
    if (body.listingType !== undefined) {
      if (["sell", "rent", "hire", "free", "wanted"].includes(body.listingType)) {
        allowed.listingType = body.listingType;
      }
    }
    if (body.category !== undefined) allowed.category = sanitizeLine(String(body.category));
    if (body.categorySlug !== undefined) allowed.categorySlug = sanitizeLine(String(body.categorySlug)).toLowerCase();
    if (body.subcategory !== undefined) allowed.subcategory = sanitizeLine(String(body.subcategory));
    if (body.images !== undefined) {
      const err = validateImages(body.images);
      if (err) return fail(err);
      allowed.images = body.images;
    }
    if (body.location !== undefined) {
      const err = validateLocation(body.location);
      if (err) return fail(err);
      allowed.location = {
        city: sanitizeLine(String(body.location.city)),
        area: sanitizeLine(String(body.location.area)),
        pincode: String(body.location.pincode).trim(),
      };
    }
    if (body.specs !== undefined) {
      const cleanSpecs: Record<string, string> = {};
      if (typeof body.specs === "object" && body.specs !== null) {
        const entries = Object.entries(body.specs).slice(0, 20);
        for (const [k, v] of entries) {
          const key = sanitizeLine(String(k)).slice(0, 50);
          const val = sanitizeLine(String(v)).slice(0, 200);
          if (key && val) cleanSpecs[key] = val;
        }
      }
      allowed.specs = cleanSpecs;
    }

    // Contact info fields
    if (body.useAccountPhone !== undefined) {
      const isAcct = body.useAccountPhone !== false;
      allowed.useAccountPhone = isAcct;
      if (isAcct) {
        // Use the seller's account phone
        const sellerUser = await User.findById(session.user.id).select("phone").lean() as any;
        allowed.contactPhone = sellerUser?.phone || listing.seller.phone || "";
        allowed.contactName = "";
        allowed.contactWhatsApp = allowed.contactPhone;
      } else {
        const cp = (body.contactPhone || "").replace(/\D/g, "");
        if (cp.length !== 10) return fail("Valid 10-digit contact phone number is required");
        allowed.contactPhone = cp;
        allowed.contactName = sanitizeLine(String(body.contactName || "")).slice(0, 50);
        allowed.contactWhatsApp = body.whatsAppSameAsPhone !== false
          ? cp
          : ((body.contactWhatsApp || "").replace(/\D/g, "") || cp);
      }
    }
    if (body.showPhoneOnListing !== undefined) {
      allowed.showPhoneOnListing = body.showPhoneOnListing !== false;
    }

    // Owner can mark their own active listing as sold
    if (isOwner && body.status === "sold" && listing.status === "active") {
      allowed.status = "sold";
    }

    // Admin-only fields
    if (isAdmin) {
      if (body.status !== undefined && ["active", "pending", "rejected", "sold", "expired"].includes(body.status)) {
        allowed.status = body.status;
      }
      if (body.isFeatured !== undefined) {
        allowed.isFeatured = Boolean(body.isFeatured);
        if (allowed.isFeatured) {
          allowed.featuredAt = new Date();
          allowed.featuredBy = session.user.id;
        } else {
          allowed.featuredAt = null;
          allowed.featuredBy = null;
        }
      }
    }

    const previousStatus = listing.status;

    const updateOps: any = { $set: allowed };

    // Track status changes in history
    if (allowed.status && allowed.status !== previousStatus) {
      updateOps.$push = {
        statusHistory: {
          status: allowed.status,
          changedBy: (session.user as any).name || session.user.id,
          changedAt: new Date(),
          reason: allowed.status === "rejected" ? (body.rejectionReason || "") : undefined,
        },
      };
    }

    const updated = await Listing.findByIdAndUpdate(
      params.id,
      updateOps,
      { returnDocument: "after", runValidators: true }
    ).lean();

    if (!updated) return notFound("Listing not found");

    // Recalculate category count when owner marks as sold (blocking — critical)
    if (isOwner && allowed.status === "sold" && previousStatus === "active") {
      await Category.recalculateCount(listing.categorySlug);

      // Notify all interested users (those who have conversations about this listing)
      const conversations = await Conversation.find({ listingId: params.id }).select("participants").lean();
      const sellerId = listing.seller.id;
      const listingTitle = listing.title;
      const interestedUserIds = new Set<string>();
      for (const conv of conversations) {
        for (const pid of conv.participants) {
          if (pid !== sellerId) interestedUserIds.add(pid);
        }
      }
      // Create notifications for each interested user
      const notifications = Array.from(interestedUserIds).map((uid) => ({
        userId: uid,
        type: "system" as const,
        message: `"${listingTitle}" has been marked as sold by the seller.`,
      }));
      if (notifications.length > 0) {
        Notification.insertMany(notifications).catch((err) =>
          logger.error({ err, context: "sold_notification" }, "Sold notification failed")
        );
      }
      // Add system message to each conversation (bulk insert into Message collection)
      if (conversations.length > 0) {
        const now = new Date();
        const systemMessages = conversations.map((conv: any) => ({
          conversationId: conv._id,
          senderId: "system",
          senderName: "System",
          text: `This listing has been marked as sold by the seller.`,
          type: "system",
          status: "sent",
          deletedFor: [],
          createdAt: now,
        }));
        Message.insertMany(systemMessages).catch((err) =>
          logger.error({ err, context: "sold_system_message" }, "System message failed")
        );
      }
    }

    // Recalculate category count & notify when admin changes listing status
    if (isAdmin && allowed.status && allowed.status !== previousStatus) {
      // Recalculate count (blocking — critical for data consistency)
      await Category.recalculateCount(listing.categorySlug);

      const sellerId = listing.seller.id;
      const listingTitle = listing.title;
      if (allowed.status === "active") {
        await Notification.create({
          userId: sellerId,
          type: "listing_approved",
          message: `Your listing "${listingTitle}" has been approved and is now live!`,
        });
      } else if (allowed.status === "rejected") {
        await Notification.create({
          userId: sellerId,
          type: "listing_rejected",
          message: `Your listing "${listingTitle}" has been rejected. Please review our guidelines and try again.`,
        });
      }

      // Activity log (non-critical — fire-and-forget with logging)
      const adminName = (session.user as any).name || "Admin";
      ActivityLog.create({
        action: allowed.status === "active" ? "approve" : allowed.status === "rejected" ? "reject" : "update",
        entity: "listing",
        entityName: listingTitle,
        details: `Status changed: ${previousStatus} → ${allowed.status}`,
        performedBy: adminName,
      }).catch((err) => logger.error({ err, context: "listing_status_activity_log" }, "Activity log failed"));
    }

    // Activity log for feature/unfeature (non-critical — fire-and-forget)
    if (isAdmin && body.isFeatured !== undefined) {
      const adminName = (session.user as any).name || "Admin";
      const action = allowed.isFeatured ? "feature" : "unfeature";
      ActivityLog.create({
        action: "update",
        entity: "listing",
        entityName: listing.title,
        details: `Listing ${action}d by admin`,
        performedBy: adminName,
      }).catch((err) => logger.error({ err, context: "listing_feature_activity_log" }, "Activity log failed"));
    }

    return ok(serializeListing(updated));
  } catch (error) {
    return serverError(error, "PUT /api/listings/[id]");
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    if (!isValidObjectId(params.id)) return fail("Invalid listing ID");

    const rl = rateLimit(RL_DELETE, session.user.id!);
    if (!rl.allowed) return rateLimited(rateLimitHeaders(rl));

    await connectDB();

    const listing = await Listing.findById(params.id).lean() as any;
    if (!listing) return notFound("Listing not found");

    const isOwner = listing.seller.id === session.user.id;
    const isAdmin = (session.user as any).role === "admin";
    if (!isOwner && !isAdmin) return forbidden();

    // Delete listing + cascade cleanup in parallel
    await Promise.all([
      Listing.findByIdAndDelete(params.id),
      User.updateMany(
        { favorites: params.id },
        { $pull: { favorites: params.id } }
      ),
      Conversation.updateMany(
        { listingId: params.id },
        { $set: { listingDeleted: true } }
      ),
    ]);

    if (listing.categorySlug) {
      await Category.recalculateCount(listing.categorySlug);
    }

    // Activity log (non-critical)
    ActivityLog.create({
      action: "delete",
      entity: "listing",
      entityName: listing.title,
      details: isAdmin ? "Deleted by admin" : "Deleted by owner",
      performedBy: (session.user as any).name || "Unknown",
    }).catch((err) => logger.error({ err, context: "listing_delete_log" }, "Activity log failed"));

    return ok({ deleted: true });
  } catch (error) {
    return serverError(error, "DELETE /api/listings/[id]");
  }
}
