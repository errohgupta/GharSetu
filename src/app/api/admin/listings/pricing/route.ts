import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api-middleware";
import { connectDB } from "@/lib/db";
import { Listing } from "@/models/Listing";
import { ok, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");

    // Average price by category
    const avgPriceByCategory = await Listing.aggregate([
      { $match: { status: { $in: ["active", "sold"] }, price: { $gt: 0 } } },
      {
        $group: {
          _id: "$categorySlug",
          category: { $first: "$category" },
          avgPrice: { $avg: "$price" },
          minPrice: { $min: "$price" },
          maxPrice: { $max: "$price" },
          count: { $sum: 1 },
          medianPrices: { $push: "$price" },
        },
      },
      { $sort: { count: -1 } },
    ]);

    // Compute standard deviation for anomaly detection
    const categoryStats = avgPriceByCategory.map((c: any) => {
      const prices = c.medianPrices.sort((a: number, b: number) => a - b);
      const median =
        prices.length % 2 === 0
          ? (prices[prices.length / 2 - 1] + prices[prices.length / 2]) / 2
          : prices[Math.floor(prices.length / 2)];

      const mean = c.avgPrice;
      const variance =
        prices.reduce(
          (sum: number, p: number) => sum + Math.pow(p - mean, 2),
          0
        ) / prices.length;
      const stdDev = Math.sqrt(variance);

      return {
        categorySlug: c._id,
        category: c.category,
        avgPrice: Math.round(c.avgPrice),
        medianPrice: Math.round(median),
        minPrice: c.minPrice,
        maxPrice: c.maxPrice,
        stdDev: Math.round(stdDev),
        count: c.count,
      };
    });

    // Price distribution histogram for a specific category
    let histogram: any[] = [];
    if (category) {
      const categoryListings = await Listing.find({
        categorySlug: category,
        status: { $in: ["active", "sold"] },
        price: { $gt: 0 },
      })
        .select("price")
        .lean();

      if (categoryListings.length > 0) {
        const prices = categoryListings.map((l: any) => l.price);
        const min = Math.min(...prices);
        const max = Math.max(...prices);
        const bucketCount = Math.min(20, Math.max(5, Math.ceil(prices.length / 5)));
        const bucketSize = (max - min) / bucketCount || 1;

        const buckets = Array.from({ length: bucketCount }, (_, i) => ({
          min: Math.round(min + i * bucketSize),
          max: Math.round(min + (i + 1) * bucketSize),
          count: 0,
        }));

        for (const price of prices) {
          const idx = Math.min(
            Math.floor((price - min) / bucketSize),
            bucketCount - 1
          );
          buckets[idx].count++;
        }

        histogram = buckets;
      }
    }

    // Price anomalies: listings priced > 2 std devs from category average
    const stdDevMap = new Map(
      categoryStats.map((c) => [
        c.categorySlug,
        { avg: c.avgPrice, stdDev: c.stdDev },
      ])
    );

    const anomalies = await Listing.find({
      status: "active",
      price: { $gt: 0 },
    })
      .select("title category categorySlug price seller location createdAt")
      .lean();

    const priceAnomalies = anomalies
      .filter((l: any) => {
        const stats = stdDevMap.get(l.categorySlug);
        if (!stats || stats.stdDev === 0) return false;
        const deviation = Math.abs(l.price - stats.avg) / stats.stdDev;
        return deviation > 2;
      })
      .map((l: any) => {
        const stats = stdDevMap.get(l.categorySlug)!;
        const deviation = (l.price - stats.avg) / stats.stdDev;
        return {
          ...l,
          id: l._id.toString(),
          _id: undefined,
          deviation: Math.round(deviation * 100) / 100,
          direction: deviation > 0 ? "above" : "below",
          categoryAvg: stats.avg,
        };
      })
      .sort(
        (a: any, b: any) => Math.abs(b.deviation) - Math.abs(a.deviation)
      )
      .slice(0, 30);

    // Price trends over time (monthly avg per top categories)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const trendData = await Listing.aggregate([
      {
        $match: {
          createdAt: { $gte: sixMonthsAgo },
          price: { $gt: 0 },
          status: { $in: ["active", "sold"] },
        },
      },
      {
        $group: {
          _id: {
            category: "$categorySlug",
            month: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
          },
          categoryName: { $first: "$category" },
          avgPrice: { $avg: "$price" },
          count: { $sum: 1 },
        },
      },
      { $sort: { "_id.month": 1 } },
    ]);

    // Group trends by category
    const trends: Record<string, any[]> = {};
    for (const item of trendData) {
      const cat = item._id.category;
      if (!trends[cat]) trends[cat] = [];
      trends[cat].push({
        month: item._id.month,
        category: item.categoryName,
        avgPrice: Math.round(item.avgPrice),
        count: item.count,
      });
    }

    return ok({
      categoryStats,
      histogram,
      priceAnomalies,
      trends,
    });
  } catch (error) {
    return serverError(error, "GET /api/admin/listings/pricing");
  }
}
