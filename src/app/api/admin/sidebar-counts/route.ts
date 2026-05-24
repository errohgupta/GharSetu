import { requireAdmin } from "@/lib/api-middleware";
import { connectDB } from "@/lib/db";
import { Listing } from "@/models/Listing";
import { User } from "@/models/User";
import { Report } from "@/models/Report";
import { SupportTicket } from "@/models/SupportTicket";
import { UserVerification } from "@/models/UserVerification";
import { AnalyticsEvent } from "@/models/AnalyticsEvent";
import { ok, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();

    const [
      pendingListings,
      reportedListings,
      flaggedUsers,
      pendingVerifications,
      openTickets,
      unresolvedErrors,
    ] = await Promise.all([
      Listing.countDocuments({ status: "pending" }).catch(() => 0),
      Report.countDocuments({ status: "pending" }).catch(() => 0),
      User.countDocuments({ isBlocked: true }).catch(() => 0),
      UserVerification.countDocuments({ status: "pending" }).catch(() => 0),
      SupportTicket.countDocuments({ status: "open" }).catch(() => 0),
      AnalyticsEvent.countDocuments({ type: "error", "data.resolved": { $ne: true } }).catch(() => 0),
    ]);

    return ok({
      pendingListings,
      reportedListings,
      flaggedMessages: 0,
      flaggedUsers,
      pendingVerifications,
      openTickets,
      unresolvedErrors,
    });
  } catch (error) {
    return serverError(error, "GET /api/admin/sidebar-counts");
  }
}
