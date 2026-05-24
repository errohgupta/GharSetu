"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Settings,
  Save,
  Globe,
  Shield,
  FileText,
  Loader2,
  ToggleLeft,
  Gauge,
  Link2,
  ShieldAlert,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import { fadeInUp } from "@/lib/motion";
import toast from "react-hot-toast";

interface SiteSettingsData {
  siteName: string;
  siteDescription: string;
  contactEmail: string;
  contactPhone: string;
  serviceCity: string;
  maxImagesPerListing: number;
  highValueThreshold: number;
  requireApprovalNewUsers: boolean;
  autoApproveVerifiedUsers: boolean;
  requireVerificationHighValue: boolean;
  enableDeviceLogging: boolean;
  enableGeolocation: boolean;
  enableVerification: boolean;
  // Feature flags
  enableAnalyticsTracking: boolean;
  enableVoiceSearch: boolean;
  enableStories: boolean;
  // Rate limits
  rateLimitSearch: number;
  rateLimitAuth: number;
  rateLimitAnalytics: number;
  // Content moderation
  blockedWords: string[];
  // Maintenance mode
  maintenanceMode: boolean;
  maintenanceMessage: string;
}

const DEFAULTS: SiteSettingsData = {
  siteName: "GharSetu",
  siteDescription: "India's Next-Gen Classifieds Marketplace",
  contactEmail: "support@gharsetu.com",
  contactPhone: "+91 98765 43210",
  serviceCity: "Jaipur",
  maxImagesPerListing: 10,
  highValueThreshold: 50000,
  requireApprovalNewUsers: true,
  autoApproveVerifiedUsers: true,
  requireVerificationHighValue: true,
  enableDeviceLogging: true,
  enableGeolocation: true,
  enableVerification: true,
  enableAnalyticsTracking: true,
  enableVoiceSearch: true,
  enableStories: true,
  rateLimitSearch: 60,
  rateLimitAuth: 10,
  rateLimitAnalytics: 100,
  blockedWords: [],
  maintenanceMode: false,
  maintenanceMessage: "We are performing scheduled maintenance. Please check back soon.",
};

