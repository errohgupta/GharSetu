import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Notification } from "@/models/Notification";
import { auth } from "@/lib/auth";
import { ok, fail, unauthorized, forbidden, notFound, serverError } from "@/lib/api-response";
import { isValidObjectId } from "@/lib/validate-id";

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!isValidObjectId(params.id)) return fail("Invalid notification ID");

    const session = await auth();
    if (!session?.user) return unauthorized();

    await connectDB();

    const notification = await Notification.findById(params.id);
    if (!notification) return notFound("Notification not found");

    if (notification.userId !== session.user.id) return forbidden();

    notification.read = true;
    await notification.save();

    return ok({ success: true });
  } catch (error) {
    return serverError(error, "PUT /api/notifications/[id]");
  }
}
