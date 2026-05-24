import { connectDB } from "@/lib/db";
import { SiteSettings } from "@/models/SiteSettings";
import { ok, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

// GET /api/settings/public — public-facing site settings (no auth required)
export async function GET() {
  try {
    await connectDB();
    const settings = await SiteSettings.findOne({ key: "global" })
      .select("maxImagesPerListing serviceCity siteName")
      .lean() as any;

    return ok({
      maxImagesPerListing: settings?.maxImagesPerListing ?? 10,
      serviceCity: settings?.serviceCity ?? "Jaipur",
      siteName: settings?.siteName ?? "GharSetu",
    });
  } catch (error) {
    return serverError(error, "GET /api/settings/public");
  }
}
