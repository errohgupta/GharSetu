import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Listing } from "@/models/Listing";
import { auth } from "@/lib/auth";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { sanitizeLine, sanitizeText, truncate } from "@/lib/sanitize";
import {
  validateListingTitle,
  validateListingDescription,
  validatePrice,
  validateImages,
  validateLocation,
  parsePage,
  parseLimit,
} from "@/lib/validate";
import { ok, fail, created, unauthorized, tooLarge, rateLimited, serverError } from "@/lib/api-response";
import { User } from "@/models/User";
import { Notification } from "@/models/Notification";
import { SiteSettings } from "@/models/SiteSettings";
import { processImage, generateThumbnail } from "@/lib/image-processor";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Projection for list views — NO full images, use thumbnail instead
const LIST_PROJECTION = {
  title: 1,
  price: 1,
  priceType: 1,
  listingType: 1,
  category: 1,
  categorySlug: 1,
  thumbnail: 1,
  location: 1,
  specs: 1,
  seller: 1,
  status: 1,
  isFeatured: 1,
  views: 1,
  favorites: 1,
  createdAt: 1,
  updatedAt: 1,
};

function serializeListing(l: any, full = false) {
  return {
    id: l._id.toString(),
    title: l.title,
    ...(full && { description: l.description }),
    price: l.price,
    priceType: l.priceType,
    listingType: l.listingType || "sell",
    category: l.category,
    categorySlug: l.categorySlug,
    subcategory: l.subcategory,
    // List view: return thumbnail only. Detail view: return full images.
    images: full ? (l.images || []) : [],
    thumbnail: l.thumbnail || (l.images?.[0] || ""),
    location: l.location,
    specs: l.specs instanceof Map ? Object.fromEntries(l.specs) : (l.specs || {}),
    seller: {
      id: l.seller?.id,
      name: l.seller?.name,
      avatar: l.seller?.avatar,
      isVerified: l.seller?.isVerified,
    },
    status: l.status,
    isFeatured: l.isFeatured,
    views: l.views,
    favorites: l.favorites,
    createdAt: l.createdAt?.toISOString?.() || l.createdAt,
    updatedAt: l.updatedAt?.toISOString?.() || l.updatedAt,
  };
}

const RL_SEARCH = { id: "listing-search", limit: 100, windowSeconds: 60 }; // 100/min per IP

