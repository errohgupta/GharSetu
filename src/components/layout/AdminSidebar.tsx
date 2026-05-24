"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Users,
  Package,
  MessageSquare,
  BarChart3,
  Globe,
  Smartphone,
  Bell,
  Server,
  Settings,
  LogOut,
  Menu,
  X,
  ImageIcon,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Search,
  ExternalLink,
  ShieldCheck,
  MapPin,
  Mic,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Logo from "@/components/ui/Logo";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";
import { overlayVariants } from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ── Types ──────────────────────────────────────────────────

interface SubItem {
  label: string;
  href: string;
  badgeKey?: keyof SidebarCounts;
}

interface SidebarSection {
  id: string;
  label: string;
  icon: LucideIcon;
  href?: string; // direct link (Dashboard)
  children?: SubItem[];
}

interface SidebarCounts {
  pendingListings: number;
  reportedListings: number;
  flaggedMessages: number;
  flaggedUsers: number;
  pendingVerifications: number;
  openTickets: number;
  unresolvedErrors: number;
}

// ── Sidebar structure ──────────────────────────────────────

const SIDEBAR_SECTIONS: SidebarSection[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    href: "/admin",
  },
  {
    id: "users",
    label: "Users & Visitors",
    icon: Users,
    children: [
      { label: "All Users", href: "/admin/users" },
      { label: "Anonymous Visitors", href: "/admin/visitors" },
      { label: "User Segments", href: "/admin/segments" },
      { label: "Identity Graph", href: "/admin/identity" },
      { label: "Flagged Accounts", href: "/admin/flagged-users", badgeKey: "flaggedUsers" },
    ],
  },
  {
    id: "listings",
    label: "Listings",
    icon: Package,
    children: [
      { label: "All Listings", href: "/admin/listings" },
      { label: "Pending Review", href: "/admin/listings/pending", badgeKey: "pendingListings" },
      { label: "Reported Listings", href: "/admin/listings/reported", badgeKey: "reportedListings" },
      { label: "Price Analytics", href: "/admin/listings/pricing" },
      { label: "Listing Performance", href: "/admin/listings/performance" },
    ],
  },
  {
    id: "messaging",
    label: "Messaging",
    icon: MessageSquare,
    children: [
      { label: "All Conversations", href: "/admin/messaging" },
      { label: "Flagged Messages", href: "/admin/messaging/flagged", badgeKey: "flaggedMessages" },
      { label: "Response Metrics", href: "/admin/messaging/metrics" },
    ],
  },
  {
    id: "stories",
    label: "Stories & Voice",
    icon: ImageIcon,
    children: [
      { label: "Stories Analytics", href: "/admin/stories" },
      { label: "Voice Search", href: "/admin/voice-analytics" },
    ],
  },
  {
    id: "analytics",
    label: "Analytics",
    icon: BarChart3,
    children: [
      { label: "Overview", href: "/admin/analytics" },
      { label: "Real-Time", href: "/admin/analytics/realtime" },
      { label: "Traffic & Acquisition", href: "/admin/analytics/traffic" },
      { label: "Engagement", href: "/admin/analytics/engagement" },
      { label: "Search Analytics", href: "/admin/analytics/search" },
      { label: "Conversion Funnels", href: "/admin/analytics/funnels" },
      { label: "Retention & Cohorts", href: "/admin/analytics/retention" },
      { label: "Performance & Errors", href: "/admin/analytics/performance" },
    ],
  },
  {
    id: "geography",
    label: "Geography",
    icon: Globe,
    children: [
      { label: "Heat Map", href: "/admin/geography/heatmap" },
      { label: "City Breakdown", href: "/admin/geography/cities" },
      { label: "Area/Pincode Analytics", href: "/admin/geography/areas" },
    ],
  },
  {
    id: "devices",
    label: "Devices & Tech",
    icon: Smartphone,
    children: [
      { label: "Device Breakdown", href: "/admin/devices" },
      { label: "Browser & OS Stats", href: "/admin/devices/browsers" },
      { label: "Screen Sizes", href: "/admin/devices/screens" },
      { label: "Network Quality", href: "/admin/devices/network" },
    ],
  },
  {
    id: "notifications",
    label: "Notifications",
    icon: Bell,
    children: [
      { label: "Send Notification", href: "/admin/notifications/send" },
      { label: "Notification History", href: "/admin/notifications/history" },
      { label: "Delivery & Click Rates", href: "/admin/notifications/metrics" },
    ],
  },
  {
    id: "system",
    label: "System",
    icon: Server,
    children: [
      { label: "Server Health", href: "/admin/system/health" },
      { label: "API Logs", href: "/admin/system/api-logs" },
      { label: "Error Log", href: "/admin/system/errors", badgeKey: "unresolvedErrors" },
      { label: "Database Stats", href: "/admin/system/database" },
      { label: "Scheduled Tasks", href: "/admin/system/tasks" },
      { label: "Audit Log", href: "/admin/logs" },
    ],
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    children: [
      { label: "Admin Accounts", href: "/admin/settings/accounts" },
      { label: "Platform Config", href: "/admin/settings" },
      { label: "Categories & Taxonomy", href: "/admin/categories" },
      { label: "Verification Queue", href: "/admin/verification", badgeKey: "pendingVerifications" },
      { label: "Locations & Areas", href: "/admin/locations" },
      { label: "Privacy & Data", href: "/admin/settings/privacy" },
    ],
  },
];

