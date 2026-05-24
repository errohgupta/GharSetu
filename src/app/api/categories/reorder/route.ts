import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Category } from "@/models/Category";
import { auth } from "@/lib/auth";
import { ok, fail, unauthorized, serverError } from "@/lib/api-response";
import { invalidateCache } from "@/lib/cache";
import { ActivityLog } from "@/models/ActivityLog";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).role !== "admin") {
      return unauthorized();
    }

    let body: any;
    try {
      body = await req.json();
    } catch {
      return fail("Invalid request body");
    }

    const { catId, direction } = body;
    if (!catId || !["up", "down"].includes(direction)) {
      return fail("catId and direction ('up' or 'down') are required");
    }

    await connectDB();

    const allCats = await Category.find({}).sort({ order: 1, name: 1 }).lean();
    const idx = allCats.findIndex((c: any) => c._id.toString() === catId);

    if (idx === -1) {
      return fail("Category not found");
    }

    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= allCats.length) {
      return fail("Cannot move further in that direction");
    }

    const current = allCats[idx] as any;
    const adjacent = allCats[swapIdx] as any;

    // Swap order values
    const currentOrder = current.order ?? 0;
    const adjacentOrder = adjacent.order ?? 0;

    await Category.updateOne({ _id: current._id }, { order: adjacentOrder });
    await Category.updateOne({ _id: adjacent._id }, { order: currentOrder });

    // If both had the same order value, assign explicit sequential values
    if (currentOrder === adjacentOrder) {
      for (let i = 0; i < allCats.length; i++) {
        await Category.updateOne({ _id: (allCats[i] as any)._id }, { order: i });
      }
      // Re-swap after re-indexing so the intended move takes effect
      await Category.updateOne({ _id: current._id }, { order: swapIdx });
      await Category.updateOne({ _id: adjacent._id }, { order: idx });
    }

    invalidateCache("categories:all");
    invalidateCache("categories:active");

    ActivityLog.create({
      action: "category_reordered",
      entity: current._id.toString(),
      entityName: current.name,
      performedBy: (session.user as any).id || "admin",
      performedByName: session.user.name || "Admin",
      targetType: "category",
      targetId: current._id.toString(),
      details: { direction },
      ip:
        req.headers.get("x-forwarded-for") ||
        req.headers.get("x-real-ip") ||
        "",
    }).catch((e: Error) => console.error("ActivityLog failed:", e.message));

    return ok({ success: true });
  } catch (error: unknown) {
    return serverError(error, "POST /api/categories/reorder");
  }
}
