import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Category } from "@/models/Category";
import { auth } from "@/lib/auth";
import { ok, fail, unauthorized, notFound, serverError } from "@/lib/api-response";
import { sanitizeLine, sanitizeText } from "@/lib/sanitize";
import { invalidateCache } from "@/lib/cache";
import { isValidObjectId } from "@/lib/validate-id";
import { ActivityLog } from "@/models/ActivityLog";

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).role !== "admin") {
      return unauthorized();
    }

    if (!isValidObjectId(params.id)) return fail("Invalid category ID");

    let body: any;
    try { body = await req.json(); } catch { return fail("Invalid request body"); }
    const { name, nameHi, slug, icon, description, isActive } = body;
    const allowed: Record<string, any> = {};
    if (name !== undefined) allowed.name = sanitizeLine(name);
    if (nameHi !== undefined) allowed.nameHi = sanitizeLine(nameHi);
    if (slug !== undefined) allowed.slug = sanitizeLine(slug).toLowerCase();
    if (icon !== undefined) allowed.icon = sanitizeLine(icon);
    if (description !== undefined) allowed.description = sanitizeText(description);
    if (isActive !== undefined) allowed.isActive = isActive;

    await connectDB();

    invalidateCache("categories:all");
    invalidateCache("categories:active");

    const updated = await Category.findByIdAndUpdate(
      params.id,
      { $set: allowed },
      { returnDocument: "after", runValidators: true }
    ).lean();

    if (!updated) {
      return notFound("Category not found");
    }

    const c: any = updated;
    ActivityLog.create({
      action: "category_edited",
      entity: c._id.toString(),
      entityName: c.name,
      performedBy: (session.user as any).id || "admin",
      performedByName: session.user.name || "Admin",
      targetType: "category",
      targetId: c._id.toString(),
      details: { changedFields: Object.keys(allowed) },
      ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
    }).catch((e: Error) => console.error("ActivityLog failed:", e.message));

    return ok({
      id: c._id.toString(),
      name: c.name,
      nameHi: c.nameHi,
      slug: c.slug,
      icon: c.icon,
      description: c.description,
      listingsCount: c.listingsCount,
      isActive: c.isActive,
    });
  } catch (error: unknown) {
    return serverError(error, "PUT /api/categories/[id]");
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).role !== "admin") {
      return unauthorized();
    }

    if (!isValidObjectId(params.id)) return fail("Invalid category ID");

    await connectDB();

    invalidateCache("categories:all");
    invalidateCache("categories:active");

    const deleted = await Category.findByIdAndDelete(params.id);
    if (!deleted) {
      return notFound("Category not found");
    }

    ActivityLog.create({
      action: "category_deleted",
      entity: params.id,
      entityName: (deleted as any).name || params.id,
      performedBy: (session.user as any).id || "admin",
      performedByName: session.user.name || "Admin",
      targetType: "category",
      targetId: params.id,
      details: { slug: (deleted as any).slug },
      ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
    }).catch((e: Error) => console.error("ActivityLog failed:", e.message));

    return ok({ deleted: true });
  } catch (error: unknown) {
    return serverError(error, "DELETE /api/categories/[id]");
  }
}