// ── Animation variants ─────────────────────────────────────

const sidebarSlide = {
  hidden: { x: "-100%" },
  visible: {
    x: 0,
    transition: { type: "spring" as const, stiffness: 400, damping: 30 },
  },
  exit: {
    x: "-100%",
    transition: { duration: 0.2 },
  },
};

const submenuVariants = {
  collapsed: {
    height: 0,
    opacity: 0,
    transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] },
  },
  expanded: {
    height: "auto",
    opacity: 1,
    transition: { duration: 0.25, ease: [0.16, 1, 0.3, 1] },
  },
};

// ── Helper: find which section owns a path ─────────────────

function findActiveSectionId(pathname: string): string | null {
  // Dashboard exact match
  if (pathname === "/admin") return "dashboard";

  for (const section of SIDEBAR_SECTIONS) {
    if (section.children) {
      for (const child of section.children) {
        if (pathname === child.href || pathname.startsWith(child.href + "/")) {
          return section.id;
        }
      }
    }
  }
  return null;
}

// ── Badge pill ─────────────────────────────────────────────

function Badge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="ml-auto inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-accent-500/20 text-accent-400 text-[10px] font-bold leading-none tabular-nums">
      {count > 99 ? "99+" : count}
    </span>
  );
}

// ── Section badge (sum of children badges) ─────────────────

function sectionBadgeTotal(section: SidebarSection, counts: SidebarCounts): number {
  if (!section.children) return 0;
  return section.children.reduce((sum, child) => {
    if (child.badgeKey && counts[child.badgeKey]) {
      return sum + counts[child.badgeKey];
    }
    return sum;
  }, 0);
}

