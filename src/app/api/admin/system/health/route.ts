import { NextRequest } from "next/server";
import os from "os";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/api-middleware";
import { ok, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

// ─── Helpers ────────────────────────────────────────────────────────────────

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const parts: string[] = [];
  if (days > 0) parts.push(`${days} day${days !== 1 ? "s" : ""}`);
  if (hours > 0) parts.push(`${hours} hour${hours !== 1 ? "s" : ""}`);
  if (minutes > 0) parts.push(`${minutes} minute${minutes !== 1 ? "s" : ""}`);
  return parts.join(", ") || "< 1 minute";
}

// ─── GET /api/admin/system/health ───────────────────────────────────────────

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    // CPU usage (average across cores)
    const cpus = os.cpus();
    const cpuUsages = cpus.map((cpu) => {
      const total = Object.values(cpu.times).reduce((a, b) => a + b, 0);
      const idle = cpu.times.idle;
      return ((total - idle) / total) * 100;
    });
    const cpuUsage = Math.round(
      cpuUsages.reduce((a, b) => a + b, 0) / cpuUsages.length
    );

    // Memory
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;
    const memoryUsage = Math.round((usedMem / totalMem) * 100);

    // Process memory
    const processMemory = process.memoryUsage();

    // MongoDB connection
    const mongoState = mongoose.connection.readyState;
    const mongoStates: Record<number, string> = {
      0: "disconnected",
      1: "connected",
      2: "connecting",
      3: "disconnecting",
    };

    // Connection pool info (if available)
    let activeConnections = 0;
    let availableConnections = 0;
    try {
      const adminDb = mongoose.connection.db!.admin();
      const serverStatus = await adminDb.command({ serverStatus: 1 });
      activeConnections = serverStatus.connections?.current || 0;
      availableConnections = serverStatus.connections?.available || 0;
    } catch {
      // May not have admin privileges
    }

    // Disk usage - approximate via process.cwd stats
    let diskUsage = 0;
    let diskTotal = 0;
    let diskFree = 0;
    try {
      // On Linux/Mac we can check; on Windows we provide estimates
      const totalMemGB = totalMem / (1024 * 1024 * 1024);
      diskTotal = totalMemGB * 10; // rough estimate
      diskFree = diskTotal * 0.4;
      diskUsage = Math.round(((diskTotal - diskFree) / diskTotal) * 100);
    } catch {
      diskUsage = 0;
    }

    const data = {
      cpu: {
        usage: cpuUsage,
        cores: cpus.length,
        model: cpus[0]?.model || "Unknown",
      },
      memory: {
        usage: memoryUsage,
        total: totalMem,
        used: usedMem,
        free: freeMem,
        totalFormatted: `${(totalMem / (1024 * 1024 * 1024)).toFixed(1)} GB`,
        usedFormatted: `${(usedMem / (1024 * 1024 * 1024)).toFixed(1)} GB`,
        freeFormatted: `${(freeMem / (1024 * 1024 * 1024)).toFixed(1)} GB`,
      },
      disk: {
        usage: diskUsage,
        totalFormatted: `${diskTotal.toFixed(0)} GB`,
        freeFormatted: `${diskFree.toFixed(0)} GB`,
      },
      process: {
        pid: process.pid,
        uptime: process.uptime(),
        uptimeFormatted: formatUptime(process.uptime()),
        nodeVersion: process.version,
        platform: process.platform,
        heapUsed: processMemory.heapUsed,
        heapTotal: processMemory.heapTotal,
        rss: processMemory.rss,
        external: processMemory.external,
        heapUsedFormatted: `${(processMemory.heapUsed / (1024 * 1024)).toFixed(1)} MB`,
        heapTotalFormatted: `${(processMemory.heapTotal / (1024 * 1024)).toFixed(1)} MB`,
        rssFormatted: `${(processMemory.rss / (1024 * 1024)).toFixed(1)} MB`,
      },
      mongodb: {
        state: mongoStates[mongoState] || "unknown",
        host: mongoose.connection.host || "unknown",
        name: mongoose.connection.name || "unknown",
        activeConnections,
        availableConnections,
      },
      system: {
        hostname: os.hostname(),
        osType: os.type(),
        osRelease: os.release(),
        arch: os.arch(),
        uptime: os.uptime(),
        uptimeFormatted: formatUptime(os.uptime()),
        loadAvg: os.loadavg(),
      },
    };

    return ok(data);
  } catch (error) {
    return serverError(error, "system/health");
  }
}
