import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { sanitizeLine, sanitizeEmail, sanitizePhone } from "@/lib/sanitize";
import { validateName, validateEmail, validatePassword, validatePhone } from "@/lib/validate";
import { ok, created, fail, conflict, rateLimited, serverError } from "@/lib/api-response";
import { resolveIdentity } from "@/lib/identity-resolution";
import { logger } from "@/lib/logger";

const RL_CONFIG = { id: "auth-register", limit: 5, windowSeconds: 300 }; // 5 per 5 min

export async function POST(req: NextRequest) {
  try {
    // Rate limit by IP (H3: trust x-real-ip from Nginx, take last IP from forwarded)
    const ip = req.headers.get("x-real-ip")
      || req.headers.get("x-forwarded-for")?.split(",").pop()?.trim()
      || "unknown";
    const rl = rateLimit(RL_CONFIG, ip);
    if (!rl.allowed) return rateLimited(rateLimitHeaders(rl));

    const body = await req.json().catch(() => null);
    if (!body) return fail("Invalid request body");

    const name = sanitizeLine(String(body.name || ""));
    const email = sanitizeEmail(String(body.email || ""));
    const phone = sanitizePhone(String(body.phone || ""));
    const password = String(body.password || "");

    // Validate
    const nameErr = validateName(name);
    if (nameErr) return fail(nameErr);
    const emailErr = validateEmail(email);
    if (emailErr) return fail(emailErr);
    const phoneErr = validatePhone(phone);
    if (phoneErr) return fail(phoneErr);
    const passErr = validatePassword(password);
    if (passErr) return fail(passErr);

    await connectDB();

    const existing = await User.findOne({ email }).lean();
    if (existing) return conflict("Email already exists");

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name,
      email,
      phone,
      password: hashedPassword,
      role: "user",
      language: "en",
      isVerified: false,
    });

    // Trigger identity resolution if visitorId was provided
    const visitorId = body.visitorId;
    if (visitorId && typeof visitorId === "string") {
      resolveIdentity({
        userId: user._id.toString(),
        currentVisitorId: visitorId,
        deviceFingerprint: body.deviceFingerprint || undefined,
        ipAddress: ip !== "unknown" ? ip : undefined,
        email,
        phone,
      }).catch((err) =>
        logger.error(
          `[Register] Identity resolution failed for user ${user._id}: ${err instanceof Error ? err.message : String(err)}`
        )
      );
    }

    return created(
      {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        language: user.language,
        isVerified: user.isVerified,
        createdAt: user.createdAt.toISOString(),
      },
      rateLimitHeaders(rl)
    );
  } catch (error) {
    return serverError(error, "POST /api/auth/register");
  }
}
