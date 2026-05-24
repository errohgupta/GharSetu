"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, Mail, Lock, User as UserIcon, Phone, ArrowRight, ArrowLeft } from "lucide-react";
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

const PASSWORD_RULES = [
  { label: "At least 8 characters", test: (v: string) => v.length >= 8 },
  { label: "One uppercase letter", test: (v: string) => /[A-Z]/.test(v) },
  { label: "One lowercase letter", test: (v: string) => /[a-z]/.test(v) },
  { label: "One number", test: (v: string) => /\d/.test(v) },
  { label: "One special character", test: (v: string) => /[^A-Za-z0-9]/.test(v) },
];

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#faf7f2] dark:bg-[#0d0a06]"><div className="text-body-sm text-slate-500">Loading...</div></div>}>
      <SignupContent />
    </Suspense>
  );
}

function SignupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl");
  const { user, signup, language } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (user) {
      router.replace(getSafeCallbackUrl(callbackUrl, '', '/'));
    }
  }, [user, router, callbackUrl]);

  const validate = (): boolean => {
    const errors: Record<string, string> = {};

    if (!name.trim()) errors.name = "Full name is required";
    if (!email.trim()) {
      errors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Please enter a valid email address";
    }
    if (!phone.trim()) errors.phone = "Phone number is required";
    if (!password) {
      errors.password = "Password is required";
    } else {
      const failed = PASSWORD_RULES.filter((r) => !r.test(password));
      if (failed.length > 0) {
        errors.password = "Password does not meet all requirements";
      }
    }
    if (password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!validate()) return;

    setLoading(true);
    try {
      const result = await signup({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });
      if (!result.success) {
        setError(result.error || "Signup failed. Please try again.");
      } else {
        // Log successful registration (fire-and-forget)
        collectDeviceInfo().then(info => logDeviceAction("register", info)).catch((err) => console.error("[GharSetu] Device log failed:", err?.message));
        // Hard redirect — router.refresh() doesn't update useSession state
        const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
        window.location.href = `${basePath}/`;
        return; // don't setLoading(false) — page is navigating away
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const passedRules = PASSWORD_RULES.filter((r) => r.test(password)).length;
  const strengthPercent = password.length > 0 ? (passedRules / PASSWORD_RULES.length) * 100 : 0;
  const strengthColor =
    strengthPercent >= 80 ? "bg-emerald-500" : strengthPercent >= 40 ? "bg-warm-500" : "bg-rose-500";

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Brand */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-gradient-to-br from-navy-900 via-navy-800 to-navy-950 overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-accent-500/5" />
        <div className="absolute bottom-20 -right-20 w-80 h-80 rounded-full bg-accent-500/5" />
        <div className="absolute top-1/2 left-1/3 w-40 h-40 rounded-full bg-warm-500/10" />

        <div className="relative z-10 flex flex-col justify-center px-12 xl:px-16">
          <Logo size="lg" showText inverted />
          <h2 className="mt-8 text-display-sm text-white leading-tight">
            {language === "hi"
              ? "आज ही GharSetu से जुड़ें"
              : "Join GharSetu Today"}
          </h2>
          <p className="mt-4 text-body-lg text-white/60 max-w-md leading-relaxed">
            {language === "hi"
              ? "मुफ्त में अकाउंट बनाएं और लाखों खरीदारों और विक्रेताओं से जुड़ें।"
              : "Create your free account and connect with millions of buyers and sellers across India."}
          </p>

          <div className="mt-10 space-y-4">
            {[
              language === "hi" ? "सत्यापित प्रोफाइल और सुरक्षित लेन-देन" : "Verified profiles and secure transactions",
              language === "hi" ? "मुफ्त विज्ञापन पोस्ट करें" : "Post free ads with ease",
              language === "hi" ? "सीधे खरीदारों से बात करें" : "Chat directly with buyers",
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
      <div className="flex-1 flex items-center justify-center px-4 sm:px-8 py-6 sm:py-12 bg-[#faf7f2] dark:bg-[#0d0a06] overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md"
        >
          <div className="mb-4 sm:mb-6">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-body-sm text-navy-600 dark:text-accent-400 hover:underline mb-3"
            >
              <ArrowLeft className="w-4 h-4" />
              {language === "hi" ? "होम पर वापस जाएं" : "Back to Home"}
            </Link>
            <div className="lg:hidden flex justify-center">
              <Logo size="lg" showText />
            </div>
          </div>

          <div className="card p-5 sm:p-8 shadow-elevated">
            <div className="text-center mb-5 sm:mb-8">
              <h1 className="text-h1 text-navy-900 dark:text-white">
                {t("auth.signupTitle", language)}
              </h1>
              <p className="mt-1.5 text-body-sm text-slate-500 dark:text-slate-400">
                {t("auth.signupSubtitle", language)}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
              <Input
                label={t("auth.name", language)}
                type="text"
                placeholder="Rahul Sharma"
                value={name}
                onChange={(e) => { setName(e.target.value); setFieldErrors((p) => ({ ...p, name: "" })); }}
                icon={<UserIcon />}
                error={fieldErrors.name}
                autoComplete="name"
                required
              />

              <Input
                label={t("auth.email", language)}
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setFieldErrors((p) => ({ ...p, email: "" })); }}
                icon={<Mail />}
                error={fieldErrors.email}
                autoComplete="email"
                required
              />

              <Input
                label={t("auth.phone", language)}
                type="tel"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => { setPhone(e.target.value); setFieldErrors((p) => ({ ...p, phone: "" })); }}
                icon={<Phone />}
                error={fieldErrors.phone}
                autoComplete="tel"
                required
              />

              {/* Password with strength bar */}
              <div>
                <Input
                  label={t("auth.password", language)}
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a strong password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setFieldErrors((p) => ({ ...p, password: "" })); }}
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
                  error={fieldErrors.password}
                  autoComplete="new-password"
                  required
                />

                {/* Strength bar */}
                {password.length > 0 && (
                  <div className="mt-2">
                    <div className="h-1 w-full bg-slate-200 dark:bg-navy-800 rounded-full overflow-hidden">
                      <motion.div
                        className={cn("h-full rounded-full transition-colors", strengthColor)}
                        initial={{ width: 0 }}
                        animate={{ width: `${strengthPercent}%` }}
                        transition={{ duration: 0.3 }}
                      />
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1">
                      {PASSWORD_RULES.map((rule) => {
                        const passed = rule.test(password);
                        return (
                          <p
                            key={rule.label}
                            className={cn(
                              "text-micro transition-colors",
                              passed
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-slate-400 dark:text-slate-500"
                            )}
                          >
                            {passed ? "✓" : "•"} {rule.label}
                          </p>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <Input
                label={language === "hi" ? "पासवर्ड की पुष्टि करें" : "Confirm Password"}
                type={showConfirm ? "text" : "password"}
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => { setConfirmPassword(e.target.value); setFieldErrors((p) => ({ ...p, confirmPassword: "" })); }}
                icon={<Lock />}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="text-navy-400 hover:text-navy-600 dark:text-navy-500 dark:hover:text-navy-300 transition-colors"
                    aria-label={showConfirm ? "Hide password" : "Show password"}
                  >
                    {showConfirm ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                  </button>
                }
                error={fieldErrors.confirmPassword}
                success={confirmPassword.length > 0 && password === confirmPassword ? "Passwords match" : undefined}
                autoComplete="new-password"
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
                  : (language === "hi" ? "खाता बनाएं" : "Sign Up")}
              </Button>
            </form>

            <p className="mt-6 text-center text-body-sm text-slate-500 dark:text-slate-400">
              {t("auth.hasAccount", language)}{" "}
              <Link
                href="/login"
                className="font-semibold text-accent-600 dark:text-accent-400 hover:text-accent-700 dark:hover:text-accent-300 transition-colors"
              >
                {t("nav.login", language)}
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
