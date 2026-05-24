/**
 * GET /api/analytics/identity?userId=xxx
 *
 * Returns the complete identity graph for a user.
 * Admin only.
 */

import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api-middleware";
import { getIdentityGraph } from "@/lib/identity-resolution";
import { ok, fail, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    // Auth check — admin only
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    const userId = req.nextUrl.searchParams.get("userId");
    if (!userId) return fail("userId query parameter is required");

    const graph = await getIdentityGraph(userId);

    return ok(graph);
  } catch (error) {
    return serverError(error, "GET /api/analytics/identity");
  }
}
