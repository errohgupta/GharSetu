import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Visitor } from "@/models/Visitor";
import { Session } from "@/models/Session";
import { AnalyticsEvent } from "@/models/AnalyticsEvent";
import { requireAdmin } from "@/lib/api-middleware";
import { ok, fail, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();
    const url = req.nextUrl.searchParams;
    const type = url.get("type") || "overview";
    const days = parseInt(url.get("days") || "30", 10);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    if (type === "overview") {
      // Device type distribution
      const deviceTypes = await Visitor.aggregate([
        { $match: { deviceType: { $exists: true, $ne: "" }, lastSeenAt: { $gte: since } } },
        { $group: { _id: "$deviceType", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]);

      const totalDevices = deviceTypes.reduce((sum: number, d: any) => sum + d.count, 0);
      const deviceDistribution = deviceTypes.map((d: any) => ({
        type: d._id,
        count: d.count,
        percentage: totalDevices > 0 ? Math.round((d.count / totalDevices) * 1000) / 10 : 0,
      }));

      // Device brand breakdown from properties (user agent parsing stored in events)
      const brandAgg = await AnalyticsEvent.aggregate([
        {
          $match: {
            timestamp: { $gte: since },
            "properties.deviceBrand": { $exists: true, $ne: "" },
          },
        },
        { $group: { _id: "$properties.deviceBrand", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 15 },
      ]);

      // Top device models
      const modelAgg = await AnalyticsEvent.aggregate([
        {
          $match: {
            timestamp: { $gte: since },
            "properties.deviceModel": { $exists: true, $ne: "" },
          },
        },
        { $group: { _id: "$properties.deviceModel", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]);

      // Mobile % over time (weekly buckets)
      const weeklyDevices = await Session.aggregate([
        { $match: { startedAt: { $gte: since }, deviceType: { $exists: true } } },
        {
          $group: {
            _id: {
              week: { $dateToString: { format: "%Y-%U", date: "$startedAt" } },
              deviceType: "$deviceType",
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { "_id.week": 1 } },
      ]);

      const weeklyTrend: Record<string, { mobile: number; desktop: number; tablet: number; total: number }> = {};
      for (const w of weeklyDevices) {
        const week = w._id.week;
        if (!weeklyTrend[week]) weeklyTrend[week] = { mobile: 0, desktop: 0, tablet: 0, total: 0 };
        const dt = (w._id.deviceType || "").toLowerCase();
        if (dt === "mobile") weeklyTrend[week].mobile += w.count;
        else if (dt === "desktop") weeklyTrend[week].desktop += w.count;
        else if (dt === "tablet") weeklyTrend[week].tablet += w.count;
        weeklyTrend[week].total += w.count;
      }

      const mobileTrend = Object.entries(weeklyTrend)
        .map(([week, data]) => ({
          week,
          mobilePercent: data.total > 0 ? Math.round((data.mobile / data.total) * 100) : 0,
          desktopPercent: data.total > 0 ? Math.round((data.desktop / data.total) * 100) : 0,
          tabletPercent: data.total > 0 ? Math.round((data.tablet / data.total) * 100) : 0,
        }))
        .sort((a, b) => a.week.localeCompare(b.week));

      return ok({
        deviceDistribution,
        brands: brandAgg.map((b: any) => ({ brand: b._id, count: b.count })),
        topModels: modelAgg.map((m: any) => ({ model: m._id, count: m.count })),
        mobileTrend,
      });
    }

    if (type === "browsers") {
      // Browser distribution
      const browsers = await Visitor.aggregate([
        { $match: { browserName: { $exists: true, $ne: "" }, lastSeenAt: { $gte: since } } },
        { $group: { _id: "$browserName", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]);

      const totalBrowsers = browsers.reduce((sum: number, b: any) => sum + b.count, 0);

      // OS distribution
      const osList = await Visitor.aggregate([
        { $match: { osName: { $exists: true, $ne: "" }, lastSeenAt: { $gte: since } } },
        { $group: { _id: "$osName", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]);

      const totalOS = osList.reduce((sum: number, o: any) => sum + o.count, 0);

      // Browser version table
      const browserVersions = await AnalyticsEvent.aggregate([
        {
          $match: {
            timestamp: { $gte: since },
            "properties.browserVersion": { $exists: true },
          },
        },
        {
          $group: {
            _id: { browser: "$browserName", version: "$properties.browserVersion" },
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 20 },
      ]);

      // OS version table
      const osVersions = await AnalyticsEvent.aggregate([
        {
          $match: {
            timestamp: { $gte: since },
            "properties.osVersion": { $exists: true },
          },
        },
        {
          $group: {
            _id: { os: "$osName", version: "$properties.osVersion" },
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 20 },
      ]);

      // Trend over time (weekly)
      const weeklyBrowsers = await Session.aggregate([
        { $match: { startedAt: { $gte: since }, browserName: { $exists: true } } },
        {
          $group: {
            _id: {
              week: { $dateToString: { format: "%Y-%U", date: "$startedAt" } },
              browser: "$browserName",
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { "_id.week": 1 } },
      ]);

      return ok({
        browsers: browsers.map((b: any) => ({
          browser: b._id,
          count: b.count,
          percentage: totalBrowsers > 0 ? Math.round((b.count / totalBrowsers) * 1000) / 10 : 0,
        })),
        osList: osList.map((o: any) => ({
          os: o._id,
          count: o.count,
          percentage: totalOS > 0 ? Math.round((o.count / totalOS) * 1000) / 10 : 0,
        })),
        browserVersions: browserVersions.map((bv: any) => ({
          browser: bv._id.browser || "Unknown",
          version: bv._id.version,
          count: bv.count,
        })),
        osVersions: osVersions.map((ov: any) => ({
          os: ov._id.os || "Unknown",
          version: ov._id.version,
          count: ov.count,
        })),
        weeklyTrend: weeklyBrowsers.map((w: any) => ({
          week: w._id.week,
          browser: w._id.browser,
          count: w.count,
        })),
      });
    }

    if (type === "screens") {
      // Viewport distribution
      const viewports = await AnalyticsEvent.aggregate([
        {
          $match: {
            timestamp: { $gte: since },
            "properties.screenWidth": { $exists: true },
            "properties.screenHeight": { $exists: true },
          },
        },
        {
          $group: {
            _id: {
              width: "$properties.screenWidth",
              height: "$properties.screenHeight",
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 30 },
      ]);

      // Top resolutions
      const topResolutions = viewports.slice(0, 10).map((v: any) => ({
        resolution: `${v._id.width}x${v._id.height}`,
        width: v._id.width,
        height: v._id.height,
        count: v.count,
      }));

      // Portrait vs landscape
      let portrait = 0;
      let landscape = 0;
      for (const v of viewports) {
        if (v._id.height > v._id.width) portrait += v.count;
        else landscape += v.count;
      }
      const orientationTotal = portrait + landscape;

      // Pixel ratio distribution
      const pixelRatios = await AnalyticsEvent.aggregate([
        {
          $match: {
            timestamp: { $gte: since },
            "properties.pixelRatio": { $exists: true },
          },
        },
        { $group: { _id: "$properties.pixelRatio", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]);

      return ok({
        viewports: viewports.map((v: any) => ({
          width: v._id.width,
          height: v._id.height,
          count: v.count,
        })),
        topResolutions,
        orientation: {
          portrait,
          landscape,
          portraitPercent: orientationTotal > 0 ? Math.round((portrait / orientationTotal) * 100) : 0,
          landscapePercent: orientationTotal > 0 ? Math.round((landscape / orientationTotal) * 100) : 0,
        },
        pixelRatios: pixelRatios.map((p: any) => ({
          ratio: p._id,
          count: p.count,
        })),
      });
    }

    if (type === "network") {
      // Connection type distribution
      const connectionTypes = await AnalyticsEvent.aggregate([
        {
          $match: {
            timestamp: { $gte: since },
            "properties.connectionType": { $exists: true, $ne: "" },
          },
        },
        {
          $group: {
            _id: "$properties.connectionType",
            count: { $sum: 1 },
            avgDownlink: { $avg: "$properties.downlink" },
            avgRtt: { $avg: "$properties.rtt" },
          },
        },
        { $sort: { count: -1 } },
      ]);

      const totalConnections = connectionTypes.reduce((sum: number, c: any) => sum + c.count, 0);

      // ISP distribution
      const isps = await AnalyticsEvent.aggregate([
        {
          $match: {
            timestamp: { $gte: since },
            "properties.isp": { $exists: true, $ne: "" },
          },
        },
        { $group: { _id: "$properties.isp", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 15 },
      ]);

      // Network quality over time (weekly)
      const weeklyNetwork = await AnalyticsEvent.aggregate([
        {
          $match: {
            timestamp: { $gte: since },
            "properties.connectionType": { $exists: true },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$timestamp" } },
            avgDownlink: { $avg: "$properties.downlink" },
            avgRtt: { $avg: "$properties.rtt" },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]);

      return ok({
        connectionTypes: connectionTypes.map((c: any) => ({
          type: c._id,
          count: c.count,
          percentage: totalConnections > 0 ? Math.round((c.count / totalConnections) * 1000) / 10 : 0,
          avgDownlink: Math.round((c.avgDownlink || 0) * 10) / 10,
          avgRtt: Math.round(c.avgRtt || 0),
        })),
        isps: isps.map((i: any) => ({ isp: i._id, count: i.count })),
        networkTrend: weeklyNetwork.map((w: any) => ({
          date: w._id,
          avgDownlink: Math.round((w.avgDownlink || 0) * 10) / 10,
          avgRtt: Math.round(w.avgRtt || 0),
          samples: w.count,
        })),
      });
    }

    return fail("Invalid type parameter. Use: overview, browsers, screens, or network");
  } catch (error) {
    return serverError(error, "GET /api/admin/devices");
  }
}
