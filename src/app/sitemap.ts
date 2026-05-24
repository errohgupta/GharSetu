import type { MetadataRoute } from "next";
import { connectDB } from "@/lib/db";
import { Listing } from "@/models/Listing";
import { Category } from "@/models/Category";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gharsetu.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: new Date(), changeFrequency: "daily", priority: 1.0 },
    { url: `${SITE_URL}/search`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/categories`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/about`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/help`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.3 },
    { url: `${SITE_URL}/safety`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.3 },
    { url: `${SITE_URL}/terms`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.2 },
    { url: `${SITE_URL}/privacy`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.2 },
  ];

  try {
    await connectDB();

    // Active listings — high-value SEO pages
    const listings = await Listing.find(
      { status: "active" },
      { _id: 1, updatedAt: 1 }
    )
      .sort({ updatedAt: -1 })
      .limit(5000)
      .lean();

    const listingPages: MetadataRoute.Sitemap = listings.map((l) => ({
      url: `${SITE_URL}/listing/${l._id}`,
      lastModified: l.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }));

    // Category search pages
    const categories = await Category.find({ isActive: true }, { slug: 1 }).lean();
    const categoryPages: MetadataRoute.Sitemap = categories.map((c) => ({
      url: `${SITE_URL}/search?category=${c.slug}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.8,
    }));

    return [...staticPages, ...categoryPages, ...listingPages];
  } catch {
    // If DB is unreachable during build, return static pages only
    return staticPages;
  }
}
