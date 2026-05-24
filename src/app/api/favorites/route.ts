import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { Listing } from "@/models/Listing";
import { auth } from "@/lib/auth";
import { ok, fail, unauthorized, rateLimited, serverError } from "@/lib/api-response";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { logger } from "@/lib/logger";

const RL_FAVORITE = { id: "favorite-toggle", limit: 60, windowSeconds: 60 };

// GET /api/favorites — get user's favorited listing IDs
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    await connectDB();

    const user = await User.findById(session.user.id).select("favorites").lean();
    const favoriteIds: string[] = (user as any)?.favorites || [];

    return ok({ favoriteIds });
  } catch (error) {
    return serverError(error, "GET /api/favorites");
  }
}

// POST /api/favorites — toggle a listing favorite
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    const rl = rateLimit(RL_FAVORITE, session.user.id!);
    if (!rl.allowed) return rateLimited(rateLimitHeaders(rl));

    const body = await req.json().catch(() => null);
    if (!body?.listingId) return fail("listingId is required");

    const listingId = String(body.listingId);
    if (!mongoose.isValidObjectId(listingId)) return fail("Invalid listingId");

    await connectDB();

    const user = await User.findById(session.user.id).select("favorites");
    if (!user) return unauthorized();

    const favorites: string[] = user.favorites || [];
    const isFavorited = favorites.includes(listingId);

    if (isFavorited) {
      // Remove from favorites
      await User.updateOne(
        { _id: session.user.id },
        { $pull: { favorites: listingId } }
      );
      // Decrement listing favorites count (blocking — critical for data consistency)
      await Listing.updateOne({ _id: listingId }, { $inc: { favorites: -1 } }).exec();
      return ok({ favorited: false, listingId });
    } else {
      // Add to favorites atomically with cap check
      const result = await User.findOneAndUpdate(
        {
          _id: session.user.id,
          favorites: { $ne: listingId },
          $expr: { $lt: [{ $size: "$favorites" }, 200] },
        },
        { $addToSet: { favorites: listingId } },
        { new: true }
      );
      if (!result) return fail("Favorites limit reached (200) or already favorited", 400);
      // Increment listing favorites count (blocking)
      await Listing.updateOne({ _id: listingId }, { $inc: { favorites: 1 } }).exec();
      return ok({ favorited: true, listingId });
    }
  } catch (error) {
    return serverError(error, "POST /api/favorites");
  }
}
