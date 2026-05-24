import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: "admin" | "user";
      phone: string;
      language: "en" | "hi";
      isVerified: boolean;
      avatar?: string;
    } & DefaultSession["user"];
  }

  interface User {
    role: "admin" | "user";
    phone: string;
    language: "en" | "hi";
    isVerified: boolean;
    avatar?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: "admin" | "user";
    phone: string;
    language: "en" | "hi";
    isVerified: boolean;
    avatar?: string;
  }
}
