import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { connectDB } from "@/lib/db";
import { DeviceLog } from "@/models";

function getIP(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

function generateSessionId(): string {
  return crypto.randomUUID();
}

export async function POST(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });

    const body = await req.json();
    const {
      action,
      deviceInfo = {},
      geoLocation,
      userId: bodyUserId,
    } = body;

    // For login_failed, userId might come from body (no token)
    const userId = token?.sub || bodyUserId || "anonymous";

    if (!action) {
      return NextResponse.json(
        { success: false, error: "Action is required" },
        { status: 400 }
      );
    }

    await connectDB();

    const ipAddress = getIP(req);

    // Build the log entry
    const logData: any = {
      userId,
      sessionId: body.sessionId || generateSessionId(),
      action,
      ipAddress,

      // Device info from client
      userAgent: deviceInfo.userAgent || req.headers.get("user-agent") || "",
      browserName: deviceInfo.browserName,
      browserVersion: deviceInfo.browserVersion,
      osName: deviceInfo.osName,
      osVersion: deviceInfo.osVersion,
      deviceType: deviceInfo.deviceType,
      deviceVendor: deviceInfo.deviceVendor,
      deviceModel: deviceInfo.deviceModel,

      // Screen
      screenWidth: deviceInfo.screenWidth,
      screenHeight: deviceInfo.screenHeight,
      screenColorDepth: deviceInfo.screenColorDepth,
      screenPixelRatio: deviceInfo.screenPixelRatio,
      viewportWidth: deviceInfo.viewportWidth,
      viewportHeight: deviceInfo.viewportHeight,
      touchSupport: deviceInfo.touchSupport,
      maxTouchPoints: deviceInfo.maxTouchPoints,

      // Hardware
      hardwareConcurrency: deviceInfo.hardwareConcurrency,
      deviceMemory: deviceInfo.deviceMemory,
      gpuRenderer: deviceInfo.gpuRenderer,
      gpuVendor: deviceInfo.gpuVendor,

      // Battery
      batteryLevel: deviceInfo.batteryLevel,
      batteryCharging: deviceInfo.batteryCharging,

      // Network
      connectionType: deviceInfo.connectionType,
      connectionDownlink: deviceInfo.connectionDownlink,
      connectionRTT: deviceInfo.connectionRTT,

      // Browser
      language: deviceInfo.language,
      languages: deviceInfo.languages,
      timezone: deviceInfo.timezone,
      timezoneOffset: deviceInfo.timezoneOffset,
      cookiesEnabled: deviceInfo.cookiesEnabled,
      doNotTrack: deviceInfo.doNotTrack,
      platform: deviceInfo.platform,

      // Fingerprints
      canvasFingerprint: deviceInfo.canvasFingerprint,
      webglFingerprint: deviceInfo.webglFingerprint,

      // Features
      pdfViewerEnabled: deviceInfo.pdfViewerEnabled,
      webRTCEnabled: deviceInfo.webRTCEnabled,
      webGLEnabled: deviceInfo.webGLEnabled,

      // Referrer
      referrer: deviceInfo.referrer,
      pageUrl: deviceInfo.pageUrl,

      // Permissions
      permissions: deviceInfo.permissions,

      // Composite fingerprint
      fingerprint: deviceInfo.fingerprint,
    };

    // Geolocation from client
    if (geoLocation) {
      logData.geoLatitude = geoLocation.latitude;
      logData.geoLongitude = geoLocation.longitude;
      logData.geoAccuracy = geoLocation.accuracy;
      logData.geoCity = geoLocation.city;
      logData.geoArea = geoLocation.area;
      logData.geoPincode = geoLocation.pincode;
      logData.geoTimestamp = new Date();
    }

    await DeviceLog.create(logData);

    // When a user registers or logs in, link previous anonymous logs with matching fingerprint
    if ((action === "register" || action === "login") && userId !== "anonymous" && logData.fingerprint) {
      DeviceLog.updateMany(
        { userId: "anonymous", fingerprint: logData.fingerprint },
        { $set: { userId } }
      ).exec().catch((err: any) => console.error("[GharSetu] Failed to link anonymous logs:", err.message));
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Device log error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to log device data" },
      { status: 500 }
    );
  }
}
