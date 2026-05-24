import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Notification } from "@/models/Notification";
import { auth } from "@/lib/auth";
import { ok, unauthorized, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    await connectDB();

    const notifications = await Notification.find({ userId: session.user.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const serialized = notifications.map((n: any) => ({
      id: n._id.toString(),
      userId: n.userId,
      type: n.type,
      message: n.message,
      read: n.read,
      createdAt: n.createdAt?.toISOString?.() || n.createdAt,
    }));

    return ok(serialized);
  } catch (error) {
    return serverError(error, "GET /api/notifications");
  }
}
