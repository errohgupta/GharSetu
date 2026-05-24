import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { SiteSettings } from "@/models/SiteSettings";
import { requireAdmin } from "@/lib/api-middleware";
import { ok, fail, serverError } from "@/lib/api-response";
import { ActivityLog } from "@/models/ActivityLog";
import fs from "fs";
import path from "path";

const MAINTENANCE_FILE = path.join(process.env.TEMP || "/tmp", "gharsetu-maintenance.json");

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    let settings = await SiteSettings.findOne({ key: "global" }).lean();
    if (!settings) {
      settings = await SiteSettings.create({ key: "global" });
      settings = settings.toObject();
    }

    const s: any = settings;
    return ok({
      siteName: s.siteName,
      siteDescription: s.siteDescription,
      contactEmail: s.contactEmail,
      contactPhone: s.contactPhone,
      serviceCity: s.serviceCity,
      maxImagesPerListing: s.maxImagesPerListing,
      highValueThreshold: s.highValueThreshold,
      requireApprovalNewUsers: s.requireApprovalNewUsers,
      autoApproveVerifiedUsers: s.autoApproveVerifiedUsers,
      requireVerificationHighValue: s.requireVerificationHighValue,
      enableDeviceLogging: s.enableDeviceLogging,
      enableGeolocation: s.enableGeolocation,
      enableVerification: s.enableVerification,
      enableAnalyticsTracking: s.enableAnalyticsTracking,
      enableVoiceSearch: s.enableVoiceSearch,
      enableStories: s.enableStories,
      rateLimitSearch: s.rateLimitSearch,
      rateLimitAuth: s.rateLimitAuth,
      rateLimitAnalytics: s.rateLimitAnalytics,
      blockedWords: s.blockedWords || [],
      maintenanceMode: s.maintenanceMode ?? false,
      maintenanceMessage: s.maintenanceMessage || "We are performing scheduled maintenance. Please check back soon.",
    });
  } catch (error) {
    return serverError(error, "GET /api/admin/settings");
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    let body: any;
    try { body = await req.json(); } catch { return fail("Invalid JSON body"); }

    const allowed: Record<string, any> = {};
    const stringFields = ["siteName", "siteDescription", "contactEmail", "contactPhone", "serviceCity", "maintenanceMessage"];
    const numberFields = ["maxImagesPerListing", "highValueThreshold", "rateLimitSearch", "rateLimitAuth", "rateLimitAnalytics"];
    const boolFields = [
      "requireApprovalNewUsers", "autoApproveVerifiedUsers", "requireVerificationHighValue",
      "enableDeviceLogging", "enableGeolocation", "enableVerification",
      "enableAnalyticsTracking", "enableVoiceSearch", "enableStories",
      "maintenanceMode",
    ];
    const stringArrayFields = ["blockedWords"];

    for (const f of stringFields) {
      if (body[f] !== undefined) allowed[f] = String(body[f]).trim().slice(0, 200);
    }
    for (const f of numberFields) {
      if (body[f] !== undefined) allowed[f] = Math.max(0, Number(body[f]) || 0);
    }
    for (const f of boolFields) {
      if (body[f] !== undefined) allowed[f] = Boolean(body[f]);
    }
    for (const f of stringArrayFields) {
      if (body[f] !== undefined && Array.isArray(body[f])) {
        allowed[f] = body[f].map((w: any) => String(w).trim().toLowerCase()).filter(Boolean).slice(0, 500);
      }
    }

    await connectDB();

    const updated = await SiteSettings.findOneAndUpdate(
      { key: "global" },
      { $set: allowed },
      { returnDocument: "after", upsert: true }
    ).lean();

    // Write/remove maintenance mode file for middleware to check
    try {
      if ((updated as any).maintenanceMode) {
        fs.writeFileSync(MAINTENANCE_FILE, JSON.stringify({
          enabled: true,
          message: (updated as any).maintenanceMessage || "We are performing scheduled maintenance. Please check back soon.",
        }));
      } else {
        if (fs.existsSync(MAINTENANCE_FILE)) fs.unlinkSync(MAINTENANCE_FILE);
      }
    } catch (e) {
      console.error("Maintenance file write failed:", e);
    }

    ActivityLog.create({
      action: "settings_updated",
      entity: "global",
      entityName: "Platform Settings",
      performedBy: (session as any).user?.id || "admin",
      performedByName: (session as any).user?.name || "Admin",
      targetType: "settings",
      targetId: "global",
      details: { changedFields: Object.keys(allowed) },
      ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
    }).catch((e: Error) => console.error("ActivityLog failed:", e.message));

    const s: any = updated;
    return ok({
      siteName: s.siteName,
      siteDescription: s.siteDescription,
      contactEmail: s.contactEmail,
      contactPhone: s.contactPhone,
      serviceCity: s.serviceCity,
      maxImagesPerListing: s.maxImagesPerListing,
      highValueThreshold: s.highValueThreshold,
      requireApprovalNewUsers: s.requireApprovalNewUsers,
      autoApproveVerifiedUsers: s.autoApproveVerifiedUsers,
      requireVerificationHighValue: s.requireVerificationHighValue,
      enableDeviceLogging: s.enableDeviceLogging,
      enableGeolocation: s.enableGeolocation,
      enableVerification: s.enableVerification,
      enableAnalyticsTracking: s.enableAnalyticsTracking,
      enableVoiceSearch: s.enableVoiceSearch,
      enableStories: s.enableStories,
      rateLimitSearch: s.rateLimitSearch,
      rateLimitAuth: s.rateLimitAuth,
      rateLimitAnalytics: s.rateLimitAnalytics,
      blockedWords: s.blockedWords || [],
      maintenanceMode: s.maintenanceMode ?? false,
      maintenanceMessage: s.maintenanceMessage || "We are performing scheduled maintenance. Please check back soon.",
    });
  } catch (error) {
    return serverError(error, "PUT /api/admin/settings");
  }
}
