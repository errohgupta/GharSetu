import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { connectDB } from "./db";
import { User } from "@/models/User";

export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        await connectDB();

        const user = await User.findOne({
          email: (credentials.email as string).toLowerCase(),
        }).select("+password");

        if (!user) {
          // Timing-safe: run bcrypt even when user not found to prevent email enumeration
          await bcrypt.compare(credentials.password as string, "$2a$12$000000000000000000000uGByljMSjqZhCQIxPjFMlJlLOjhFhmq");
          return null;
        }

        const isValid = await bcrypt.compare(
          credentials.password as string,
          user.password
        );

        if (!isValid) return null;

        // Blocked users cannot log in
        if (user.isBlocked) return null;

        // Update login metadata (fire-and-forget)
        User.findByIdAndUpdate(user._id, {
          $set: { lastLoginAt: new Date() },
          $inc: { loginCount: 1 },
        }).catch((err) => console.error("[GharSetu] Login metadata update failed:", err.message));

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          language: user.language,
          isVerified: user.isVerified,
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async redirect({ url, baseUrl }) {
      const basePath = process.env.BASE_PATH || "";
      if (!basePath) return url;

      // Relative URL — prepend basePath if not already present
      if (url.startsWith("/")) {
        return url.startsWith(basePath)
          ? `${baseUrl}${url}`
          : `${baseUrl}${basePath}${url}`;
      }

      // Same-origin URL — ensure basePath is in the path
      if (url.startsWith(baseUrl)) {
        const path = url.slice(baseUrl.length) || "/";
        if (!path.startsWith(basePath)) {
          return `${baseUrl}${basePath}${path}`;
        }
      }

      return url;
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id!;
        token.role = (user as any).role;
        token.phone = (user as any).phone;
        token.language = (user as any).language;
        token.isVerified = (user as any).isVerified;
        token.lastUserCheck = Date.now();
      }
      // Allow updating session from client — validate against DB
      if (trigger === "update" && session) {
        try {
          await connectDB();
          const dbUser = await User.findById(token.id).select("name phone language").lean() as any;
          if (dbUser) {
            token.name = dbUser.name;
            token.phone = dbUser.phone;
            token.language = dbUser.language;
          }
        } catch {
          // If DB is unavailable, keep existing token values
        }
      }
      // H4: Periodically verify user still exists and isn't blocked (every 5 min)
      if (trigger !== "signIn" && token.id) {
        const lastCheck = (token.lastUserCheck as number) || 0;
        const now = Date.now();
        if (now - lastCheck > 5 * 60 * 1000) {
          try {
            await connectDB();
            const dbUser = await User.findById(token.id).select("isBlocked role name").lean() as any;
            if (!dbUser || dbUser.isBlocked) {
              return null as any; // Force re-login
            }
            token.role = dbUser.role;
            token.name = dbUser.name;
            token.lastUserCheck = now;
          } catch {
            // If DB is down, allow existing token to continue briefly
          }
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        (session.user as any).role = token.role;
        (session.user as any).phone = token.phone;
        (session.user as any).language = token.language;
        (session.user as any).isVerified = token.isVerified;
      }
      return session;
    },
  },
});