export async function GET(req: NextRequest) {
  try {
    // Rate limit public search by IP to prevent scraping and DoS
    const searchIp = req.headers.get("x-real-ip")
      || req.headers.get("x-forwarded-for")?.split(",").pop()?.trim()
      || "unknown";
    const searchRl = rateLimit(RL_SEARCH, searchIp);
    if (!searchRl.allowed) return rateLimited(rateLimitHeaders(searchRl));

    await connectDB();

    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const search = searchParams.get("search");
    const city = searchParams.get("city");
    const status = searchParams.get("status") || "active";
    const sellerId = searchParams.get("sellerId");
    const featured = searchParams.get("featured");
    const page = parsePage(searchParams.get("page"));
    const limit = parseLimit(searchParams.get("limit"), 20, 100);
    const sort = searchParams.get("sort") || "latest";
    const all = searchParams.get("all");

    // Support fetching by list of IDs (for favorites page)
    const idsParam = searchParams.get("ids");

    const filter: any = {};

    if (idsParam) {
      const ids = idsParam.split(",").slice(0, 100).filter(Boolean);
      if (ids.length === 0) {
        return ok({ listings: [], total: 0, page: 1, limit, totalPages: 0 });
      }
      filter._id = { $in: ids };
      filter.status = "active";
    } else if (all === "true") {
      const session = await auth();
      if (!session?.user || (session.user as any).role !== "admin") {
        return unauthorized();
      }
    } else if (sellerId) {
      if (status !== "active" || searchParams.has("status")) {
        filter.status = status;
      }
    } else {
      filter.status = status;
    }

    const listingType = searchParams.get("listingType");
    if (listingType && ["sell", "rent", "hire", "free", "wanted"].includes(listingType)) {
      filter.listingType = listingType;
    }
    if (category) filter.categorySlug = category;
    if (city) filter["location.city"] = { $regex: escapeRegex(truncate(city, 100)), $options: "i" };
    if (sellerId) filter["seller.id"] = sellerId;
    if (featured === "true") filter.isFeatured = true;

    const minPrice = searchParams.get("minPrice");
    const maxPrice = searchParams.get("maxPrice");
    if (minPrice || maxPrice) {
      filter.price = {};
      const min = Number(minPrice);
      const max = Number(maxPrice);
      if (minPrice && Number.isFinite(min) && min >= 0) filter.price.$gte = min;
      if (maxPrice && Number.isFinite(max) && max >= 0) filter.price.$lte = max;
    }
    // Category-specific spec filters — keys match category-specs.ts
    const ALLOWED_SPEC_KEYS = [
      "propertyType", "bhk", "bathrooms", "furnishing", "area_sqft", "floor", "facing", "parking",
      "vehicleType", "brand", "model", "year", "fuel", "km_driven", "transmission", "owners",
      "productType", "condition", "warranty",
      "furnitureType", "material",
      "clothingType", "size",
      "serviceType", "availability", "experience_years",
      "itemType", "author_brand",
      "role", "company", "experience", "salary", "jobType", "workMode",
    ];
    for (const key of ALLOWED_SPEC_KEYS) {
      const val = searchParams.get(`specs.${key}`);
      if (val) {
        filter[`specs.${key}`] = sanitizeLine(val);
      }
    }

    let useTextScore = false;
    if (search) {
      const searchStr = truncate(search, 200).trim();
      // Use MongoDB $text search for relevance-ranked results
      filter.$text = { $search: searchStr };
      useTextScore = true;
    }

    let sortObj: any = { isFeatured: -1, createdAt: -1 };
    const projection = useTextScore
      ? { ...LIST_PROJECTION, score: { $meta: "textScore" } }
      : LIST_PROJECTION;

    if (useTextScore && sort === "latest") {
      // When searching, sort by text relevance first, then by date
      sortObj = { score: { $meta: "textScore" }, isFeatured: -1, createdAt: -1 };
    } else if (sort === "price-low") sortObj = { isFeatured: -1, price: 1 };
    else if (sort === "price-high") sortObj = { isFeatured: -1, price: -1 };

    const skip = (page - 1) * limit;

    let [listings, total] = await Promise.all([
      Listing.find(filter, projection).sort(sortObj).skip(skip).limit(limit).lean(),
      Listing.countDocuments(filter),
    ]);

    // For short queries (<=3 chars), filter out low-relevance matches
    // that only matched in description but not in title/category
    if (useTextScore && search && search.trim().length <= 3) {
      const before = listings.length;
      listings = listings.filter((l: any) => l.score >= 2);
      total = Math.max(0, total - (before - listings.length));
    }

    return ok(
      {
        listings: listings.map((l: any) => serializeListing(l)),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      200,
      { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" }
    );
  } catch (error) {
    return serverError(error, "GET /api/listings");
  }
}

const RL_CREATE = { id: "listing-create", limit: 10, windowSeconds: 3600 }; // 10/hr

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    // Rate limit by user
    const rl = rateLimit(RL_CREATE, session.user.id!);
    if (!rl.allowed) return rateLimited(rateLimitHeaders(rl));

    // Payload size guard
    const contentLength = parseInt(req.headers.get("content-length") || "0", 10);
    if (contentLength > 55 * 1024 * 1024) return tooLarge("Payload too large. Maximum 55 MB.");

    const rawText = await req.text();
    if (rawText.length > 55 * 1024 * 1024) return tooLarge("Payload too large. Maximum 55 MB.");

    let body: any;
    try {
      body = JSON.parse(rawText);
    } catch {
      return fail("Invalid JSON body");
    }

    // Sanitize text fields
    const title = sanitizeLine(String(body.title || ""));
    const description = sanitizeText(String(body.description || ""));
    const category = sanitizeLine(String(body.category || ""));
    const categorySlug = sanitizeLine(String(body.categorySlug || "")).toLowerCase();
    const subcategory = body.subcategory ? sanitizeLine(String(body.subcategory)) : undefined;
    const price = Number(body.price);
    const priceType = (["fixed", "negotiable", "monthly", "yearly"] as const).includes(body.priceType) ? body.priceType : "fixed";
    const listingType = (["sell", "rent", "hire", "free", "wanted"] as const).includes(body.listingType) ? body.listingType : "sell";
    let images = Array.isArray(body.images) ? body.images : [];
    const location = body.location || {};
    const specs = body.specs || {};
    const isFeatured = body.isFeatured;

    // Validate
    const titleErr = validateListingTitle(title);
    if (titleErr) return fail(titleErr);
    const descErr = validateListingDescription(description);
    if (descErr) return fail(descErr);
    const priceErr = validatePrice(price);
    if (priceErr) return fail(priceErr);
    if (!category || !categorySlug) return fail("Category is required");
    // Read admin-configured max images from SiteSettings
    const siteSettings = await SiteSettings.findOne({ key: "global" }).select("maxImagesPerListing").lean() as any;
    const maxImages = siteSettings?.maxImagesPerListing || 10;
    const imgErr = validateImages(images, maxImages);
    if (imgErr) return fail(imgErr);
    const locErr = validateLocation(location);
    if (locErr) return fail(locErr);

    // Sanitize location
    location.city = sanitizeLine(String(location.city));
    location.area = sanitizeLine(String(location.area));
    location.pincode = String(location.pincode).trim();

    // Limit specs to 20 entries
    const cleanSpecs: Record<string, string> = {};
    if (typeof specs === "object" && specs !== null) {
      const entries = Object.entries(specs).slice(0, 20);
      for (const [k, v] of entries) {
        const key = sanitizeLine(String(k)).slice(0, 50);
        const val = sanitizeLine(String(v)).slice(0, 200);
        if (key && val) cleanSpecs[key] = val;
      }
    }

    // Compress base64 images with Sharp before storing + generate thumbnail
    let thumbnail = "";
    if (images.length > 0) {
      const compressed = await Promise.all(
        images.map(async (img: string) => {
          if (typeof img === "string" && img.startsWith("data:image/")) {
            try {
              return await processImage(img, 1200, 80);
            } catch (err) {
              logger.warn({ err }, "Image compression failed, storing original");
              return img;
            }
          }
          return img;
        })
      );
      images = compressed;
      // Generate thumbnail from first image
      try {
        thumbnail = await generateThumbnail(images[0]);
      } catch (err) {
        logger.warn({ err }, "Thumbnail generation failed");
      }
    }

    await connectDB();

    // H9: Check site settings for auto-approve behavior + blocked words check
    let initialStatus = "pending";
    let flagReason = "";
    try {
      const settings = await SiteSettings.findOne({ key: "global" }).lean() as any;
      if (settings?.autoApproveVerifiedUsers && (session.user as any).isVerified) {
        initialStatus = "active";
      }
      // Check blocked words
      const blockedWords: string[] = settings?.blockedWords || [];
      if (blockedWords.length > 0) {
        const textToCheck = `${title} ${description}`.toLowerCase();
        const matched = blockedWords.filter((w: string) => textToCheck.includes(w.toLowerCase()));
        if (matched.length > 0) {
          flagReason = `Contains blocked words: ${matched.join(", ")}`;
          initialStatus = "pending"; // Force pending if flagged
        }
      }
    } catch {
      // If settings fetch fails, default to pending
    }

    // Contact info
    const userPhone = (session.user as any).phone || "";
    const isAccountPhone = body.useAccountPhone !== false;
    let contactPhoneClean = isAccountPhone ? userPhone : (body.contactPhone || "").replace(/\D/g, "");
    if (!isAccountPhone && contactPhoneClean.length !== 10) {
      return fail("Valid 10-digit contact phone number is required");
    }
    const contactWA = isAccountPhone || body.whatsAppSameAsPhone !== false
      ? contactPhoneClean
      : ((body.contactWhatsApp || "").replace(/\D/g, "") || contactPhoneClean);

    const listing = await Listing.create({
      title,
      description,
      price,
      priceType,
      listingType,
      category,
      categorySlug,
      subcategory,
      images,
      thumbnail,
      location,
      specs: cleanSpecs,
      seller: {
        id: session.user.id,
        name: session.user.name || "",
        avatar: (session.user as any).avatar || "",
        isVerified: (session.user as any).isVerified ?? false,
        phone: userPhone,
      },
      contactPhone: contactPhoneClean,
      contactName: isAccountPhone ? "" : sanitizeLine(String(body.contactName || "")).slice(0, 50),
      useAccountPhone: isAccountPhone,
      contactWhatsApp: contactWA,
      showPhoneOnListing: body.showPhoneOnListing !== false,
      status: initialStatus,
      ...(flagReason ? { flagReason } : {}),
      isFeatured: (session.user as any).role === "admin" ? Boolean(isFeatured) : false,
      statusHistory: [{ status: initialStatus, changedBy: session.user.name || "", changedAt: new Date(), ...(flagReason ? { reason: flagReason } : {}) }],
    });

    // Don't increment count here — listing is "pending", not "active".
    // Count is recalculated when admin approves (status → "active").

    // Notify all admins about the new pending listing (fire-and-forget)
    if (initialStatus === "pending") {
      User.find({ role: "admin" }).select("_id").lean()
        .then((admins) => {
          if (admins.length > 0) {
            const notifications = admins.map((admin: any) => ({
              userId: admin._id.toString(),
              type: "system" as const,
              message: `New listing "${title}" is pending review.`,
            }));
            return Notification.insertMany(notifications);
          }
        })
        .catch((err) => logger.error({ err, context: "admin_pending_notification" }, "Admin notification failed"));
    }

    return created(
      {
        id: listing._id.toString(),
        title: listing.title,
        status: listing.status,
        createdAt: listing.createdAt.toISOString(),
      },
      rateLimitHeaders(rl)
    );
  } catch (error) {
    return serverError(error, "POST /api/listings");
  }
}
