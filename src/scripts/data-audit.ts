/**
 * Data Integrity Audit Script
 *
 * Audits all MongoDB collections for data quality issues:
 * - Null/empty fields
 * - Orphaned records
 * - Duplicate records
 * - Impossible values (future timestamps, negative prices, invalid phones, IPs)
 *
 * Usage:
 *   npx tsx src/scripts/data-audit.ts [--fix]
 */

import mongoose from "mongoose";
import { User } from "../models/User";
import { Listing } from "../models/Listing";
import { Conversation } from "../models/Conversation";
import { Notification } from "../models/Notification";
import { AnalyticsEvent } from "../models/AnalyticsEvent";
import { Session } from "../models/Session";
import { Visitor } from "../models/Visitor";
import { DeviceLog } from "../models/DeviceLog";
import { SupportTicket } from "../models/SupportTicket";
import { Report } from "../models/Report";
import { VoiceSearchLog } from "../models/VoiceSearchLog";
import { ActivityLog } from "../models/ActivityLog";
import { UserSegment } from "../models/UserSegment";
import { DailyStats } from "../models/DailyStats";
import { HourlyStats } from "../models/HourlyStats";

// ── Config ──────────────────────────────────────────────────
const FIX_MODE = process.argv.includes("--fix");
const PHONE_REGEX = /^[+]?\d[\d\s\-()]{6,19}$/;
const IP_REGEX = /^(\d{1,3}\.){3}\d{1,3}$|^([0-9a-f]{0,4}:){2,7}[0-9a-f]{0,4}$/i;

interface AuditIssue {
  collection: string;
  issue: string;
  count: number;
  severity: "info" | "warning" | "error";
  fixable: boolean;
  fixed?: number;
}

const issues: AuditIssue[] = [];

function log(msg: string) {
  console.log(`[${new Date().toISOString()}] ${msg}`);
}

function addIssue(issue: Omit<AuditIssue, "fixed">) {
  issues.push(issue);
}

// ── Connect ─────────────────────────────────────────────────
async function connect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not defined.");
  }
  await mongoose.connect(uri, {
    maxPoolSize: 10,
    connectTimeoutMS: 10000,
  });
  log("Connected to MongoDB");
}

// ── Generic Field Audits ────────────────────────────────────
async function auditCollection(
  name: string,
  model: mongoose.Model<any>,
  requiredFields: string[],
  optionalFields: string[]
) {
  log(`Auditing ${name}...`);

  const total = await model.countDocuments();
  addIssue({
    collection: name,
    issue: `Total documents`,
    count: total,
    severity: "info",
    fixable: false,
  });

  if (total === 0) return;

  // Check null/empty for required fields
  for (const field of requiredFields) {
    const nullCount = await model.countDocuments({
      $or: [
        { [field]: null },
        { [field]: { $exists: false } },
      ],
    });
    if (nullCount > 0) {
      addIssue({
        collection: name,
        issue: `Required field "${field}" is null/missing`,
        count: nullCount,
        severity: "error",
        fixable: false,
      });
    }

    // Empty strings
    const emptyCount = await model.countDocuments({ [field]: "" });
    if (emptyCount > 0) {
      addIssue({
        collection: name,
        issue: `Required field "${field}" is empty string`,
        count: emptyCount,
        severity: "warning",
        fixable: false,
      });
    }
  }

  // Check placeholder values
  const placeholders = ["test", "asdf", "xxx", "placeholder", "N/A", "null", "undefined"];
  for (const field of [...requiredFields, ...optionalFields]) {
    for (const ph of placeholders) {
      const phCount = await model.countDocuments({
        [field]: { $regex: new RegExp(`^${ph}$`, "i") },
      }).catch(() => 0); // skip if field type doesn't support regex
      if (phCount > 0) {
        addIssue({
          collection: name,
          issue: `Field "${field}" has placeholder value "${ph}"`,
          count: phCount,
          severity: "warning",
          fixable: false,
        });
      }
    }
  }
}

// ── Specific Audits ─────────────────────────────────────────

