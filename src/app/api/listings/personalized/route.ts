import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Listing } from "@/models/Listing";
import { ok, fail, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const LIST_PROJECTION = {
  title: 1,
  price: 1,
  priceType: 1,
  listingType: 1,
  category: 1,
  categorySlug: 1,
  thumbnail: 1,
  location: 1,
  seller: 1,
  status: 1,
  isFeatured: 1,
  createdAt: 1,
};

function serializeListing(l: any) {
  return {
    id: l._id.toString(),
    title: l.title,
    price: l.price,
    priceType: l.priceType,
    listingType: l.listingType || "sell",
    category: l.category,
    categorySlug: l.categorySlug,
    images: [],
    thumbnail: l.thumbnail || "",
    location: l.location,
    seller: {
      id: l.seller?.id,
      name: l.seller?.name,
      avatar: l.seller?.avatar,
      isVerified: l.seller?.isVerified,
    },
    isFeatured: !!l.isFeatured,
    createdAt: l.createdAt,
  };
}

// GET /api/listings/personalized?terms=iPhone,2BHK,Honda
export async function GET(req: NextRequest) {
  try {
    const termsParam = req.nextUrl.searchParams.get("terms");
    if (!termsParam || !termsParam.trim()) {
      return fail("terms parameter is required");
    }

    const terms = termsParam
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 10);

    if (terms.length === 0) {
      return ok([]);
    }

    await connectDB();

    // Build OR query: match any term in title or description
    const orConditions = terms.map((term) => ({
      title: { $regex: escapeRegex(term), $options: "i" },
    }));

    const listings = await Listing.find({
      status: "active",
      $or: orConditions,
    })
      .select(LIST_PROJECTION)
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    return ok(listings.map(serializeListing));
  } catch (error) {
    return serverError(error, "GET /api/listings/personalized");
  }
}
