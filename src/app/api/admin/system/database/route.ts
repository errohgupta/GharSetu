import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/api-middleware";
import { ok, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

// ─── GET /api/admin/system/database ─────────────────────────────────────────

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const db = mongoose.connection.db!;

    // Get all collections
    const collections = await db.listCollections().toArray();

    // Get stats for each collection
    const collectionStats = await Promise.all(
      collections.map(async (col) => {
        try {
          const stats = await db.command({ collStats: col.name });
          const indexes = await db.collection(col.name).indexes();
          return {
            name: col.name,
            documentCount: stats.count || 0,
            size: stats.size || 0,
            sizeFormatted: formatBytes(stats.size || 0),
            avgObjSize: stats.avgObjSize || 0,
            avgObjSizeFormatted: formatBytes(stats.avgObjSize || 0),
            storageSize: stats.storageSize || 0,
            storageSizeFormatted: formatBytes(stats.storageSize || 0),
            indexCount: indexes.length,
            totalIndexSize: stats.totalIndexSize || 0,
            totalIndexSizeFormatted: formatBytes(stats.totalIndexSize || 0),
            indexes: indexes.map((idx) => ({
              name: idx.name,
              keys: idx.key,
              unique: idx.unique || false,
            })),
          };
        } catch {
          return {
            name: col.name,
            documentCount: 0,
            size: 0,
            sizeFormatted: "0 B",
            avgObjSize: 0,
            avgObjSizeFormatted: "0 B",
            storageSize: 0,
            storageSizeFormatted: "0 B",
            indexCount: 0,
            totalIndexSize: 0,
            totalIndexSizeFormatted: "0 B",
            indexes: [],
          };
        }
      })
    );

    // Sort by size descending
    collectionStats.sort((a, b) => b.size - a.size);

    // Database-level stats
    let dbStats: any = {};
    try {
      dbStats = await db.command({ dbStats: 1 });
    } catch {
      // ignore
    }

    // Connection pool stats
    let connectionStats: any = {};
    try {
      const serverStatus = await db.admin().command({ serverStatus: 1 });
      connectionStats = {
        current: serverStatus.connections?.current || 0,
        available: serverStatus.connections?.available || 0,
        totalCreated: serverStatus.connections?.totalCreated || 0,
      };
    } catch {
      connectionStats = { current: 0, available: 0, totalCreated: 0 };
    }

    // Slow queries (from system.profile if profiling is enabled)
    let slowQueries: any[] = [];
    try {
      const profileCollection = db.collection("system.profile");
      const count = await profileCollection.countDocuments();
      if (count > 0) {
        slowQueries = await profileCollection
          .find({})
          .sort({ ts: -1 })
          .limit(20)
          .toArray();
        slowQueries = slowQueries.map((q) => ({
          timestamp: q.ts,
          operation: q.op,
          namespace: q.ns,
          duration: q.millis,
          query: q.command || q.query,
        }));
      }
    } catch {
      // Profiling may not be enabled
    }

    return ok({
      collections: collectionStats,
      database: {
        name: dbStats.db || mongoose.connection.name,
        collections: dbStats.collections || collections.length,
        dataSize: dbStats.dataSize || 0,
        dataSizeFormatted: formatBytes(dbStats.dataSize || 0),
        storageSize: dbStats.storageSize || 0,
        storageSizeFormatted: formatBytes(dbStats.storageSize || 0),
        indexSize: dbStats.indexSize || 0,
        indexSizeFormatted: formatBytes(dbStats.indexSize || 0),
        totalSize: (dbStats.dataSize || 0) + (dbStats.indexSize || 0),
        totalSizeFormatted: formatBytes(
          (dbStats.dataSize || 0) + (dbStats.indexSize || 0)
        ),
        objects: dbStats.objects || 0,
      },
      connectionPool: connectionStats,
      slowQueries,
    });
  } catch (error) {
    return serverError(error, "system/database");
  }
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
}
