/**
 * Listing Expiry Script
 *
 * Marks active listings older than 30 days as expired.
 * Run via cron: 0 0 * * * npx tsx scripts/expire-listings.ts
 *
 * Requires MONGODB_URI in .env.local
 */

import mongoose from "mongoose";
import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/gharsetu";
const EXPIRY_DAYS = 30;

async function expireListings() {
  await mongoose.connect(MONGODB_URI);
  console.log("[expire-listings] Connected to MongoDB");

  const thirtyDaysAgo = new Date(Date.now() - EXPIRY_DAYS * 24 * 60 * 60 * 1000);

  const result = await mongoose.connection.db!.collection("listings").updateMany(
    { status: "active", createdAt: { $lt: thirtyDaysAgo } },
    {
      $set: { status: "expired" },
      $push: {
        statusHistory: {
          status: "expired",
          changedBy: "system",
          changedAt: new Date(),
          reason: `Auto-expired after ${EXPIRY_DAYS} days`,
        },
      } as any,
    }
  );

  console.log(`[expire-listings] Expired ${result.modifiedCount} listings`);

  await mongoose.disconnect();
  console.log("[expire-listings] Done");
}

expireListings().catch((err) => {
  console.error("[expire-listings] Error:", err);
  process.exit(1);
});
