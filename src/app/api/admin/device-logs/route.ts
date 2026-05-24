import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api-middleware";
import { connectDB } from "@/lib/db";
import { DeviceLog } from "@/models/DeviceLog";
import { ok, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    const ip = searchParams.get("ip");
    const fingerprint = searchParams.get("fingerprint");
    const action = searchParams.get("action");
    const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 200);

    const filter: any = {};
    if (userId) filter.userId = userId;
    if (ip) filter.ipAddress = ip;
    if (fingerprint) filter.fingerprint = fingerprint;
    if (action) filter.action = action;

    const logs = await DeviceLog.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const data = logs.map((log: any) => ({
      id: log._id.toString(),
      userId: log.userId,
      sessionId: log.sessionId,
      action: log.action,
      ipAddress: log.ipAddress,
      ipCity: log.ipCity,
      ipRegion: log.ipRegion,
      ipCountry: log.ipCountry,
      userAgent: log.userAgent,
      browserName: log.browserName,
      browserVersion: log.browserVersion,
      osName: log.osName,
      osVersion: log.osVersion,
      deviceType: log.deviceType,
      deviceVendor: log.deviceVendor,
      deviceModel: log.deviceModel,
      screenWidth: log.screenWidth,
      screenHeight: log.screenHeight,
      geoLatitude: log.geoLatitude,
      geoLongitude: log.geoLongitude,
      geoCity: log.geoCity,
      geoArea: log.geoArea,
      fingerprint: log.fingerprint,
      connectionType: log.connectionType,
      timezone: log.timezone,
      language: log.language,
      createdAt: log.createdAt,
    }));

    return ok(data);
  } catch (error) {
    return serverError(error, "GET /api/admin/device-logs");
  }
}
