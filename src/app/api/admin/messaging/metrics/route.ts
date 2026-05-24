import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { Conversation } from "@/models/Conversation";
import { AnalyticsEvent } from "@/models/AnalyticsEvent";
import { requireAdmin } from "@/lib/api-middleware";
import { ok, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (session instanceof Response) return session;

    await connectDB();
    const url = req.nextUrl.searchParams;
    const days = parseInt(url.get("days") || "30", 10);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const conversations = await Conversation.find({
      lastMessageAt: { $gte: since },
    }).lean();

    // Calculate response times and rates
    let totalResponseTime = 0;
    let responseCount = 0;
    let conversationsWithReply = 0;
    let totalConversations = conversations.length;
    let conversationsWithDeal = 0;

    const sellerResponseTimes: Record<string, { total: number; count: number; name: string }> = {};

    for (const conv of conversations as any[]) {
      const messages = conv.messages || [];
      if (messages.length < 2) continue;

      const participants = conv.participants || [];
      const buyerId = participants[0];
      const sellerId = participants[1];
      const names = conv.participantNames || {};
      let sellerReplied = false;

      for (let i = 1; i < messages.length; i++) {
        const prev = messages[i - 1];
        const curr = messages[i];

        // Seller reply to buyer message
        if (prev.senderId === buyerId && curr.senderId === sellerId) {
          const responseTime =
            new Date(curr.createdAt).getTime() - new Date(prev.createdAt).getTime();
          if (responseTime > 0 && responseTime < 7 * 24 * 60 * 60 * 1000) {
            totalResponseTime += responseTime;
            responseCount++;
            sellerReplied = true;

            if (!sellerResponseTimes[sellerId]) {
              sellerResponseTimes[sellerId] = { total: 0, count: 0, name: names[sellerId] || sellerId };
            }
            sellerResponseTimes[sellerId].total += responseTime;
            sellerResponseTimes[sellerId].count++;
          }
        }
      }

      if (sellerReplied) conversationsWithReply++;

      // Check if conversation led to a deal (heuristic: messages > 5 and has "deal" related words)
      const allText = messages.map((m: any) => m.text?.toLowerCase() || "").join(" ");
      if (
        messages.length >= 5 &&
        (allText.includes("done") ||
          allText.includes("deal") ||
          allText.includes("sold") ||
          allText.includes("agreed") ||
          allText.includes("payment"))
      ) {
        conversationsWithDeal++;
      }
    }

    const avgResponseTimeMs = responseCount > 0 ? totalResponseTime / responseCount : 0;
    const responseRate = totalConversations > 0
      ? Math.round((conversationsWithReply / totalConversations) * 100)
      : 0;
    const completionRate = totalConversations > 0
      ? Math.round((conversationsWithDeal / totalConversations) * 100)
      : 0;

    // Top responders (fastest average response time)
    const topResponders = Object.entries(sellerResponseTimes)
      .map(([id, data]) => ({
        sellerId: id,
        sellerName: data.name,
        avgResponseTime: data.total / data.count,
        responseCount: data.count,
      }))
      .sort((a, b) => a.avgResponseTime - b.avgResponseTime)
      .slice(0, 10);

    // Messages per day trend
    const dailyMessages: Record<string, number> = {};
    const dailyActive: Record<string, Set<string>> = {};

    for (const conv of conversations as any[]) {
      for (const msg of conv.messages || []) {
        const d = new Date(msg.createdAt).toISOString().split("T")[0];
        dailyMessages[d] = (dailyMessages[d] || 0) + 1;
        if (!dailyActive[d]) dailyActive[d] = new Set();
        dailyActive[d].add((conv as any)._id.toString());
      }
    }

    const messagesPerDay = Object.entries(dailyMessages)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const activeConversationsPerDay = Object.entries(dailyActive)
      .map(([date, set]) => ({ date, count: set.size }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return ok({
      avgResponseTimeMs,
      avgResponseTimeFormatted: formatDuration(avgResponseTimeMs),
      responseRate,
      completionRate,
      totalConversations,
      conversationsWithReply,
      conversationsWithDeal,
      topResponders: topResponders.map((r) => ({
        ...r,
        avgResponseTimeFormatted: formatDuration(r.avgResponseTime),
      })),
      messagesPerDay,
      activeConversationsPerDay,
    });
  } catch (error) {
    return serverError(error, "GET /api/admin/messaging/metrics");
  }
}

function formatDuration(ms: number): string {
  if (ms === 0) return "N/A";
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 24) {
    const days = Math.floor(hours / 24);
    return `${days}d ${hours % 24}h`;
  }
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