export default function AdminSettings() {
  const [settings, setSettings] = useState<SiteSettingsData>(DEFAULTS);
  const [blockedWordsText, setBlockedWordsText] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

  useEffect(() => {
    fetch(`${basePath}/api/admin/settings`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) {
          setSettings({ ...DEFAULTS, ...res.data });
          setBlockedWordsText((res.data.blockedWords || []).join("\n"));
        }
      })
      .catch((err) => console.error("[GharSetu] Operation failed:", err?.message))
      .finally(() => setLoading(false));
  }, [basePath]);

  const update = (key: string, value: any) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...settings,
        blockedWords: blockedWordsText
          .split("\n")
          .map((w) => w.trim().toLowerCase())
          .filter(Boolean),
      };
      const res = await fetch(`${basePath}/api/admin/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (result.success) {
        toast.success("Settings saved successfully");
      } else {
        toast.error("Failed to save settings");
      }
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-3xl">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
      </div>
    );
  }

  const Toggle = ({ checked, onChange }: { checked: boolean; onChange: () => void }) => (
    <button
      onClick={onChange}
      className={cn(
        "relative w-11 h-6 rounded-full shrink-0 transition-colors",
        checked ? "bg-accent-500" : "bg-navy-300 dark:bg-navy-600"
      )}
    >
      <div
        className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform"
        style={{ transform: checked ? "translateX(22px)" : "translateX(2px)" }}
      />
    </button>
  );

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">Platform Settings</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Configure platform settings, feature flags, and rate limits
          </p>
        </div>
        <div className="flex items-center gap-2 text-caption text-navy-400">
          <Link2 size={12} />
          <a href="/admin/settings/accounts" className="hover:text-accent-500 transition-colors">Accounts</a>
          <span>&middot;</span>
          <a href="/admin/settings/privacy" className="hover:text-accent-500 transition-colors">Privacy</a>
        </div>
      </div>

      {/* Site Configuration */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
          <Globe size={16} className="text-accent-500" />
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">Site Configuration</h2>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="text-body-sm font-medium text-navy-700 dark:text-navy-300 mb-1 block">Site Name</label>
            <input
              type="text"
              value={settings.siteName}
              onChange={(e) => update("siteName", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-body-sm text-navy-900 dark:text-navy-100 focus:ring-2 focus:ring-accent-500/40 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-body-sm font-medium text-navy-700 dark:text-navy-300 mb-1 block">Description</label>
            <input
              type="text"
              value={settings.siteDescription}
              onChange={(e) => update("siteDescription", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-body-sm text-navy-900 dark:text-navy-100 focus:ring-2 focus:ring-accent-500/40 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-body-sm font-medium text-navy-700 dark:text-navy-300 mb-1 block">Contact Email</label>
              <input
                type="email"
                value={settings.contactEmail}
                onChange={(e) => update("contactEmail", e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-body-sm text-navy-900 dark:text-navy-100 focus:ring-2 focus:ring-accent-500/40 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-body-sm font-medium text-navy-700 dark:text-navy-300 mb-1 block">Contact Phone</label>
              <input
                type="tel"
                value={settings.contactPhone}
                onChange={(e) => update("contactPhone", e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-body-sm text-navy-900 dark:text-navy-100 focus:ring-2 focus:ring-accent-500/40 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="text-body-sm font-medium text-navy-700 dark:text-navy-300 mb-1 block">Service City</label>
            <input
              type="text"
              value={settings.serviceCity}
              onChange={(e) => update("serviceCity", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-body-sm text-navy-900 dark:text-navy-100 focus:ring-2 focus:ring-accent-500/40 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Feature Flags */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
          <ToggleLeft size={16} className="text-emerald-500" />
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">Feature Flags</h2>
        </div>
        <div className="p-5 space-y-4">
          {[
            { key: "enableAnalyticsTracking", label: "Analytics tracking", description: "Collect page views, events, and session data for analytics dashboards" },
            { key: "enableVoiceSearch", label: "Voice search", description: "Enable Hindi/English voice search for listings" },
            { key: "enableStories", label: "Stories", description: "Allow users to post ephemeral stories with listing links" },
            { key: "enableVerification", label: "Identity verification", description: "Allow users to submit ID documents for verified badge" },
            { key: "enableGeolocation", label: "Geolocation", description: "Request user location for nearby listings and trust scoring" },
            { key: "enableDeviceLogging", label: "Device logging", description: "Capture device fingerprint and browser data on user actions" },
          ].map(({ key, label, description }) => (
            <div key={key} className="flex items-start justify-between gap-4">
              <div>
                <p className="text-body-sm font-medium text-navy-700 dark:text-navy-300">{label}</p>
                <p className="text-caption text-navy-400">{description}</p>
              </div>
              <Toggle checked={(settings as any)[key]} onChange={() => update(key, !(settings as any)[key])} />
            </div>
          ))}
        </div>
      </div>

      {/* Listing Rules */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
          <FileText size={16} className="text-violet-500" />
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">Listing Rules</h2>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-body-sm font-medium text-navy-700 dark:text-navy-300 mb-1 block">Max Images per Listing</label>
              <input
                type="number"
                value={settings.maxImagesPerListing}
                onChange={(e) => update("maxImagesPerListing", parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-body-sm text-navy-900 dark:text-navy-100 focus:ring-2 focus:ring-accent-500/40 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-body-sm font-medium text-navy-700 dark:text-navy-300 mb-1 block">High Value Threshold (INR)</label>
              <input
                type="number"
                value={settings.highValueThreshold}
                onChange={(e) => update("highValueThreshold", parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-body-sm text-navy-900 dark:text-navy-100 focus:ring-2 focus:ring-accent-500/40 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Rate Limits */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
          <Gauge size={16} className="text-orange-500" />
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">Rate Limits</h2>
        </div>
        <div className="p-5 space-y-4">
          <p className="text-caption text-navy-400">Requests per minute per IP/user</p>
          <div className="grid grid-cols-3 gap-4">
            {[
              { key: "rateLimitSearch", label: "Search API" },
              { key: "rateLimitAuth", label: "Auth API" },
              { key: "rateLimitAnalytics", label: "Analytics API" },
            ].map(({ key, label }) => (
              <div key={key}>
                <label className="text-body-sm font-medium text-navy-700 dark:text-navy-300 mb-1 block">{label}</label>
                <input
                  type="number"
                  value={(settings as any)[key] || 60}
                  onChange={(e) => update(key, parseInt(e.target.value) || 60)}
                  min={1}
                  max={10000}
                  className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-body-sm text-navy-900 dark:text-navy-100 focus:ring-2 focus:ring-accent-500/40 focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Auto-Approve Settings */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
          <Shield size={16} className="text-emerald-500" />
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">Moderation & Auto-Approve</h2>
        </div>
        <div className="p-5 space-y-4">
          {[
            { key: "requireApprovalNewUsers", label: "Require approval for new user listings", description: "New users' listings need admin approval before going live" },
            { key: "autoApproveVerifiedUsers", label: "Auto-approve verified users' listings", description: "Verified users' listings are automatically approved" },
            { key: "requireVerificationHighValue", label: "Require verification for high-value listings", description: `Listings above ₹${settings.highValueThreshold.toLocaleString()} require verified identity` },
          ].map(({ key, label, description }) => (
            <div key={key} className="flex items-start justify-between gap-4">
              <div>
                <p className="text-body-sm font-medium text-navy-700 dark:text-navy-300">{label}</p>
                <p className="text-caption text-navy-400">{description}</p>
              </div>
              <Toggle checked={(settings as any)[key]} onChange={() => update(key, !(settings as any)[key])} />
            </div>
          ))}
        </div>
      </div>

      {/* Content Moderation */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
          <ShieldAlert size={16} className="text-red-500" />
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">Content Moderation</h2>
        </div>
        <div className="p-5 space-y-3">
          <div>
            <label className="text-body-sm font-medium text-navy-700 dark:text-navy-300 mb-1 block">
              Blocked Words
            </label>
            <p className="text-caption text-navy-400 mb-2">
              Enter one word or phrase per line. Listings containing these words will be automatically flagged for review.
            </p>
            <textarea
              value={blockedWordsText}
              onChange={(e) => setBlockedWordsText(e.target.value)}
              rows={6}
              placeholder={"spam\nscam\nfake"}
              className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-body-sm text-navy-900 dark:text-navy-100 focus:ring-2 focus:ring-accent-500/40 focus:outline-none resize-y font-mono"
            />
            <p className="text-caption text-navy-400 mt-1">
              {blockedWordsText.split("\n").filter((w) => w.trim()).length} word(s) configured
            </p>
          </div>
        </div>
      </div>

      {/* Maintenance Mode */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
          <Wrench size={16} className="text-amber-500" />
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">Maintenance Mode</h2>
        </div>
        <div className="p-5 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-body-sm font-medium text-navy-700 dark:text-navy-300">Enable maintenance mode</p>
              <p className="text-caption text-navy-400">
                When enabled, all non-admin visitors will see a maintenance page instead of the site.
              </p>
            </div>
            <Toggle
              checked={settings.maintenanceMode}
              onChange={() => update("maintenanceMode", !settings.maintenanceMode)}
            />
          </div>
          {settings.maintenanceMode && (
            <div>
              <label className="text-body-sm font-medium text-navy-700 dark:text-navy-300 mb-1 block">
                Maintenance Message
              </label>
              <input
                type="text"
                value={settings.maintenanceMessage}
                onChange={(e) => update("maintenanceMessage", e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-body-sm text-navy-900 dark:text-navy-100 focus:ring-2 focus:ring-accent-500/40 focus:outline-none"
              />
            </div>
          )}
        </div>
      </div>

      {/* Save */}
      <div className="flex justify-end">
        <Button variant="primary" onClick={handleSave} loading={saving} icon={saving ? undefined : <Save />}>
          {saving ? "Saving..." : "Save Settings"}
        </Button>
      </div>
    </motion.div>
  );
}