async function auditUsers() {
  await auditCollection("User", User, ["name", "email", "phone"], ["avatar"]);

  // Invalid phone numbers
  const users = await User.find().select("phone").lean();
  const invalidPhones = users.filter((u: any) => u.phone && !PHONE_REGEX.test(u.phone));
  if (invalidPhones.length > 0) {
    addIssue({
      collection: "User",
      issue: "Invalid phone number format",
      count: invalidPhones.length,
      severity: "warning",
      fixable: false,
    });
  }

  // Duplicate emails
  const dupEmails = await User.aggregate([
    { $group: { _id: { $toLower: "$email" }, count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
  ]);
  if (dupEmails.length > 0) {
    const totalDups = dupEmails.reduce((sum: number, d: any) => sum + d.count, 0);
    addIssue({
      collection: "User",
      issue: "Duplicate email addresses",
      count: totalDups,
      severity: "error",
      fixable: false,
    });
  }

  // Future lastLoginAt
  const futureLogins = await User.countDocuments({
    lastLoginAt: { $gt: new Date() },
  });
  if (futureLogins > 0) {
    addIssue({
      collection: "User",
      issue: "lastLoginAt is in the future",
      count: futureLogins,
      severity: "error",
      fixable: FIX_MODE,
    });
    if (FIX_MODE) {
      const res = await User.updateMany(
        { lastLoginAt: { $gt: new Date() } },
        { $set: { lastLoginAt: new Date() } }
      );
      issues[issues.length - 1].fixed = res.modifiedCount;
    }
  }

  // Negative loginCount
  const negLogins = await User.countDocuments({ loginCount: { $lt: 0 } });
  if (negLogins > 0) {
    addIssue({
      collection: "User",
      issue: "Negative loginCount",
      count: negLogins,
      severity: "error",
      fixable: FIX_MODE,
    });
    if (FIX_MODE) {
      const res = await User.updateMany(
        { loginCount: { $lt: 0 } },
        { $set: { loginCount: 0 } }
      );
      issues[issues.length - 1].fixed = res.modifiedCount;
    }
  }
}

async function auditListings() {
  await auditCollection(
    "Listing",
    Listing,
    ["title", "description", "category", "categorySlug", "seller.id", "seller.name", "seller.phone"],
    ["subcategory"]
  );

  // Negative prices
  const negPrices = await Listing.countDocuments({ price: { $lt: 0 } });
  if (negPrices > 0) {
    addIssue({
      collection: "Listing",
      issue: "Negative price values",
      count: negPrices,
      severity: "error",
      fixable: FIX_MODE,
    });
    if (FIX_MODE) {
      const res = await Listing.updateMany(
        { price: { $lt: 0 } },
        { $set: { price: 0 } }
      );
      issues[issues.length - 1].fixed = res.modifiedCount;
    }
  }

  // Orphaned listings (seller no longer exists)
  const sellerIds = await Listing.distinct("seller.id");
  const existingUsers = await User.find({ _id: { $in: sellerIds.filter(isValidId) } })
    .select("_id")
    .lean();
  const existingSet = new Set(existingUsers.map((u: any) => u._id.toString()));
  const orphanedCount = sellerIds.filter(
    (id: string) => isValidId(id) && !existingSet.has(id) && id !== "[deleted]"
  ).length;
  if (orphanedCount > 0) {
    addIssue({
      collection: "Listing",
      issue: "Listings with non-existent seller (orphaned)",
      count: orphanedCount,
      severity: "warning",
      fixable: false,
    });
  }

  // Future createdAt
  const futureListings = await Listing.countDocuments({
    createdAt: { $gt: new Date() },
  });
  if (futureListings > 0) {
    addIssue({
      collection: "Listing",
      issue: "createdAt is in the future",
      count: futureListings,
      severity: "error",
      fixable: false,
    });
  }

  // Invalid pincode format
  const badPincodes = await Listing.countDocuments({
    "location.pincode": { $exists: true, $not: /^\d{6}$/ },
  });
  if (badPincodes > 0) {
    addIssue({
      collection: "Listing",
      issue: "Invalid pincode format (not 6 digits)",
      count: badPincodes,
      severity: "warning",
      fixable: false,
    });
  }
}

async function auditConversations() {
  await auditCollection(
    "Conversation",
    Conversation,
    ["listingId", "listingTitle"],
    []
  );

  // Conversations with no participants
  const emptyParticipants = await Conversation.countDocuments({
    $or: [{ participants: { $size: 0 } }, { participants: { $exists: false } }],
  });
  if (emptyParticipants > 0) {
    addIssue({
      collection: "Conversation",
      issue: "Conversations with no participants",
      count: emptyParticipants,
      severity: "error",
      fixable: false,
    });
  }

  // Conversations with no messages
  const emptyConvos = await Conversation.countDocuments({
    $or: [{ messages: { $size: 0 } }, { messages: { $exists: false } }],
  });
  if (emptyConvos > 0) {
    addIssue({
      collection: "Conversation",
      issue: "Conversations with no messages",
      count: emptyConvos,
      severity: "info",
      fixable: FIX_MODE,
    });
    if (FIX_MODE) {
      const res = await Conversation.deleteMany({
        $or: [{ messages: { $size: 0 } }, { messages: { $exists: false } }],
      });
      issues[issues.length - 1].fixed = res.deletedCount;
    }
  }
}

async function auditNotifications() {
  await auditCollection("Notification", Notification, ["userId", "type", "message"], []);

  // Orphaned notifications
  const notifUserIds = await Notification.distinct("userId");
  const existingUsers = await User.find({
    _id: { $in: notifUserIds.filter(isValidId) },
  })
    .select("_id")
    .lean();
  const existingSet = new Set(existingUsers.map((u: any) => u._id.toString()));
  const orphaned = notifUserIds.filter(
    (id: string) => isValidId(id) && !existingSet.has(id) && id !== "[deleted]"
  );
  if (orphaned.length > 0) {
    const orphanCount = await Notification.countDocuments({
      userId: { $in: orphaned },
    });
    addIssue({
      collection: "Notification",
      issue: "Notifications for non-existent users",
      count: orphanCount,
      severity: "warning",
      fixable: FIX_MODE,
    });
    if (FIX_MODE) {
      const res = await Notification.deleteMany({
        userId: { $in: orphaned },
      });
      issues[issues.length - 1].fixed = res.deletedCount;
    }
  }
}

async function auditSessions() {
  await auditCollection("Session", Session, ["sessionId", "visitorId"], []);

  // Future startedAt
  const futureSessions = await Session.countDocuments({
    startedAt: { $gt: new Date() },
  });
  if (futureSessions > 0) {
    addIssue({
      collection: "Session",
      issue: "startedAt is in the future",
      count: futureSessions,
      severity: "error",
      fixable: false,
    });
  }

  // Negative duration
  const negDurations = await Session.countDocuments({
    durationSeconds: { $lt: 0 },
  });
  if (negDurations > 0) {
    addIssue({
      collection: "Session",
      issue: "Negative durationSeconds",
      count: negDurations,
      severity: "error",
      fixable: FIX_MODE,
    });
    if (FIX_MODE) {
      const res = await Session.updateMany(
        { durationSeconds: { $lt: 0 } },
        { $set: { durationSeconds: 0 } }
      );
      issues[issues.length - 1].fixed = res.modifiedCount;
    }
  }

  // Duplicate sessionIds
  const dupSessions = await Session.aggregate([
    { $group: { _id: "$sessionId", count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
  ]);
  if (dupSessions.length > 0) {
    const totalDups = dupSessions.reduce((sum: number, d: any) => sum + d.count, 0);
    addIssue({
      collection: "Session",
      issue: "Duplicate sessionId values",
      count: totalDups,
      severity: "error",
      fixable: false,
    });
  }
}

async function auditDeviceLogs() {
  await auditCollection("DeviceLog", DeviceLog, ["userId", "action", "ipAddress", "userAgent"], []);

  // Invalid IP addresses
  const logs = await DeviceLog.find().select("ipAddress").lean();
  const invalidIps = logs.filter(
    (l: any) => l.ipAddress && !IP_REGEX.test(l.ipAddress) && l.ipAddress !== "unknown"
  );
  if (invalidIps.length > 0) {
    addIssue({
      collection: "DeviceLog",
      issue: "Invalid IP address format",
      count: invalidIps.length,
      severity: "warning",
      fixable: false,
    });
  }
}

async function auditAnalyticsEvents() {
  await auditCollection(
    "AnalyticsEvent",
    AnalyticsEvent,
    ["eventType", "eventCategory", "visitorId", "sessionId"],
    []
  );

  // Future timestamps
  const futureEvents = await AnalyticsEvent.countDocuments({
    timestamp: { $gt: new Date() },
  });
  if (futureEvents > 0) {
    addIssue({
      collection: "AnalyticsEvent",
      issue: "timestamp is in the future",
      count: futureEvents,
      severity: "warning",
      fixable: FIX_MODE,
    });
    if (FIX_MODE) {
      const res = await AnalyticsEvent.updateMany(
        { timestamp: { $gt: new Date() } },
        { $set: { timestamp: new Date() } }
      );
      issues[issues.length - 1].fixed = res.modifiedCount;
    }
  }
}

async function auditVisitors() {
  await auditCollection("Visitor", Visitor, ["visitorId"], []);

  // Duplicate visitorIds
  const dupVisitors = await Visitor.aggregate([
    { $group: { _id: "$visitorId", count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
  ]);
  if (dupVisitors.length > 0) {
    const totalDups = dupVisitors.reduce((sum: number, d: any) => sum + d.count, 0);
    addIssue({
      collection: "Visitor",
      issue: "Duplicate visitorId values",
      count: totalDups,
      severity: "error",
      fixable: false,
    });
  }

  // Negative aggregate stats
  const negStats = await Visitor.countDocuments({
    $or: [
      { totalSessions: { $lt: 0 } },
      { totalPageViews: { $lt: 0 } },
      { totalEvents: { $lt: 0 } },
    ],
  });
  if (negStats > 0) {
    addIssue({
      collection: "Visitor",
      issue: "Negative aggregate stats (totalSessions/PageViews/Events)",
      count: negStats,
      severity: "error",
      fixable: FIX_MODE,
    });
    if (FIX_MODE) {
      await Visitor.updateMany(
        { totalSessions: { $lt: 0 } },
        { $set: { totalSessions: 0 } }
      );
      await Visitor.updateMany(
        { totalPageViews: { $lt: 0 } },
        { $set: { totalPageViews: 0 } }
      );
      await Visitor.updateMany(
        { totalEvents: { $lt: 0 } },
        { $set: { totalEvents: 0 } }
      );
      issues[issues.length - 1].fixed = negStats;
    }
  }
}

async function auditReports() {
  await auditCollection(
    "Report",
    Report,
    ["listingId", "listingTitle", "reporterId", "reporterName", "reason"],
    []
  );
}

async function auditSupportTickets() {
  await auditCollection(
    "SupportTicket",
    SupportTicket,
    ["userId", "userName", "subject", "message"],
    []
  );
}

async function auditRemainingCollections() {
  // Quick counts for remaining collections
  const activityCount = await ActivityLog.countDocuments();
  addIssue({ collection: "ActivityLog", issue: "Total documents", count: activityCount, severity: "info", fixable: false });

  const segmentCount = await UserSegment.countDocuments();
  addIssue({ collection: "UserSegment", issue: "Total documents", count: segmentCount, severity: "info", fixable: false });

  const dailyCount = await DailyStats.countDocuments();
  addIssue({ collection: "DailyStats", issue: "Total documents", count: dailyCount, severity: "info", fixable: false });

  const hourlyCount = await HourlyStats.countDocuments();
  addIssue({ collection: "HourlyStats", issue: "Total documents", count: hourlyCount, severity: "info", fixable: false });

  const voiceCount = await VoiceSearchLog.countDocuments();
  addIssue({ collection: "VoiceSearchLog", issue: "Total documents", count: voiceCount, severity: "info", fixable: false });
}

// ── Helpers ──────────────────────────────────────────────────
function isValidId(id: string): boolean {
  return (
    mongoose.Types.ObjectId.isValid(id) &&
    new mongoose.Types.ObjectId(id).toString() === id
  );
}

// ── Report Printer ──────────────────────────────────────────
function printReport() {
  console.log("\n");
  console.log("=".repeat(100));
  console.log("  DATA INTEGRITY AUDIT REPORT");
  console.log(`  Generated: ${new Date().toISOString()}`);
  console.log(`  Fix mode: ${FIX_MODE ? "ENABLED" : "disabled (use --fix to auto-fix)"}`);
  console.log("=".repeat(100));

  // Group by collection
  const byCollection = new Map<string, AuditIssue[]>();
  for (const issue of issues) {
    const arr = byCollection.get(issue.collection) || [];
    arr.push(issue);
    byCollection.set(issue.collection, arr);
  }

  for (const [collection, collIssues] of Array.from(byCollection.entries())) {
    console.log(`\n  ${collection}`);
    console.log("  " + "-".repeat(96));

    for (const issue of collIssues) {
      const severityIcon =
        issue.severity === "error"
          ? "ERR"
          : issue.severity === "warning"
          ? "WRN"
          : "INF";

      const fixedStr =
        issue.fixed !== undefined ? `  (FIXED: ${issue.fixed})` : "";
      const fixableStr =
        issue.fixable && issue.fixed === undefined ? " [fixable]" : "";

      const countStr = String(issue.count).padStart(8);
      console.log(
        `  [${severityIcon}] ${countStr}  ${issue.issue}${fixableStr}${fixedStr}`
      );
    }
  }

  // Summary
  const errorCount = issues.filter((i) => i.severity === "error" && i.count > 0 && i.issue !== "Total documents").length;
  const warnCount = issues.filter((i) => i.severity === "warning" && i.count > 0).length;
  const fixedCount = issues.filter((i) => i.fixed !== undefined && i.fixed > 0).length;

  console.log("\n" + "=".repeat(100));
  console.log(`  Summary: ${errorCount} errors, ${warnCount} warnings${fixedCount > 0 ? `, ${fixedCount} issues fixed` : ""}`);
  console.log("=".repeat(100));
  console.log("");
}

// ── Main ────────────────────────────────────────────────────
async function main() {
  if (FIX_MODE) {
    log("WARNING: Fix mode is ENABLED. Issues will be auto-corrected where possible.");
  }

  await connect();

  try {
    await auditUsers();
    await auditListings();
    await auditConversations();
    await auditNotifications();
    await auditSessions();
    await auditDeviceLogs();
    await auditAnalyticsEvents();
    await auditVisitors();
    await auditReports();
    await auditSupportTickets();
    await auditRemainingCollections();

    printReport();
  } catch (error) {
    console.error("Audit failed:", error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

main();
