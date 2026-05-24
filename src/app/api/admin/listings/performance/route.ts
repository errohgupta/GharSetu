import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api-middleware";
import { connectDB } from "@/lib/db";
import { Listing } from "@/models/Listing";
import { AnalyticsEvent } from "@/models/AnalyticsEvent";
import { ok, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = Math.min(parseInt(searchParams.get("limit") || "30"), 100);
    const sortBy = searchParams.get("sort") || "views";
    const order = searchParams.get("order") === "asc" ? 1 : -1;
    const category = searchParams.get("category");

    const filter: Record<string, any> = { status: "active" };
    if (category) filter.categorySlug = category;

    // Determine sort field
    const sortField: Record<string, any> = {};
    if (sortBy === "views") sortField.views = order;
    else if (sortBy === "favorites") sortField.favorites = order;
    else if (sortBy === "price") sortField.price = order;
    else if (sortBy === "created") sortField.createdAt = order;
    else sortField.views = order;

    const [listings, total] = await Promise.all([
      Listing.find(filter)
        .select("title category categorySlug price views favorites seller location images isFeatured createdAt")
        .sort(sortField)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Listing.countDocuments(filter),
    ]);

    // Get engagement events for these listings
    const listingIds = listings.map((l: any) => l._id.toString());

    // Aggregate phone reveals, WhatsApp clicks, and contacts per listing
    const engagementAgg = await AnalyticsEvent.aggregate([
      {
        $match: {
          eventType: {
            $in: [
              "phone_reveal",
              "whatsapp_click",
              "listing_contact",
              "listing_save",
            ],
          },
          "properties.listingId": { $in: listingIds },
        },
      },
      {
        $group: {
          _id: {
            listingId: "$properties.listingId",
            eventType: "$eventType",
          },
          count: { $sum: 1 },
        },
      },
    ]);

    // Build engagement map
    const engagementMap: Record<
      string,
      { phoneReveals: number; whatsappClicks: number; contacts: number; saves: number }
    > = {};

    for (const item of engagementAgg) {
      const lid = item._id.listingId;
      if (!engagementMap[lid]) {
        engagementMap[lid] = {
          phoneReveals: 0,
          whatsappClicks: 0,
          contacts: 0,
          saves: 0,
        };
      }
      if (item._id.eventType === "phone_reveal")
        engagementMap[lid].phoneReveals = item.count;
      if (item._id.eventType === "whatsapp_click")
        engagementMap[lid].whatsappClicks = item.count;
      if (item._id.eventType === "listing_contact")
        engagementMap[lid].contacts = item.count;
      if (item._id.eventType === "listing_save")
        engagementMap[lid].saves = item.count;
    }

    const formatDoc = (doc: any) => {
      const id = doc._id.toString();
      const eng = engagementMap[id] || {
        phoneReveals: 0,
        whatsappClicks: 0,
        contacts: 0,
        saves: 0,
      };
      const totalInteractions =
        eng.phoneReveals + eng.whatsappClicks + eng.contacts;
      const conversionRate =
        doc.views > 0
          ? Math.round((totalInteractions / doc.views) * 10000) / 100
          : 0;

      return {
        ...doc,
        id,
        _id: undefined,
        engagement: eng,
        conversionRate,
      };
    };

    // Top and worst performing
    const allActive = await Listing.find({ status: "active" })
      .select("title views favorites price category")
      .sort({ views: -1 })
      .limit(10)
      .lean();

    const worstPerforming = await Listing.find({
      status: "active",
      createdAt: { $lt: new Date(Date.now() - 7 * 86400000) },
    })
      .select("title views favorites price category")
      .sort({ views: 1 })
      .limit(10)
      .lean();

    return ok({
      listings: listings.map(formatDoc),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      topPerforming: allActive.map((d: any) => ({
        ...d,
        id: d._id.toString(),
        _id: undefined,
      })),
      worstPerforming: worstPerforming.map((d: any) => ({
        ...d,
        id: d._id.toString(),
        _id: undefined,
      })),
    });
  } catch (error) {
    return serverError(error, "GET /api/admin/listings/performance");
  }
}
