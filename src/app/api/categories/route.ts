import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Category } from "@/models/Category";
import { auth } from "@/lib/auth";
import { ok, created, fail, unauthorized, conflict, serverError } from "@/lib/api-response";
import { sanitizeLine, sanitizeText } from "@/lib/sanitize";
import { getCached, setCache, invalidateCache } from "@/lib/cache";
import { ActivityLog } from "@/models/ActivityLog";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const all = searchParams.get("all");
    const cacheKey = all === "true" ? "categories:all" : "categories:active";

    // Serve from cache (60s TTL)
    const cached = getCached<any[]>(cacheKey);
    if (cached) {
      return ok(cached, 200, {
        "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
      });
    }

    await connectDB();

    const filter = all === "true" ? {} : { isActive: true };
    const categories = await Category.find(filter).sort({ order: 1, name: 1 }).lean();

    const serialized = categories.map((c: any) => ({
      id: c._id.toString(),
      name: c.name,
      nameHi: c.nameHi,
      slug: c.slug,
      icon: c.icon,
      description: c.description,
      listingsCount: c.listingsCount,
      isActive: c.isActive,
      order: c.order ?? 0,
    }));

    setCache(cacheKey, serialized, 60);
    return ok(serialized, 200, {
      "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
    });
  } catch (error: unknown) {
    return serverError(error, "GET /api/categories");
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).role !== "admin") {
      return unauthorized();
    }

    let body: any;
    try { body = await req.json(); } catch { return fail("Invalid request body"); }
    const { name, nameHi, slug, icon, description, isActive } = body;

    if (!name || !nameHi || !slug || !icon) {
      return fail("name, nameHi, slug, and icon are required");
    }

    const cleanName = sanitizeLine(name);
    const cleanNameHi = sanitizeLine(nameHi);
    const cleanSlug = sanitizeLine(slug).toLowerCase();
    const cleanIcon = sanitizeLine(icon);
    const cleanDescription = description ? sanitizeText(description) : "";

    await connectDB();

    const existing = await Category.findOne({ slug: cleanSlug }).lean();
    if (existing) {
      return conflict("Category with this slug already exists");
    }

    invalidateCache("categories:all");
    invalidateCache("categories:active");

    const category = await Category.create({
      name: cleanName,
      nameHi: cleanNameHi,
      slug: cleanSlug,
      icon: cleanIcon,
      description: cleanDescription,
      isActive: isActive !== false,
      listingsCount: 0,
    });

    ActivityLog.create({
      action: "category_created",
      entity: category._id.toString(),
      entityName: category.name,
      performedBy: (session.user as any).id || "admin",
      performedByName: session.user.name || "Admin",
      targetType: "category",
      targetId: category._id.toString(),
      details: { slug: category.slug, icon: category.icon },
      ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
    }).catch((e: Error) => console.error("ActivityLog failed:", e.message));

    return created({
      id: category._id.toString(),
      name: category.name,
      nameHi: category.nameHi,
      slug: category.slug,
      icon: category.icon,
      description: category.description,
      listingsCount: category.listingsCount,
      isActive: category.isActive,
    });
  } catch (error: unknown) {
    return serverError(error, "POST /api/categories");
  }
}
