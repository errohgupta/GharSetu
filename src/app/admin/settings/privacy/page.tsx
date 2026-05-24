"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Shield,
  Eye,
  EyeOff,
  Database,
  Trash2,
  Download,
  CheckSquare,
  Square,
  Save,
  Loader2,
  Users,
  Clock,
  FileText,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
import toast from "react-hot-toast";

interface PrivacyData {
  settings: {
    dataRetentionDays: number;
    deviceLogRetentionDays: number;
    analyticsRetentionDays: number;
    ipAnonymization: boolean;
    dpdpChecklist: Record<string, boolean>;
  };
  consentStats: {
    totalUsers: number;
    locationConsentGiven: number;
    locationConsentDeclined: number;
  };
  exportQueue: Array<{ id: string; userId: string; status: string; requestedAt: string }>;
  deletionQueue: Array<{ id: string; userId: string; status: string; requestedAt: string }>;
}

const DPDP_LABELS: Record<string, string> = {
  consentCollection: "Consent collection mechanism in place",
  dataMinimization: "Data minimization practices followed",
  purposeLimitation: "Purpose limitation defined and enforced",
  storageRestriction: "Storage restriction policies in place",
  rightToErasure: "Right to erasure (data deletion) enabled",
  rightToAccess: "Right to access (data export) enabled",
  dataBreachNotification: "Data breach notification procedures",
  dpoAppointed: "Data Protection Officer appointed",
  crossBorderCompliance: "Cross-border data transfer compliance",
  childDataProtection: "Child data protection measures",
};

