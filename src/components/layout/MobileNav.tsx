"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Home, Search, Plus, MessageCircle, User, Sparkles } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useUnread } from "@/lib/unread-context";
import { t } from "@/lib/translations";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { key: "nav.home", href: "/", icon: Home },
  { key: "nav.search", href: "/search", icon: Search },
  { key: "nav.postAd", href: "/post-ad", icon: Plus, isCenter: true },
  { key: "nav.messages", href: "/messages", icon: MessageCircle },
  { key: "nav.profile", href: "/profile", icon: User },
];

export default function MobileNav() {
  const pathname = usePathname();
  const { language } = useAuth();
  const { totalUnread } = useUnread();
  const [ctaVisible, setCtaVisible] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      setCtaVisible((e as CustomEvent).detail);
    };
    window.addEventListener("cta-post-visible", handler);
    return () => window.removeEventListener("cta-post-visible", handler);
  }, []);

  // Hide on admin, auth, and post pages
  const hiddenPaths = ["/admin", "/login", "/signup", "/post-ad"];
  if (hiddenPaths.some((p) => pathname.startsWith(p))) return null;

  return (
    <nav
      className={cn(
        "fixed bottom-0 left-0 right-0 z-40 md:hidden",
        "bg-white/90 dark:bg-[#0d0a06]/90 backdrop-blur-xl",
        "border-t border-slate-100 dark:border-[#2d2820]"
      )}
    >
      <div className="flex items-center justify-around h-16 px-2 pb-[env(safe-area-inset-bottom)]">
        {NAV_ITEMS.map(({ key, href, icon: Icon, isCenter }) => {
          const active = pathname === href;

          if (isCenter) {
            return (
              <Link
                key={href}
                href={href}
                className="relative -mt-4 flex items-center justify-center"
              >
                <motion.div
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className={cn(
                    "w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all duration-300",
                    ctaVisible
                      ? "bg-gradient-to-br from-[#d4a85c] to-[#c9954c] shadow-[0_4px_20px_rgba(201,149,76,0.4)] scale-110"
                      : "bg-[#c9954c] hover:bg-[#b8853f] shadow-[0_4px_16px_rgba(201,149,76,0.3)]"
                  )}
                >
                  {ctaVisible ? (
                    <Sparkles size={22} className="text-white animate-spin-slow" />
                  ) : (
                    <Icon size={24} className="text-white" strokeWidth={2.5} />
                  )}
                </motion.div>
                {ctaVisible && (
                  <motion.span
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="absolute -bottom-5 text-micro font-bold text-accent-600 dark:text-accent-400 whitespace-nowrap"
                  >
                    {language === "hi" ? "विज्ञापन दें" : "Post Ad"}
                  </motion.span>
                )}
              </Link>
            );
          }

          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "relative flex flex-col items-center justify-center gap-1 flex-1 py-2 transition-colors duration-200",
                active
                  ? "text-[#c9954c]"
                  : "text-slate-400 dark:text-slate-500"
              )}
            >
              <span className="relative">
                <Icon size={20} strokeWidth={active ? 2.5 : 1.8} />
                {key === "nav.messages" && totalUnread > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] flex items-center justify-center rounded-full bg-red-500 text-white text-[9px] font-bold leading-none px-1 ring-2 ring-white dark:ring-[#0d0a06]">
                    {totalUnread > 99 ? "99+" : totalUnread}
                  </span>
                )}
              </span>
              <span className="text-[10px] font-medium leading-none">
                {t(key, language)}
              </span>
              {active && (
                <motion.div
                  layoutId="mobile-nav-indicator"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-[#c9954c]"
                  transition={{ type: "spring", stiffness: 350, damping: 30 }}
                />
              )}
            </Link>
          );
        })}
      </div>

      {/* Safe area spacer */}
      <div className="h-[env(safe-area-inset-bottom)]" />
    </nav>
  );
}
