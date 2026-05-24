/**
 * Next.js instrumentation — runs once when the server starts.
 * Pre-connects to MongoDB so the first user request doesn't pay cold-start cost.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { connectDB } = await import("@/lib/db");
    try {
      await connectDB();
      console.log("[GharSetu] DB pre-connected on server start");
    } catch (err: any) {
      console.error("[GharSetu] DB pre-connect failed:", err.message);
    }
  }
}