export default function PrivacySettingsPage() {
  const [data, setData] = useState<PrivacyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`${basePath}/api/admin/settings/privacy`);
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
      }
    } catch (err) {
      console.error("[GharSetu] Privacy settings fetch failed:", err);
    } finally {
      setLoading(false);
    }
  }, [basePath]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const updateSetting = (key: string, value: any) => {
    if (!data) return;
    setData({
      ...data,
      settings: { ...data.settings, [key]: value },
    });
  };

  const toggleChecklist = (key: string) => {
    if (!data) return;
    setData({
      ...data,
      settings: {
        ...data.settings,
        dpdpChecklist: {
          ...data.settings.dpdpChecklist,
          [key]: !data.settings.dpdpChecklist[key],
        },
      },
    });
  };

  const handleSave = async () => {
    if (!data) return;
    setSaving(true);
    try {
      const res = await fetch(`${basePath}/api/admin/settings/privacy`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data.settings),
      });
      const json = await res.json();
      if (json.success) {
        toast.success("Privacy settings saved");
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
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-48 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="card p-12 text-center max-w-3xl">
        <Shield size={40} className="mx-auto text-navy-300 dark:text-navy-600 mb-3" />
        <p className="text-body-sm text-navy-500">Failed to load privacy settings</p>
      </div>
    );
  }

  const s = data.settings;
  const checklistEntries = Object.entries(DPDP_LABELS);
  const checklistDone = checklistEntries.filter(([key]) => s.dpdpChecklist?.[key]).length;

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-h1 text-navy-900 dark:text-navy-100">Privacy & Data Settings</h1>
        <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
          Data retention, anonymization, consent tracking, and DPDP compliance
        </p>
      </div>

      {/* Data Retention */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
          <Database size={16} className="text-accent-500" />
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">Data Retention</h2>
        </div>
        <div className="p-5 space-y-4">
          {[
            { key: "dataRetentionDays", label: "Raw event data retention", desc: "How long to keep raw analytics events" },
            { key: "deviceLogRetentionDays", label: "Device log retention", desc: "How long to keep device fingerprint logs" },
            { key: "analyticsRetentionDays", label: "Analytics aggregates retention", desc: "How long to keep aggregated analytics data" },
          ].map(({ key, label, desc }) => (
            <div key={key} className="flex items-start justify-between gap-4">
              <div>
                <p className="text-body-sm font-medium text-navy-700 dark:text-navy-300">{label}</p>
                <p className="text-caption text-navy-400">{desc}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <input
                  type="number"
                  value={(s as any)[key] || 90}
                  onChange={(e) => updateSetting(key, parseInt(e.target.value) || 90)}
                  min={1}
                  max={3650}
                  className="w-20 px-3 py-1.5 rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-body-sm text-navy-900 dark:text-navy-100 text-center focus:ring-2 focus:ring-accent-500/40 focus:outline-none"
                />
                <span className="text-caption text-navy-500">days</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* IP Anonymization */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
          <EyeOff size={16} className="text-violet-500" />
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">IP Anonymization</h2>
        </div>
        <div className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-body-sm font-medium text-navy-700 dark:text-navy-300">
                Truncate IP addresses in analytics views
              </p>
              <p className="text-caption text-navy-400">
                Replace the last octet with 0 (e.g., 192.168.1.42 becomes 192.168.1.0) in analytics dashboards.
                Raw security logs retain full IPs.
              </p>
            </div>
            <button
              onClick={() => updateSetting("ipAnonymization", !s.ipAnonymization)}
              className={cn(
                "relative w-11 h-6 rounded-full shrink-0 transition-colors",
                s.ipAnonymization ? "bg-accent-500" : "bg-navy-300 dark:bg-navy-600"
              )}
            >
              <div
                className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform"
                style={{ transform: s.ipAnonymization ? "translateX(22px)" : "translateX(2px)" }}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Consent Statistics */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
          <Users size={16} className="text-emerald-500" />
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">Consent Statistics</h2>
        </div>
        <div className="p-5">
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-navy-50 dark:bg-navy-800/50 rounded-xl p-4 text-center">
              <p className="font-display text-h2 text-navy-900 dark:text-navy-100">
                {data.consentStats.totalUsers.toLocaleString()}
              </p>
              <p className="text-caption text-navy-500">Total Users</p>
            </div>
            <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-4 text-center">
              <p className="font-display text-h2 text-emerald-700 dark:text-emerald-300">
                {data.consentStats.locationConsentGiven.toLocaleString()}
              </p>
              <p className="text-caption text-emerald-600 dark:text-emerald-400">Location Consent Given</p>
            </div>
            <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4 text-center">
              <p className="font-display text-h2 text-amber-700 dark:text-amber-300">
                {data.consentStats.locationConsentDeclined.toLocaleString()}
              </p>
              <p className="text-caption text-amber-600 dark:text-amber-400">Without Location</p>
            </div>
          </div>
        </div>
      </div>

      {/* Data Export & Deletion Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Export Queue */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
            <Download size={16} className="text-blue-500" />
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Data Export Queue</h2>
            <Badge variant="info" size="sm" className="ml-auto">{data.exportQueue.length}</Badge>
          </div>
          <div className="divide-y divide-navy-100 dark:divide-navy-800 max-h-64 overflow-y-auto">
            {data.exportQueue.length === 0 ? (
              <div className="px-5 py-8 text-center text-body-sm text-navy-400">
                No pending export requests
              </div>
            ) : (
              data.exportQueue.map((req) => (
                <div key={req.id} className="px-5 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-body-sm font-mono text-navy-700 dark:text-navy-300">
                      {req.userId.slice(0, 12)}...
                    </p>
                    <p className="text-micro text-navy-400">{formatDate(req.requestedAt)}</p>
                  </div>
                  <Badge variant={req.status === "processing" ? "warning" : "default"} size="sm">
                    {req.status}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Deletion Queue */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
            <Trash2 size={16} className="text-rose-500" />
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Data Deletion Queue</h2>
            <Badge variant="danger" size="sm" className="ml-auto">{data.deletionQueue.length}</Badge>
          </div>
          <div className="divide-y divide-navy-100 dark:divide-navy-800 max-h-64 overflow-y-auto">
            {data.deletionQueue.length === 0 ? (
              <div className="px-5 py-8 text-center text-body-sm text-navy-400">
                No pending deletion requests
              </div>
            ) : (
              data.deletionQueue.map((req) => (
                <div key={req.id} className="px-5 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-body-sm font-mono text-navy-700 dark:text-navy-300">
                      {req.userId.slice(0, 12)}...
                    </p>
                    <p className="text-micro text-navy-400">{formatDate(req.requestedAt)}</p>
                  </div>
                  <Badge variant={req.status === "processing" ? "warning" : "danger"} size="sm">
                    {req.status}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* DPDP Compliance Checklist */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
          <FileText size={16} className="text-indigo-500" />
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">DPDP Compliance Checklist</h2>
          <Badge
            variant={checklistDone === checklistEntries.length ? "success" : checklistDone > 5 ? "warning" : "danger"}
            size="sm"
            className="ml-auto"
          >
            {checklistDone}/{checklistEntries.length}
          </Badge>
        </div>
        <div className="p-5 space-y-3">
          {checklistEntries.map(([key, label]) => {
            const checked = s.dpdpChecklist?.[key] || false;
            return (
              <button
                key={key}
                onClick={() => toggleChecklist(key)}
                className="flex items-center gap-3 w-full text-left hover:bg-navy-50 dark:hover:bg-navy-800/30 -mx-2 px-2 py-1.5 rounded-xl transition-colors"
              >
                {checked ? (
                  <CheckSquare size={18} className="text-emerald-500 shrink-0" />
                ) : (
                  <Square size={18} className="text-navy-300 dark:text-navy-600 shrink-0" />
                )}
                <span
                  className={cn(
                    "text-body-sm",
                    checked
                      ? "text-navy-700 dark:text-navy-300"
                      : "text-navy-500 dark:text-navy-400"
                  )}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Save */}
      <div className="flex justify-end">
        <Button variant="primary" onClick={handleSave} loading={saving} icon={saving ? undefined : <Save />}>
          {saving ? "Saving..." : "Save Privacy Settings"}
        </Button>
      </div>
    </motion.div>
  );
}