// ── Main component ─────────────────────────────────────────

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
  const [counts, setCounts] = useState<SidebarCounts>({
    pendingListings: 0,
    reportedListings: 0,
    flaggedMessages: 0,
    flaggedUsers: 0,
    pendingVerifications: 0,
    openTickets: 0,
    unresolvedErrors: 0,
  });

  // Auto-expand the section containing the active page
  useEffect(() => {
    const activeId = findActiveSectionId(pathname);
    if (activeId) {
      setExpandedSections((prev) => {
        const next = new Set(prev);
        next.add(activeId);
        return next;
      });
    }
  }, [pathname]);

  // Fetch badge counts
  useEffect(() => {
    let cancelled = false;

    async function fetchCounts() {
      try {
        const res = await fetch(`${BASE}/api/admin/sidebar-counts`);
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) setCounts(data);
        }
      } catch {
        // silently ignore – badges just show 0
      }
    }

    fetchCounts();
    const interval = setInterval(fetchCounts, 60_000); // refresh every minute

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  // Lock body scroll on mobile open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  // Toggle a section open/closed
  const toggleSection = useCallback((id: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  // Check if a sub-item href is active
  const isSubActive = useCallback(
    (href: string) => {
      if (href === "/admin") return pathname === "/admin";
      // Exact match or deeper path
      return pathname === href || pathname.startsWith(href + "/");
    },
    [pathname]
  );

  // Check if a section contains the active page
  const isSectionActive = useCallback(
    (section: SidebarSection) => {
      if (section.href) return isSubActive(section.href);
      return section.children?.some((c) => isSubActive(c.href)) ?? false;
    },
    [isSubActive]
  );

  // Client-side search filtering
  const filteredSections = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return SIDEBAR_SECTIONS;

    return SIDEBAR_SECTIONS.map((section) => {
      // Check if section label matches
      const sectionMatches = section.label.toLowerCase().includes(q);

      if (section.href) {
        // Dashboard-type: just check the label
        return sectionMatches ? section : null;
      }

      // Filter children
      const matchedChildren = section.children?.filter(
        (child) => child.label.toLowerCase().includes(q) || sectionMatches
      );

      if (matchedChildren && matchedChildren.length > 0) {
        return { ...section, children: matchedChildren };
      }
      return null;
    }).filter(Boolean) as SidebarSection[];
  }, [searchQuery]);

  // When searching, auto-expand all matched sections
  const effectiveSections = useMemo(() => {
    if (searchQuery.trim()) {
      return new Set(filteredSections.map((s) => s.id));
    }
    return expandedSections;
  }, [searchQuery, filteredSections, expandedSections]);

  // ── Shared sub-components ────────────────────────────────

  const SearchBar = ({ mobile }: { mobile?: boolean }) => (
    <div className={cn("px-3 pt-3", mobile && "px-3 pt-3")}>
      <div className="relative">
        <Search
          size={14}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-500 pointer-events-none"
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search pages..."
          className="w-full h-8 pl-8 pr-3 rounded-lg bg-navy-800/60 border border-navy-700/50 text-body-sm text-navy-200 placeholder:text-navy-500 focus:outline-none focus:border-accent-500/50 focus:ring-1 focus:ring-accent-500/20 transition-colors"
        />
      </div>
    </div>
  );

  const NavItems = ({ onNavigate }: { onNavigate?: () => void }) => (
    <nav className="flex-1 px-3 pb-3 space-y-0.5 overflow-y-auto scrollbar-thin scrollbar-thumb-navy-700 scrollbar-track-transparent">
      {filteredSections.map((section) => {
        const Icon = section.icon;
        const active = isSectionActive(section);
        const isExpanded = effectiveSections.has(section.id);
        const totalBadge = sectionBadgeTotal(section, counts);

        // Dashboard-style: direct link, no children
        if (section.href) {
          return (
            <Link
              key={section.id}
              href={section.href}
              onClick={onNavigate}
              title={collapsed ? section.label : undefined}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl text-body-sm font-medium transition-all duration-200",
                collapsed ? "px-3 py-2.5 justify-center" : "px-3 py-2.5",
                active
                  ? "bg-accent-500/10 text-accent-400"
                  : "text-navy-400 hover:bg-navy-800/60 hover:text-navy-100"
              )}
            >
              {active && (
                <motion.div
                  layoutId="admin-nav-active"
                  className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-accent-500"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              <Icon
                size={18}
                className={cn(
                  "shrink-0 transition-colors",
                  active ? "text-accent-400" : "text-navy-500 group-hover:text-navy-300"
                )}
              />
              {!collapsed && section.label}
            </Link>
          );
        }

        // Section with children
        return (
          <div key={section.id}>
            {/* Section header */}
            <button
              onClick={() => {
                if (collapsed) {
                  setCollapsed(false);
                  // Expand this section after uncollapsing
                  setTimeout(() => toggleSection(section.id), 100);
                } else {
                  toggleSection(section.id);
                }
              }}
              title={collapsed ? section.label : undefined}
              className={cn(
                "group relative w-full flex items-center gap-3 rounded-xl text-body-sm font-medium transition-all duration-200",
                collapsed ? "px-3 py-2.5 justify-center" : "px-3 py-2.5",
                active
                  ? "bg-accent-500/5 text-accent-400"
                  : "text-navy-400 hover:bg-navy-800/60 hover:text-navy-100"
              )}
            >
              {active && (
                <motion.div
                  layoutId="admin-section-active"
                  className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-accent-500/60"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              <Icon
                size={18}
                className={cn(
                  "shrink-0 transition-colors",
                  active ? "text-accent-400" : "text-navy-500 group-hover:text-navy-300"
                )}
              />
              {!collapsed && (
                <>
                  <span className="flex-1 text-left">{section.label}</span>
                  {totalBadge > 0 && <Badge count={totalBadge} />}
                  <motion.div
                    animate={{ rotate: isExpanded ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                    className="shrink-0"
                  >
                    <ChevronDown size={14} className="text-navy-500" />
                  </motion.div>
                </>
              )}
            </button>

            {/* Children */}
            {!collapsed && (
              <AnimatePresence initial={false}>
                {isExpanded && (
                  <motion.div
                    variants={submenuVariants}
                    initial="collapsed"
                    animate="expanded"
                    exit="collapsed"
                    className="overflow-hidden"
                  >
                    <div className="ml-5 pl-4 border-l border-navy-800/60 space-y-0.5 py-1">
                      {section.children!.map((child) => {
                        const childActive = isSubActive(child.href);
                        const badgeCount = child.badgeKey ? counts[child.badgeKey] : 0;

                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            onClick={onNavigate}
                            className={cn(
                              "group relative flex items-center gap-2 rounded-lg text-[13px] font-medium py-2 px-3 transition-all duration-200",
                              childActive
                                ? "bg-accent-500/10 text-accent-400"
                                : "text-navy-400 hover:bg-navy-800/40 hover:text-navy-200"
                            )}
                          >
                            {childActive && (
                              <motion.div
                                layoutId="admin-subnav-active"
                                className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-accent-500"
                                transition={{ type: "spring", stiffness: 400, damping: 30 }}
                              />
                            )}
                            <span className="flex-1">{child.label}</span>
                            {badgeCount > 0 && <Badge count={badgeCount} />}
                          </Link>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </div>
        );
      })}
    </nav>
  );

  const BottomSection = ({ onNavigate }: { onNavigate?: () => void }) => (
    <div className="p-4 border-t border-navy-800/60 space-y-2 shrink-0">
      {/* View Site Link */}
      <Link
        href="/"
        target="_blank"
        onClick={onNavigate}
        title={collapsed ? "View Site" : undefined}
        className={cn(
          "flex items-center gap-3 rounded-xl text-body-sm font-medium text-navy-400 hover:bg-navy-800/60 hover:text-navy-100 transition-all duration-200",
          collapsed ? "px-3 py-2.5 justify-center" : "px-4 py-2.5"
        )}
      >
        <ExternalLink size={18} className="shrink-0" />
        {!collapsed && "View Site"}
      </Link>

      {/* User info */}
      {user && !collapsed && (
        <div className="flex items-center gap-3 mb-1 px-2">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-accent-500 to-accent-700 flex items-center justify-center overflow-hidden shrink-0 shadow-subtle">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-body-sm font-semibold text-white">
                {user.name.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-body-sm font-medium text-white truncate">
              {user.name}
            </p>
            <p className="text-caption text-navy-400 truncate">{user.email}</p>
          </div>
        </div>
      )}
      <button
        onClick={handleLogout}
        title={collapsed ? "Log Out" : undefined}
        className={cn(
          "flex w-full items-center gap-3 rounded-xl text-body-sm font-medium text-navy-400 hover:bg-navy-800/60 hover:text-white transition-all duration-200",
          collapsed ? "px-3 py-2.5 justify-center" : "px-4 py-2.5"
        )}
      >
        <LogOut size={18} />
        {!collapsed && "Log Out"}
      </button>
    </div>
  );

  // ── Desktop sidebar content ──────────────────────────────

  const SidebarContent = (
    <div className="flex flex-col h-full">
      {/* Top: Logo */}
      <div className="p-5 border-b border-navy-800/60 shrink-0">
        <div className={cn("flex items-center", collapsed ? "justify-center" : "gap-3")}>
          <Logo size="sm" showText={!collapsed} inverted />
        </div>
        {!collapsed && (
          <p className="mt-2 text-[10px] font-semibold text-navy-400 uppercase tracking-widest">
            Admin Panel
          </p>
        )}
      </div>

      {/* Search bar (only when expanded) */}
      {!collapsed && <SearchBar />}

      <NavItems />
      <BottomSection />
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "hidden md:flex fixed top-0 left-0 bottom-0 bg-navy-900 z-50 flex-col shadow-elevated transition-all duration-300",
          collapsed ? "w-16" : "w-72"
        )}
      >
        {SidebarContent}
        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-20 w-6 h-6 bg-navy-800 border border-navy-700 rounded-full flex items-center justify-center text-navy-400 hover:text-white hover:bg-navy-700 transition-colors z-50"
        >
          {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
        </button>
      </aside>

      {/* Mobile header */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 bg-navy-900/95 backdrop-blur-sm border-b border-navy-800/60">
        <div className="flex items-center justify-between px-4 h-14">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="p-2 rounded-xl text-navy-300 hover:bg-navy-800/60 hover:text-white transition-all duration-200"
              aria-label="Open admin menu"
            >
              <Menu size={22} />
            </button>
            <span className="text-sm font-semibold text-white">Admin</span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/admin/notifications/history"
              className="p-2 rounded-xl text-navy-400 hover:text-white transition-colors"
            >
              <Bell size={18} />
            </Link>
            {user && (
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-accent-500 to-accent-700 flex items-center justify-center overflow-hidden">
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xs font-semibold text-white">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile slide-in overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              variants={overlayVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm md:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              variants={sidebarSlide}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed top-0 left-0 bottom-0 z-50 w-72 bg-navy-900 md:hidden flex flex-col shadow-elevated"
            >
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute top-4 right-4 p-1.5 rounded-xl text-navy-400 hover:bg-navy-800/60 hover:text-white transition-all duration-200 z-10"
                aria-label="Close menu"
              >
                <X size={20} />
              </button>
              <div className="flex flex-col h-full">
                <div className="p-5 border-b border-navy-800/60 shrink-0">
                  <div className="flex items-center gap-3">
                    <Logo size="sm" showText inverted />
                  </div>
                  <p className="mt-2 text-[10px] font-semibold text-navy-400 uppercase tracking-widest">
                    Admin Panel
                  </p>
                </div>
                <SearchBar mobile />
                <NavItems onNavigate={() => setMobileOpen(false)} />
                <BottomSection onNavigate={() => setMobileOpen(false)} />
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
