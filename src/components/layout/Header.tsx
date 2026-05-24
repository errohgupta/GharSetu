"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Menu,
  X,
  Sun,
  Moon,
  Bell,
  ChevronDown,
  User,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  MapPin,
  MessageCircle,
} from "lucide-react";
import Logo from "@/components/ui/Logo";
import Button from "@/components/ui/Button";
import { useAuth } from "@/lib/auth-context";
import { useUnread } from "@/lib/unread-context";
import { t } from "@/lib/translations";
import { cn } from "@/lib/utils";
import { ACTIVE_CITY, IS_SINGLE_CITY } from "@/lib/city-config";
import { getNotifications, markNotificationRead } from "@/lib/api-client";
import type { Notification } from "@/types";

const NAV_LINKS = [
  { key: "nav.home", href: "/" },
  { key: "nav.categories", href: "/categories" },
  { key: "nav.search", href: "/search" },
];

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, language, setLanguage, logout } = useAuth();
  const { totalUnread } = useUnread();

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // Scroll listener
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Initialize dark mode
  useEffect(() => {
    const stored = typeof window !== "undefined" ? localStorage.getItem("gharsetu-theme") : null;
    const isDark = stored === "dark" || (!stored && document.documentElement.classList.contains("dark"));
    setDarkMode(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  // Fetch notifications (pause when tab is hidden)
  useEffect(() => {
    if (!user) return;
    let intervalId: ReturnType<typeof setInterval>;

    const fetchAndPoll = () => {
      getNotifications().then(setNotifications);
      intervalId = setInterval(() => {
        getNotifications().then(setNotifications);
      }, 30_000);
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchAndPoll();
      } else {
        clearInterval(intervalId);
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    if (document.visibilityState === "visible") fetchAndPoll();

    return () => {
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [user]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Note: MobileNav message badge now uses UnreadContext directly

  const handleMarkRead = async (id: string) => {
    await markNotificationRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  const toggleDark = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("gharsetu-theme", next ? "dark" : "light");
  };

  const toggleLang = () => {
    setLanguage(language === "en" ? "hi" : "en");
  };

  const handleLogout = async () => {
    setDropdownOpen(false);
    setMobileOpen(false);
    await logout();
    router.push("/");
  };

  return (
    <>
      <header
        className={cn(
          "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
          scrolled
            ? "bg-[#faf7f2] dark:bg-[#0d0a06] shadow-sm border-b border-slate-200/60 dark:border-[#2d2820]"
            : "bg-[#faf7f2] dark:bg-[#0d0a06]"
        )}
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-12 items-center justify-between">
            {/* Left: Logo + city pill */}
            <div className="flex items-center gap-3 shrink-0">
              <Link href="/" className="transition-opacity hover:opacity-80">
                <Logo size="md" showText />
              </Link>
              {IS_SINGLE_CITY && (
                <div
                  title={`Currently available only in ${ACTIVE_CITY.name}, ${ACTIVE_CITY.state}`}
                  className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent-50 dark:bg-accent-500/10 border border-accent-200/60 dark:border-accent-500/20 cursor-default select-none"
                >
                  <MapPin className="w-3 h-3 text-accent-500 shrink-0" />
                  <span className="text-micro font-semibold text-accent-600 dark:text-accent-400 leading-none">
                    {ACTIVE_CITY.name}
                  </span>
                </div>
              )}
            </div>

            {/* Center: Nav links (desktop) */}
            <nav className="hidden md:flex items-center gap-1">
              {NAV_LINKS.map(({ key, href }) => {
                const active = pathname === href;
                return (
                  <Link
                    key={href}
                    href={href}
                    className={cn(
                      "relative px-4 py-2 rounded-xl text-body-sm font-medium transition-colors duration-200",
                      active
                        ? "text-accent-700 dark:text-accent-300"
                        : "text-navy-500 hover:text-navy-800 hover:bg-slate-50 dark:text-navy-400 dark:hover:text-white dark:hover:bg-navy-800/50"
                    )}
                  >
                    {t(key, language)}
                    {active && (
                      <motion.div
                        layoutId="nav-active"
                        className="absolute inset-0 rounded-xl bg-accent-50 dark:bg-accent-500/10 -z-10"
                        transition={{ type: "spring", stiffness: 350, damping: 30 }}
                      />
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Right: Actions */}
            <div className="flex items-center gap-1.5">
              {/* Language toggle */}
              <button
                onClick={toggleLang}
                className={cn(
                  "h-9 px-3 rounded-xl text-micro font-bold tracking-wide",
                  "bg-slate-100 text-navy-600 hover:bg-slate-200",
                  "dark:bg-navy-800 dark:text-navy-300 dark:hover:bg-navy-700",
                  "transition-colors duration-200"
                )}
                aria-label="Toggle language"
              >
                {language === "en" ? "HI" : "EN"}
              </button>

              {/* Theme toggle */}
              <button
                onClick={toggleDark}
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-xl",
                  "bg-slate-100 text-navy-600 hover:bg-slate-200",
                  "dark:bg-navy-800 dark:text-navy-300 dark:hover:bg-navy-700",
                  "transition-colors duration-200"
                )}
                aria-label="Toggle theme"
              >
                {darkMode ? <Sun size={16} /> : <Moon size={16} />}
              </button>

              {/* Auth section (desktop) */}
              <div className="hidden md:flex items-center gap-1.5">
                {user ? (
                  <>
                    {/* Notification bell */}
                    <div className="relative" ref={notifRef}>
                      <button
                        onClick={() => {
                          const opening = !notifOpen;
                          setNotifOpen(opening);
                          // Auto-mark all unread notifications as read when opening
                          if (opening) {
                            notifications.filter((n) => !n.read).forEach((n) => {
                              markNotificationRead(n.id).catch(() => {});
                            });
                            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                          }
                        }}
                        className={cn(
                          "relative flex h-9 w-9 items-center justify-center rounded-xl",
                          "text-navy-500 hover:bg-slate-100 dark:text-navy-400 dark:hover:bg-navy-800",
                          "transition-colors duration-200"
                        )}
                        aria-label="Notifications"
                      >
                        <Bell size={18} />
                        {unreadCount > 0 && (
                          <motion.span
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-rose-500 text-white text-[10px] font-bold leading-none px-1 ring-2 ring-white dark:ring-navy-950"
                          >
                            {unreadCount > 9 ? "9+" : unreadCount}
                          </motion.span>
                        )}
                      </button>

                      <AnimatePresence>
                        {notifOpen && (
                          <motion.div
                            initial={{ opacity: 0, y: 8, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 8, scale: 0.95 }}
                            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                            className="absolute right-0 top-full mt-2 w-80 max-h-96 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200/80 dark:border-navy-700/80 shadow-elevated overflow-hidden flex flex-col"
                          >
                            <div className="p-4 border-b border-slate-100 dark:border-navy-800 flex items-center justify-between">
                              <p className="text-body-sm font-semibold text-navy-900 dark:text-white">
                                {language === "hi" ? "सूचनाएं" : "Notifications"}
                              </p>
                              {unreadCount > 0 && (
                                <span className="text-caption text-accent-600 dark:text-accent-400 font-medium">
                                  {unreadCount} {language === "hi" ? "नई" : "new"}
                                </span>
                              )}
                            </div>
                            <div className="overflow-y-auto flex-1">
                              {notifications.length === 0 ? (
                                <div className="p-8 text-center">
                                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 dark:bg-navy-800">
                                    <Bell className="w-6 h-6 text-slate-300 dark:text-navy-600" />
                                  </div>
                                  <p className="text-caption text-slate-400 dark:text-slate-500">
                                    {language === "hi" ? "कोई सूचना नहीं" : "No notifications yet"}
                                  </p>
                                </div>
                              ) : (
                                notifications.slice(0, 20).map((notif) => (
                                  <button
                                    key={notif.id}
                                    onClick={() => {
                                      if (!notif.read) handleMarkRead(notif.id);
                                      setNotifOpen(false);
                                      if (notif.type === "new_message") router.push("/messages");
                                      else if (notif.type === "listing_approved" || notif.type === "listing_rejected") router.push("/my-listings");
                                    }}
                                    className={cn(
                                      "w-full text-left px-4 py-3 border-b border-slate-50 dark:border-navy-800/50 transition-colors duration-150",
                                      "hover:bg-slate-50 dark:hover:bg-navy-800/50",
                                      !notif.read && "bg-accent-50/40 dark:bg-accent-500/5"
                                    )}
                                  >
                                    <p className={cn(
                                      "text-caption leading-relaxed",
                                      notif.read ? "text-slate-500 dark:text-slate-400" : "text-navy-700 dark:text-slate-200 font-medium"
                                    )}>
                                      {notif.message}
                                    </p>
                                    <p className="text-micro text-slate-400 dark:text-slate-500 mt-1">
                                      {new Date(notif.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                                    </p>
                                  </button>
                                ))
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* User dropdown */}
                    <div className="relative" ref={dropdownRef}>
                      <button
                        onClick={() => setDropdownOpen(!dropdownOpen)}
                        className={cn(
                          "flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-xl transition-colors duration-200",
                          "hover:bg-slate-50 dark:hover:bg-navy-800/50"
                        )}
                      >
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-accent-500 to-accent-700 flex items-center justify-center overflow-hidden ring-2 ring-accent-200/60 dark:ring-accent-500/30">
                          {user.avatar ? (
                            <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-body-sm font-bold text-white">
                              {user.name.charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <span className="text-body-sm font-medium text-navy-700 dark:text-navy-200 max-w-[100px] truncate">
                          {user.name.split(" ")[0]}
                        </span>
                        <ChevronDown
                          size={14}
                          className={cn(
                            "text-navy-400 transition-transform duration-200",
                            dropdownOpen && "rotate-180"
                          )}
                        />
                      </button>

                      <AnimatePresence>
                        {dropdownOpen && (
                          <motion.div
                            initial={{ opacity: 0, y: 8, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 8, scale: 0.95 }}
                            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                            className="absolute right-0 top-full mt-2 w-56 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200/80 dark:border-navy-700/80 shadow-elevated overflow-hidden"
                          >
                            <div className="p-4 border-b border-slate-100 dark:border-navy-800">
                              <p className="text-body-sm font-semibold text-navy-900 dark:text-white truncate">{user.name}</p>
                              <p className="text-caption text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                            </div>
                            <div className="py-1.5">
                              <DropdownLink href="/profile" icon={<User size={16} />} label={t("nav.profile", language)} onClick={() => setDropdownOpen(false)} />
                              <DropdownLink href="/my-listings" icon={<ListOrdered size={16} />} label={t("nav.myListings", language)} onClick={() => setDropdownOpen(false)} />
                              <DropdownLink href="/messages" icon={<span className="relative"><MessageCircle size={16} />{totalUnread > 0 && <span className="absolute -top-1 -right-1.5 min-w-[14px] h-[14px] flex items-center justify-center rounded-full bg-red-500 text-white text-[8px] font-bold leading-none px-0.5">{totalUnread > 99 ? "99+" : totalUnread}</span>}</span>} label={t("nav.messages", language)} onClick={() => setDropdownOpen(false)} />
                              {user.role === "admin" && (
                                <DropdownLink href="/admin" icon={<LayoutDashboard size={16} />} label={t("nav.dashboard", language)} onClick={() => setDropdownOpen(false)} />
                              )}
                            </div>
                            <div className="border-t border-slate-100 dark:border-navy-800 py-1.5">
                              <button
                                onClick={handleLogout}
                                className="flex w-full items-center gap-3 px-4 py-2.5 text-body-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors duration-150"
                              >
                                <LogOut size={16} />
                                {t("nav.logout", language)}
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center gap-2 ml-2">
                    <Link href="/login">
                      <Button variant="ghost" size="sm">
                        {t("nav.login", language)}
                      </Button>
                    </Link>
                    <Link href="/post-ad">
                      <Button variant="primary" size="sm">
                        {t("nav.postAd", language)}
                      </Button>
                    </Link>
                  </div>
                )}
              </div>

              {/* Mobile hamburger */}
              <button
                onClick={() => setMobileOpen(true)}
                className={cn(
                  "md:hidden flex h-9 w-9 items-center justify-center rounded-xl",
                  "text-navy-600 hover:bg-slate-100 dark:text-navy-300 dark:hover:bg-navy-800",
                  "transition-colors duration-200"
                )}
                aria-label="Open menu"
              >
                <Menu size={20} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile sidebar overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-50 bg-navy-950/40 backdrop-blur-sm md:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 320 }}
              className="fixed top-0 right-0 bottom-0 z-50 w-[280px] bg-white dark:bg-navy-950 shadow-elevated md:hidden flex flex-col"
            >
              {/* Mobile header */}
              <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-navy-800">
                <Logo size="sm" showText />
                <button
                  onClick={() => setMobileOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-navy-500 hover:bg-slate-100 dark:text-navy-400 dark:hover:bg-navy-800 transition-colors"
                  aria-label="Close menu"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Mobile user info */}
              {user && (
                <div className="p-4 border-b border-slate-100 dark:border-navy-800">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-accent-500 to-accent-700 flex items-center justify-center overflow-hidden ring-2 ring-accent-200/60 dark:ring-accent-500/30">
                      {user.avatar ? (
                        <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-body font-bold text-white">
                          {user.name.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-body-sm font-semibold text-navy-900 dark:text-white truncate">{user.name}</p>
                      <p className="text-caption text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Mobile nav links */}
              <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
                {NAV_LINKS.map(({ key, href }) => {
                  const active = pathname === href;
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "block px-4 py-3 rounded-xl text-body-sm font-medium transition-colors duration-150",
                        active
                          ? "bg-accent-50 text-accent-700 dark:bg-accent-500/10 dark:text-accent-300"
                          : "text-navy-600 hover:bg-slate-50 dark:text-navy-300 dark:hover:bg-navy-800/50"
                      )}
                    >
                      {t(key, language)}
                    </Link>
                  );
                })}
                {user && (
                  <>
                    <div className="pt-2 mt-2 border-t border-slate-100 dark:border-navy-800" />
                    <MobileNavLink href="/profile" label={t("nav.profile", language)} icon={<User size={18} />} onClick={() => setMobileOpen(false)} active={pathname === "/profile"} />
                    <MobileNavLink href="/my-listings" label={t("nav.myListings", language)} icon={<ListOrdered size={18} />} onClick={() => setMobileOpen(false)} active={pathname === "/my-listings"} />
                    <MobileNavLink href="/messages" label={t("nav.messages", language)} icon={<span className="relative"><MessageCircle size={18} />{totalUnread > 0 && <span className="absolute -top-1 -right-2 min-w-[16px] h-[16px] flex items-center justify-center rounded-full bg-red-500 text-white text-[9px] font-bold leading-none px-0.5">{totalUnread > 99 ? "99+" : totalUnread}</span>}</span>} onClick={() => setMobileOpen(false)} active={pathname === "/messages"} />
                    {user.role === "admin" && (
                      <MobileNavLink href="/admin" label={t("nav.dashboard", language)} icon={<LayoutDashboard size={18} />} onClick={() => setMobileOpen(false)} active={pathname.startsWith("/admin")} />
                    )}
                  </>
                )}
              </nav>

              {/* Mobile footer actions */}
              <div className="p-4 border-t border-slate-100 dark:border-navy-800 space-y-2">
                {user ? (
                  <Button variant="danger" fullWidth size="md" onClick={handleLogout} icon={<LogOut size={16} />}>
                    {t("nav.logout", language)}
                  </Button>
                ) : (
                  <>
                    <Link href="/login" onClick={() => setMobileOpen(false)} className="block">
                      <Button variant="outline" fullWidth size="md">{t("nav.login", language)}</Button>
                    </Link>
                    <Link href="/post-ad" onClick={() => setMobileOpen(false)} className="block">
                      <Button variant="primary" fullWidth size="md">{t("nav.postAd", language)}</Button>
                    </Link>
                  </>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

function DropdownLink({ href, icon, label, onClick }: { href: string; icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex items-center gap-3 px-4 py-2.5 text-body-sm text-navy-700 dark:text-navy-200 hover:bg-slate-50 dark:hover:bg-navy-800/50 transition-colors duration-150"
    >
      <span className="text-navy-400 dark:text-navy-500">{icon}</span>
      {label}
    </Link>
  );
}

function MobileNavLink({ href, label, icon, onClick, active }: { href: string; label: string; icon: React.ReactNode; onClick: () => void; active: boolean }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 px-4 py-3 rounded-xl text-body-sm font-medium transition-colors duration-150",
        active
          ? "bg-accent-50 text-accent-700 dark:bg-accent-500/10 dark:text-accent-300"
          : "text-navy-600 hover:bg-slate-50 dark:text-navy-300 dark:hover:bg-navy-800/50"
      )}
    >
      <span className={active ? "text-accent-500" : "text-navy-400 dark:text-navy-500"}>{icon}</span>
      {label}
    </Link>
  );
}
