import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api-middleware";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { Listing } from "@/models/Listing";
import { ActivityLog } from "@/models/ActivityLog";
import { Session } from "@/models/Session";
import { ok, fail, notFound, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    const { id } = await params;
    const body = await req.json();
    const { action, reason, expiryDate, tag, note } = body;
    const adminName = (session.user as any).name || "Admin";

    await connectDB();

    const user = await User.findById(id);
    if (!user) {
      return notFound("User not found");
    }

    switch (action) {
      case "suspend": {
        await User.findByIdAndUpdate(id, {
          isBlocked: true,
          blockedAt: new Date(),
          blockedReason: reason || "Suspended by admin",
        });
        // Deactivate all active listings
        await Listing.updateMany(
          { "seller.id": id, status: "active" },
          {
            $set: { status: "pending" },
            $push: {
              statusHistory: {
                status: "pending",
                changedBy: adminName,
                changedAt: new Date(),
                reason: "User suspended",
              },
            },
          }
        );
        await ActivityLog.create({
          action: "suspend",
          entity: "user",
          entityName: user.name,
          details: `Suspended user. Reason: ${reason || "N/A"}${expiryDate ? `. Expires: ${expiryDate}` : ""}`,
          performedBy: adminName,
        });
        return ok({ message: "User suspended" });
      }

      case "ban": {
        await User.findByIdAndUpdate(id, {
          isBlocked: true,
          blockedAt: new Date(),
          blockedReason: reason || "Permanently banned by admin",
        });
        // Deactivate all listings
        await Listing.updateMany(
          { "seller.id": id, status: { $in: ["active", "pending"] } },
          {
            $set: { status: "rejected" },
            $push: {
              statusHistory: {
                status: "rejected",
                changedBy: adminName,
                changedAt: new Date(),
                reason: "User banned",
              },
            },
          }
        );
        await ActivityLog.create({
          action: "ban",
          entity: "user",
          entityName: user.name,
          details: `Permanently banned user. Reason: ${reason || "N/A"}`,
          performedBy: adminName,
        });
        return ok({ message: "User banned" });
      }

      case "unban": {
        await User.findByIdAndUpdate(id, {
          isBlocked: false,
          blockedAt: null,
          blockedReason: null,
        });
        await ActivityLog.create({
          action: "unban",
          entity: "user",
          entityName: user.name,
          details: "Unbanned/unsuspended user",
          performedBy: adminName,
        });
        return ok({ message: "User unbanned" });
      }

      case "verify": {
        await User.findByIdAndUpdate(id, {
          isVerified: true,
          verificationStatus: "approved",
        });
        await ActivityLog.create({
          action: "verify",
          entity: "user",
          entityName: user.name,
          details: "Manually verified user",
          performedBy: adminName,
        });
        return ok({ message: "User verified" });
      }

      case "forceLogout": {
        // Invalidate all active sessions
        await Session.updateMany(
          { userId: id, isActive: true },
          { $set: { isActive: false, endedAt: new Date() } }
        );
        await ActivityLog.create({
          action: "forceLogout",
          entity: "user",
          entityName: user.name,
          details: "Force logged out all sessions",
          performedBy: adminName,
        });
        return ok({ message: "All sessions invalidated" });
      }

      case "forcePasswordReset": {
        // Mark user for password reset on next login
        await User.findByIdAndUpdate(id, {
          $set: { forcePasswordReset: true },
        });
        await ActivityLog.create({
          action: "forcePasswordReset",
          entity: "user",
          entityName: user.name,
          details: "Forced password reset on next login",
          performedBy: adminName,
        });
        return ok({ message: "Password reset forced" });
      }

      case "tag": {
        if (!tag) {
          return fail("Tag is required");
        }
        await ActivityLog.create({
          action: "tag",
          entity: "user",
          entityName: user.name,
          details: `Tagged user as: ${tag}`,
          performedBy: adminName,
        });
        return ok({ message: `User tagged as ${tag}` });
      }

      case "addNote": {
        if (!note) {
          return fail("Note content is required");
        }
        await ActivityLog.create({
          action: "note",
          entity: "user",
          entityName: user.name,
          details: note,
          performedBy: adminName,
        });
        return ok({ message: "Note added" });
      }

      case "deleteNote": {
        const { noteId } = body;
        if (!noteId) {
          return fail("Note ID required");
        }
        await ActivityLog.findByIdAndDelete(noteId);
        return ok({ message: "Note deleted" });
      }

      case "deleteUser": {
        // Delete all user data
        await Promise.all([
          User.findByIdAndDelete(id),
          Listing.deleteMany({ "seller.id": id }),
        ]);
        await ActivityLog.create({
          action: "deleteUser",
          entity: "user",
          entityName: user.name,
          details: `Permanently deleted user and all associated data. Reason: ${reason || "N/A"}`,
          performedBy: adminName,
        });
        return ok({ message: "User and all data deleted" });
      }

      case "exportData": {
        // Return full user data as JSON
        const [userData, userListings] = await Promise.all([
          User.findById(id).select("-password").lean(),
          Listing.find({ "seller.id": id }).lean(),
        ]);
        return ok({
          user: userData,
          listings: userListings,
          exportedAt: new Date().toISOString(),
        });
      }

      default:
        return fail(`Unknown action: ${action}`);
    }
  } catch (error) {
    return serverError(error, "POST /api/admin/users/[id]/actions");
  }
}
