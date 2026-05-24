import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Visitor } from "@/models/Visitor";
import { Session } from "@/models/Session";
import { AnalyticsEvent } from "@/models/AnalyticsEvent";
import { Listing } from "@/models/Listing";
import { requireAdmin } from "@/lib/api-middleware";
import { ok, fail, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();
    const url = req.nextUrl.searchParams;
    const type = url.get("type") || "heatmap";
    const days = parseInt(url.get("days") || "30", 10);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const search = url.get("search") || "";

    if (type === "heatmap") {
      // Aggregate visitors by city
      const cityAgg = await Visitor.aggregate([
        { $match: { city: { $exists: true, $ne: "" }, lastSeenAt: { $gte: since } } },
        {
          $group: {
            _id: "$city",
            totalVisitors: { $sum: 1 },
            activeVisitors: {
              $sum: { $cond: [{ $gte: ["$lastSeenAt", new Date(Date.now() - 24 * 60 * 60 * 1000)] }, 1, 0] },
            },
            registeredUsers: {
              $sum: { $cond: [{ $ifNull: ["$userId", false] }, 1, 0] },
            },
          },
        },
        { $sort: { totalVisitors: -1 } },
        { $limit: 20 },
      ]);

      return ok({
        cities: cityAgg.map((c: any) => ({
          city: c._id,
          totalVisitors: c.totalVisitors,
          activeVisitors: c.activeVisitors,
          registeredUsers: c.registeredUsers,
        })),
      });
    }

    if (type === "cities") {
      const page = parseInt(url.get("page") || "1", 10);
      const limit = parseInt(url.get("limit") || "50", 10);
      const skip = (page - 1) * limit;
      const sortBy = url.get("sortBy") || "totalVisitors";
      const sortDir = url.get("sortDir") === "asc" ? 1 : -1;

      const matchStage: any = { city: { $exists: true, $ne: "" } };
      if (search) {
        matchStage.city = { $regex: search, $options: "i" };
      }

      const cityAgg = await Visitor.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: "$city",
            totalVisitors: { $sum: 1 },
            registeredUsers: {
              $sum: { $cond: [{ $ifNull: ["$userId", false] }, 1, 0] },
            },
            activeVisitors: {
              $sum: { $cond: [{ $gte: ["$lastSeenAt", since] }, 1, 0] },
            },
          },
        },
        { $sort: { [sortBy === "city" ? "_id" : sortBy]: sortDir } },
        {
          $facet: {
            data: [{ $skip: skip }, { $limit: limit }],
            count: [{ $count: "total" }],
          },
        },
      ]);

      const data = cityAgg[0]?.data || [];
      const total = cityAgg[0]?.count?.[0]?.total || 0;

      // Get listing counts per city
      const listingCounts = await Listing.aggregate([
        { $match: { "location.city": { $exists: true } } },
        { $group: { _id: "$location.city", count: { $sum: 1 } } },
      ]);
      const listingMap: Record<string, number> = {};
      for (const lc of listingCounts) {
        listingMap[lc._id] = lc.count;
      }

      // Get avg session duration per city
      const sessionAgg = await Session.aggregate([
        { $match: { city: { $exists: true, $ne: "" }, startedAt: { $gte: since } } },
        {
          $group: {
            _id: "$city",
            avgDuration: { $avg: "$durationSeconds" },
          },
        },
      ]);
      const durationMap: Record<string, number> = {};
      for (const s of sessionAgg) {
        durationMap[s._id] = Math.round(s.avgDuration || 0);
      }

      const cities = data.map((c: any) => ({
        city: c._id,
        totalVisitors: c.totalVisitors,
        registeredUsers: c.registeredUsers,
        activeVisitors: c.activeVisitors,
        listings: listingMap[c._id] || 0,
        avgSessionDuration: durationMap[c._id] || 0,
      }));

      return ok({ cities, total, page, totalPages: Math.ceil(total / limit) });
    }

    if (type === "areas") {
      const page = parseInt(url.get("page") || "1", 10);
      const limit = parseInt(url.get("limit") || "50", 10);
      const skip = (page - 1) * limit;

      const matchStage: any = {};
      if (search) {
        matchStage.$or = [
          { "location.pincode": { $regex: search, $options: "i" } },
          { "location.area": { $regex: search, $options: "i" } },
        ];
      }

      // Area breakdown from listings
      const areaAgg = await Listing.aggregate([
        { $match: { "location.area": { $exists: true, $ne: "" }, ...matchStage } },
        {
          $group: {
            _id: { area: "$location.area", pincode: "$location.pincode", city: "$location.city" },
            listingCount: { $sum: 1 },
            avgPrice: { $avg: "$price" },
            categories: { $addToSet: "$category" },
          },
        },
        { $sort: { listingCount: -1 } },
        {
          $facet: {
            data: [{ $skip: skip }, { $limit: limit }],
            count: [{ $count: "total" }],
          },
        },
      ]);

      const data = areaAgg[0]?.data || [];
      const total = areaAgg[0]?.count?.[0]?.total || 0;

      // Get visitor counts per city for approximate area mapping
      const visitorCounts = await Visitor.aggregate([
        { $match: { city: { $exists: true, $ne: "" } } },
        { $group: { _id: "$city", userCount: { $sum: 1 } } },
      ]);
      const visitorMap: Record<string, number> = {};
      for (const v of visitorCounts) {
        visitorMap[v._id] = v.userCount;
      }

      // Get search demand by area (events with search_performed and location)
      const searchDemand = await AnalyticsEvent.aggregate([
        {
          $match: {
            eventType: "search_performed",
            timestamp: { $gte: since },
            city: { $exists: true, $ne: "" },
          },
        },
        { $group: { _id: "$city", searchCount: { $sum: 1 } } },
      ]);
      const searchMap: Record<string, number> = {};
      for (const s of searchDemand) {
        searchMap[s._id] = s.searchCount;
      }

      const areas = data.map((a: any) => {
        const city = a._id.city || "";
        const searchCount = searchMap[city] || 0;
        const isCoverageGap = searchCount > a.listingCount * 3 && a.listingCount < 5;
        return {
          area: a._id.area,
          pincode: a._id.pincode,
          city,
          listingCount: a.listingCount,
          userCount: visitorMap[city] || 0,
          avgPrice: Math.round(a.avgPrice || 0),
          categories: a.categories || [],
          searchDemand: searchCount,
          isCoverageGap,
        };
      });

      return ok({ areas, total, page, totalPages: Math.ceil(total / limit) });
    }

    return fail("Invalid type parameter. Use: heatmap, cities, or areas");
  } catch (error) {
    return serverError(error, "GET /api/admin/geography");
  }
}
