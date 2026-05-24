"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, Mail, Lock, ArrowRight, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import { t } from "@/lib/translations";
import { getSafeCallbackUrl } from "@/lib/validate-redirect";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Logo from "@/components/ui/Logo";
import { shake } from "@/lib/motion";
import { logDeviceAction } from "@/lib/api-client";
import { collectDeviceInfo } from "@/lib/device-collector";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#faf7f2] dark:bg-[#0d0a06]"><div className="text-body-sm text-slate-500">Loading...</div></div>}>
      <LoginContent />
    </Suspense>
  );
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl");
  const { user, login, language } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) {
      const dest = getSafeCallbackUrl(callbackUrl, '', user.role === "admin" ? "/admin" : "/");
      router.replace(dest);
    }
  }, [user, router, callbackUrl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Please fill in all fields");
      return;
    }

    setLoading(true);
    try {
      const result = await login(email.trim(), password);
      if (!result.success) {
        setError(result.error || "Invalid email or password");
        // Log failed login attempt
        collectDeviceInfo().then(info => logDeviceAction("login_failed", info, { userId: email.trim() })).catch((err) => console.error("[GharSetu] Device log failed:", err?.message));
      } else {
        // Log successful login (fire-and-forget)
        collectDeviceInfo().then(info => logDeviceAction("login", info)).catch((err) => console.error("[GharSetu] Device log failed:", err?.message));
        // Hard redirect — router.refresh() doesn't update useSession state
        // Fetch session to get actual role (user state is stale at this point)
        const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
        let role = "user";
        try {
          const sessionRes = await fetch(`${basePath}/api/auth/session`);
          if (sessionRes.ok) {
            const sess = await sessionRes.json();
            role = sess?.user?.role || "user";
          }
        } catch {}
        const dest = getSafeCallbackUrl(callbackUrl, '', role === "admin" ? "/admin" : "/");
        window.location.href = `${basePath}${dest}`;
        return; // don't setLoading(false) — page is navigating away
      }
    } catch (err: any) {
      setError(err?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Brand */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-gradient-to-br from-navy-900 via-navy-800 to-navy-950 overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-accent-500/5" />
        <div className="absolute bottom-20 -right-20 w-80 h-80 rounded-full bg-accent-500/5" />
        <div className="absolute top-1/3 left-1/4 w-40 h-40 rounded-full bg-warm-500/10" />

        <div className="relative z-10 flex flex-col justify-center px-12 xl:px-16">
          <Logo size="lg" showText inverted />
          <h2 className="mt-8 text-display-sm text-white leading-tight">
            {language === "hi"
              ? "भारत का विश्वसनीय क्लासिफाइड मार्केटप्लेस"
              : "India's Trusted Classifieds Marketplace"}
          </h2>
          <p className="mt-4 text-body-lg text-white/60 max-w-md leading-relaxed">
            {language === "hi"
              ? "सत्यापित संपत्तियों से लेकर जाँची गई गाड़ियों तक - विश्वसनीय खरीदारों और विक्रेताओं से जुड़ें।"
              : "From verified properties to inspected vehicles - connect with trusted buyers and sellers across India."}
          </p>

          <div className="mt-10 space-y-4">
            {[
              language === "hi" ? "सत्यापित प्रोफाइल और सुरक्षित लेन-देन" : "Verified profiles & secure transactions",
              language === "hi" ? "मुफ्त विज्ञापन पोस्ट करें" : "Post free ads across India",
              language === "hi" ? "लाखों खरीदारों और विक्रेताओं से जुड़ें" : "Connect with millions of buyers & sellers",
            ].map((point) => (
              <div key={point} className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-warm-500/20 flex items-center justify-center shrink-0">
                  <div className="w-2 h-2 rounded-full bg-warm-400" />
                </div>
                <p className="text-body-sm text-white/70">{point}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="flex-1 flex items-center justify-center px-4 sm:px-8 py-12 bg-[#faf7f2] dark:bg-[#0d0a06]">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md"
        >
          {/* Back to home + Logo (mobile) */}
          <div className="mb-6">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-body-sm text-navy-600 dark:text-accent-400 hover:underline mb-4"
            >
              <ArrowLeft className="w-4 h-4" />
              {language === "hi" ? "होम पर वापस जाएं" : "Back to Home"}
            </Link>
            <div className="lg:hidden flex justify-center">
              <Logo size="lg" showText />
            </div>
          </div>

          <div className="card p-8 shadow-elevated">
            <div className="text-center mb-8">
              <h1 className="text-h1 text-navy-900 dark:text-white">
                {t("auth.loginTitle", language)}
              </h1>
              <p className="mt-2 text-body-sm text-slate-500 dark:text-slate-400">
                {t("auth.loginSubtitle", language)}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <Input
                label={t("auth.email", language)}
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                icon={<Mail />}
                autoComplete="email"
                required
              />

              <Input
                label={t("auth.password", language)}
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                icon={<Lock />}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-navy-400 hover:text-navy-600 dark:text-navy-500 dark:hover:text-navy-300 transition-colors"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                  </button>
                }
                autoComplete="current-password"
                required
              />

              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0, ...shake }}
                    exit={{ opacity: 0, y: -8 }}
                    className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 px-4 py-3"
                  >
                    <p className="text-body-sm text-rose-600 dark:text-rose-400">{error}</p>
                  </motion.div>
                )}
              </AnimatePresence>

              <Button
                type="submit"
                fullWidth
                size="lg"
                loading={loading}
                iconRight={!loading ? <ArrowRight className="w-4 h-4" /> : undefined}
                className="mt-2"
              >
                {loading
                  ? t("common.loading", language)
                  : t("nav.login", language)}
              </Button>
            </form>

            <p className="mt-6 text-center text-body-sm text-slate-500 dark:text-slate-400">
              {t("auth.noAccount", language)}{" "}
              <Link
                href="/signup"
                className="font-semibold text-accent-600 dark:text-accent-400 hover:text-accent-700 dark:hover:text-accent-300 transition-colors"
              >
                {t("nav.signup", language)}
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
