"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield,
  Download,
  Trash2,
  Eye,
  ToggleLeft,
  ToggleRight,
  AlertTriangle,
  CheckCircle,
  Loader2,
  ArrowLeft,
  Database,
  Clock,
  Activity,
  Monitor,
  Globe,
  MessageSquare,
  FileText,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import Header from "@/components/layout/Header";
import MobileNav from "@/components/layout/MobileNav";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
import toast from "react-hot-toast";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const CONSENT_KEY = "gharsetu_consent";

interface ConsentPreferences {
  essential: boolean;
  analytics: boolean;
  marketing: boolean;
  accepted: boolean;
  date: string;
}

interface DataSummary {
  listings: number;
  conversations: number;
  notifications: number;
  analyticsEvents: number;
  sessions: number;
  deviceLogs: number;
}

function getStoredConsent(): ConsentPreferences | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default function PrivacySettingsPage() {
  const router = useRouter();
  const { user, loading: authLoading, language } = useAuth();

  const [consent, setConsent] = useState<ConsentPreferences | null>(null);
  const [analytics, setAnalytics] = useState(true);
  const [marketing, setMarketing] = useState(false);
  const [savingConsent, setSavingConsent] = useState(false);

  const [exporting, setExporting] = useState(false);
  const [exportReady, setExportReady] = useState(false);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteReason, setDeleteReason] = useState("");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  const [summary, setSummary] = useState<DataSummary | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);

  const isHi = language === "hi";

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login?callbackUrl=/profile/privacy");
    }
  }, [authLoading, user, router]);

  // Load consent preferences
  useEffect(() => {
    const stored = getStoredConsent();
    if (stored) {
      setConsent(stored);
      setAnalytics(stored.analytics);
      setMarketing(stored.marketing);
    }
  }, []);

  // Load data summary counts
  const loadSummary = useCallback(async () => {
    if (!user) return;
    setLoadingSummary(true);
    try {
      const res = await fetch(`${basePath}/api/users/${user.id}?include=summary`);
      if (res.ok) {
        const data = await res.json();
        // Build summary from available data or show defaults
        setSummary({
          listings: data.data?.listingsCount ?? 0,
          conversations: data.data?.conversationsCount ?? 0,
          notifications: data.data?.notificationsCount ?? 0,
          analyticsEvents: data.data?.analyticsEventsCount ?? 0,
          sessions: data.data?.sessionsCount ?? 0,
          deviceLogs: data.data?.deviceLogsCount ?? 0,
        });
      }
    } catch {
      // Ignore - summary is non-critical
    } finally {
      setLoadingSummary(false);
    }
  }, [user]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  // Save consent preferences
  const handleSaveConsent = async () => {
    setSavingConsent(true);
    try {
      const prefs: ConsentPreferences = {
        essential: true,
        analytics,
        marketing,
        accepted: analytics,
        date: new Date().toISOString(),
      };
      localStorage.setItem(CONSENT_KEY, JSON.stringify(prefs));
      setConsent(prefs);

      // Sync to server
      await fetch(`${basePath}/api/analytics/consent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prefs),
      });

      toast.success(
        isHi ? "सहमति प्राथमिकताएं सहेजी गईं" : "Consent preferences saved"
      );
    } catch {
      toast.error(
        isHi ? "सहमति सहेजने में विफल" : "Failed to save consent"
      );
    } finally {
      setSavingConsent(false);
    }
  };

  // Request data export
  const handleExport = async () => {
    if (!user) return;
    setExporting(true);
    try {
      const res = await fetch(
        `${basePath}/api/users/${user.id}/data-export`
      );
      if (res.status === 429) {
        toast.error(
          isHi
            ? "आपने पहले ही आज एक निर्यात का अनुरोध किया है। कृपया 24 घंटे बाद पुनः प्रयास करें।"
            : "You have already requested an export today. Please try again after 24 hours."
        );
        return;
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Export failed");
      }

      // Download the JSON file
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `gharsetu-data-export-${user.id}-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      setExportReady(true);
      toast.success(
        isHi ? "डेटा निर्यात डाउनलोड हो रहा है" : "Data export downloading"
      );
    } catch (err: any) {
      toast.error(err.message || (isHi ? "निर्यात विफल" : "Export failed"));
    } finally {
      setExporting(false);
    }
  };

  // Request account deletion
  const handleDelete = async () => {
    if (!user) return;
    if (deleteConfirmText !== "DELETE") {
      toast.error(
        isHi
          ? 'कृपया पुष्टि के लिए "DELETE" टाइप करें'
          : 'Please type "DELETE" to confirm'
      );
      return;
    }

    setDeleting(true);
    try {
      const res = await fetch(
        `${basePath}/api/users/${user.id}/data-delete`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            confirm: true,
            reason: deleteReason || undefined,
          }),
        }
      );

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Deletion failed");
      }

      toast.success(
        isHi
          ? "आपका खाता और डेटा हटा दिया गया है"
          : "Your account and data have been deleted"
      );

      // Clear local storage and redirect
      localStorage.removeItem(CONSENT_KEY);
      localStorage.removeItem("gharsetu_lang");
      setTimeout(() => {
        window.location.href = "/";
      }, 2000);
    } catch (err: any) {
      toast.error(err.message || (isHi ? "हटाना विफल" : "Deletion failed"));
    } finally {
      setDeleting(false);
    }
  };

  if (authLoading || !user) {
    return (
      <>
        <Header />
        <main className="min-h-screen bg-navy-50 dark:bg-navy-950 pt-20 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-accent-500" />
        </main>
        <MobileNav />
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-navy-50 dark:bg-navy-950 pb-24 pt-20">
        <div className="max-w-2xl mx-auto px-4 sm:px-6">
          {/* Back link */}
          <button
            onClick={() => router.push("/profile")}
            className="inline-flex items-center gap-1.5 text-sm text-navy-600 dark:text-accent-400 hover:underline mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            {isHi ? "प्रोफ़ाइल पर वापस जाएं" : "Back to Profile"}
          </button>

          {/* Page header */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-2xl bg-accent-50 dark:bg-accent-900/30 flex items-center justify-center">
                <Shield className="w-6 h-6 text-accent-600 dark:text-accent-400" />
              </div>
              <div>
                <h1 className="text-heading-sm font-bold text-navy-900 dark:text-navy-100">
                  {isHi ? "गोपनीयता सेटिंग्स" : "Privacy Settings"}
                </h1>
                <p className="text-caption text-navy-500 dark:text-navy-400">
                  {isHi
                    ? "अपना डेटा और सहमति प्राथमिकताएं प्रबंधित करें"
                    : "Manage your data and consent preferences"}
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="space-y-6"
          >
            {/* 1. Consent Preferences */}
            <motion.div
              variants={staggerItem}
              className="bg-white dark:bg-navy-900 border border-navy-100 dark:border-navy-800 rounded-2xl p-5"
            >
              <h2 className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 mb-1">
                {isHi ? "सहमति प्राथमिकताएं" : "Consent Preferences"}
              </h2>
              <p className="text-caption text-navy-500 dark:text-navy-400 mb-4">
                {isHi
                  ? "चुनें कि हम आपके डेटा का उपयोग कैसे कर सकते हैं"
                  : "Choose how we can use your data"}
              </p>

              {consent && (
                <div className="mb-4 p-3 bg-navy-50 dark:bg-navy-800/50 rounded-xl text-caption text-navy-500 dark:text-navy-400">
                  {isHi ? "अंतिम बार अपडेट किया गया: " : "Last updated: "}
                  {new Date(consent.date).toLocaleDateString(
                    isHi ? "hi-IN" : "en-IN",
                    {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    }
                  )}
                </div>
              )}

              <div className="space-y-4">
                {/* Essential - always on */}
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-body-sm font-medium text-navy-800 dark:text-navy-200">
                      {isHi ? "आवश्यक (हमेशा सक्रिय)" : "Essential (always active)"}
                    </span>
                    <p className="text-caption text-navy-400 dark:text-navy-500">
                      {isHi
                        ? "लॉगिन, सुरक्षा, और बुनियादी कार्यक्षमता"
                        : "Login, security, and basic functionality"}
                    </p>
                  </div>
                  <div className="w-11 h-6 rounded-full bg-accent-500 opacity-60 cursor-not-allowed relative">
                    <div className="absolute right-0.5 top-0.5 w-5 h-5 rounded-full bg-white" />
                  </div>
                </div>

                {/* Analytics */}
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-body-sm font-medium text-navy-800 dark:text-navy-200">
                      {isHi ? "विश्लेषण" : "Analytics"}
                    </span>
                    <p className="text-caption text-navy-400 dark:text-navy-500">
                      {isHi
                        ? "हमें यह समझने में मदद करता है कि आप साइट का उपयोग कैसे करते हैं"
                        : "Helps us understand how you use the site"}
                    </p>
                  </div>
                  <button
                    onClick={() => setAnalytics(!analytics)}
                    className={`w-11 h-6 rounded-full relative transition-colors ${
                      analytics
                        ? "bg-accent-500"
                        : "bg-navy-300 dark:bg-navy-600"
                    }`}
                  >
                    <div
                      className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                        analytics ? "right-0.5" : "left-0.5"
                      }`}
                    />
                  </button>
                </div>

                {/* Marketing */}
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-body-sm font-medium text-navy-800 dark:text-navy-200">
                      {isHi ? "मार्केटिंग" : "Marketing"}
                    </span>
                    <p className="text-caption text-navy-400 dark:text-navy-500">
                      {isHi
                        ? "व्यक्तिगत सिफारिशें और प्रचार"
                        : "Personalized recommendations and promotions"}
                    </p>
                  </div>
                  <button
                    onClick={() => setMarketing(!marketing)}
                    className={`w-11 h-6 rounded-full relative transition-colors ${
                      marketing
                        ? "bg-accent-500"
                        : "bg-navy-300 dark:bg-navy-600"
                    }`}
                  >
                    <div
                      className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                        marketing ? "right-0.5" : "left-0.5"
                      }`}
                    />
                  </button>
                </div>
              </div>

              <button
                onClick={handleSaveConsent}
                disabled={savingConsent}
                className="mt-4 px-5 py-2 rounded-xl bg-accent-500 text-white text-body-sm font-semibold hover:bg-accent-600 transition-colors disabled:opacity-50"
              >
                {savingConsent ? (
                  <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                ) : null}
                {isHi ? "प्राथमिकताएं सहेजें" : "Save Preferences"}
              </button>
            </motion.div>

            {/* 2. Data Summary */}
            <motion.div
              variants={staggerItem}
              className="bg-white dark:bg-navy-900 border border-navy-100 dark:border-navy-800 rounded-2xl p-5"
            >
              <h2 className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 mb-1">
                {isHi ? "आपका डेटा सारांश" : "Your Data Summary"}
              </h2>
              <p className="text-caption text-navy-500 dark:text-navy-400 mb-4">
                {isHi
                  ? "हमारे पास आपके बारे में क्या डेटा है"
                  : "What data we hold about you"}
              </p>

              {loadingSummary ? (
                <div className="flex items-center justify-center py-6">
                  <Loader2 className="w-6 h-6 animate-spin text-accent-500" />
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    {
                      icon: <FileText className="w-4 h-4" />,
                      label: isHi ? "लिस्टिंग" : "Listings",
                      count: summary?.listings ?? "-",
                    },
                    {
                      icon: <MessageSquare className="w-4 h-4" />,
                      label: isHi ? "वार्तालाप" : "Conversations",
                      count: summary?.conversations ?? "-",
                    },
                    {
                      icon: <Activity className="w-4 h-4" />,
                      label: isHi ? "एनालिटिक्स इवेंट" : "Analytics Events",
                      count: summary?.analyticsEvents ?? "-",
                    },
                    {
                      icon: <Clock className="w-4 h-4" />,
                      label: isHi ? "सत्र" : "Sessions",
                      count: summary?.sessions ?? "-",
                    },
                    {
                      icon: <Monitor className="w-4 h-4" />,
                      label: isHi ? "डिवाइस लॉग" : "Device Logs",
                      count: summary?.deviceLogs ?? "-",
                    },
                    {
                      icon: <Globe className="w-4 h-4" />,
                      label: isHi ? "सूचनाएं" : "Notifications",
                      count: summary?.notifications ?? "-",
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center gap-2.5 p-3 bg-navy-50 dark:bg-navy-800/50 rounded-xl"
                    >
                      <div className="text-accent-500">{item.icon}</div>
                      <div>
                        <div className="text-heading-sm font-bold text-navy-900 dark:text-navy-100">
                          {item.count}
                        </div>
                        <div className="text-micro text-navy-500 dark:text-navy-400">
                          {item.label}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>

            {/* 3. Data Export */}
            <motion.div
              variants={staggerItem}
              className="bg-white dark:bg-navy-900 border border-navy-100 dark:border-navy-800 rounded-2xl p-5"
            >
              <h2 className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 mb-1">
                {isHi ? "डेटा निर्यात" : "Data Export"}
              </h2>
              <p className="text-caption text-navy-500 dark:text-navy-400 mb-4">
                {isHi
                  ? "DPDP अधिनियम 2023 की धारा 11 के तहत, आपको अपने सभी डेटा की प्रतिलिपि प्राप्त करने का अधिकार है।"
                  : "Under Section 11 of the DPDP Act 2023, you have the right to receive a copy of all your data."}
              </p>

              <div className="p-3 bg-navy-50 dark:bg-navy-800/50 rounded-xl text-caption text-navy-500 dark:text-navy-400 mb-4">
                {isHi
                  ? "निर्यात में शामिल है: प्रोफ़ाइल, लिस्टिंग, संदेश, एनालिटिक्स, सत्र, डिवाइस लॉग, सूचनाएं, सहायता टिकट। प्रति 24 घंटे में 1 निर्यात की सीमा।"
                  : "Export includes: profile, listings, messages, analytics events (12 months), sessions, device logs, notifications, support tickets. Limited to 1 export per 24 hours."}
              </div>

              <button
                onClick={handleExport}
                disabled={exporting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent-500 text-white text-body-sm font-semibold hover:bg-accent-600 transition-colors disabled:opacity-50"
              >
                {exporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                {exporting
                  ? isHi
                    ? "निर्यात हो रहा है..."
                    : "Exporting..."
                  : isHi
                  ? "अपना डेटा डाउनलोड करें"
                  : "Download Your Data"}
              </button>

              {exportReady && (
                <div className="mt-3 flex items-center gap-2 text-caption text-green-600 dark:text-green-400">
                  <CheckCircle className="w-4 h-4" />
                  {isHi
                    ? "निर्यात सफलतापूर्वक डाउनलोड हुआ"
                    : "Export downloaded successfully"}
                </div>
              )}
            </motion.div>

            {/* 4. Account Deletion */}
            <motion.div
              variants={staggerItem}
              className="bg-white dark:bg-navy-900 border border-red-200 dark:border-red-900/50 rounded-2xl p-5"
            >
              <h2 className="text-body-sm font-semibold text-red-700 dark:text-red-400 mb-1">
                {isHi ? "खाता हटाएं" : "Delete Account"}
              </h2>
              <p className="text-caption text-navy-500 dark:text-navy-400 mb-4">
                {isHi
                  ? "DPDP अधिनियम 2023 की धारा 12 के तहत, आपको अपने सभी व्यक्तिगत डेटा को हटाने का अनुरोध करने का अधिकार है। यह क्रिया अपरिवर्तनीय है।"
                  : "Under Section 12 of the DPDP Act 2023, you have the right to request erasure of all your personal data. This action is irreversible."}
              </p>

              <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30 rounded-xl mb-4">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                  <div className="text-caption text-red-700 dark:text-red-300 space-y-1">
                    <p className="font-medium">
                      {isHi ? "चेतावनी:" : "Warning:"}
                    </p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      <li>
                        {isHi
                          ? "आपकी सभी लिस्टिंग अनामित और समाप्त हो जाएंगी"
                          : "All your listings will be anonymized and expired"}
                      </li>
                      <li>
                        {isHi
                          ? "आपके सभी संदेश अनामित हो जाएंगे"
                          : "All your messages will be anonymized"}
                      </li>
                      <li>
                        {isHi
                          ? "आपका प्रोफ़ाइल, सत्र, एनालिटिक्स, और डिवाइस लॉग स्थायी रूप से हटा दिए जाएंगे"
                          : "Your profile, sessions, analytics, and device logs will be permanently deleted"}
                      </li>
                      <li>
                        {isHi
                          ? "यह क्रिया पूर्ववत नहीं की जा सकती"
                          : "This action cannot be undone"}
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setShowDeleteModal(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border-2 border-red-500 text-red-600 dark:text-red-400 text-body-sm font-semibold hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                {isHi
                  ? "खाता हटाने का अनुरोध करें"
                  : "Request Account Deletion"}
              </button>
            </motion.div>

            {/* Privacy Policy link */}
            <motion.div variants={staggerItem} className="text-center pb-4">
              <a
                href="/privacy"
                className="text-caption text-accent-600 dark:text-accent-400 hover:underline"
              >
                {isHi
                  ? "पूरी गोपनीयता नीति पढ़ें"
                  : "Read our full Privacy Policy"}
              </a>
            </motion.div>
          </motion.div>
        </div>

        {/* Delete Confirmation Modal */}
        <AnimatePresence>
          {showDeleteModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
              onClick={() => !deleting && setShowDeleteModal(false)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white dark:bg-navy-900 rounded-2xl p-6 max-w-md w-full shadow-elevated"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
                  </div>
                  <h3 className="text-body-sm font-bold text-navy-900 dark:text-navy-100">
                    {isHi ? "खाता हटाने की पुष्टि" : "Confirm Account Deletion"}
                  </h3>
                </div>

                <p className="text-caption text-navy-600 dark:text-navy-400 mb-4">
                  {isHi
                    ? 'यह आपके सभी डेटा को स्थायी रूप से हटा देगा। पुष्टि करने के लिए नीचे "DELETE" टाइप करें।'
                    : 'This will permanently delete all your data. Type "DELETE" below to confirm.'}
                </p>

                <div className="space-y-3 mb-5">
                  <div>
                    <label className="block text-caption font-medium text-navy-700 dark:text-navy-300 mb-1">
                      {isHi ? "कारण (वैकल्पिक)" : "Reason (optional)"}
                    </label>
                    <input
                      type="text"
                      value={deleteReason}
                      onChange={(e) => setDeleteReason(e.target.value)}
                      placeholder={
                        isHi
                          ? "आप क्यों छोड़ रहे हैं?"
                          : "Why are you leaving?"
                      }
                      className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50 dark:bg-navy-800 text-body-sm text-navy-900 dark:text-navy-100 focus:outline-none focus:ring-2 focus:ring-accent-500"
                    />
                  </div>

                  <div>
                    <label className="block text-caption font-medium text-navy-700 dark:text-navy-300 mb-1">
                      {isHi
                        ? 'पुष्टि करने के लिए "DELETE" टाइप करें'
                        : 'Type "DELETE" to confirm'}
                    </label>
                    <input
                      type="text"
                      value={deleteConfirmText}
                      onChange={(e) =>
                        setDeleteConfirmText(e.target.value.toUpperCase())
                      }
                      placeholder="DELETE"
                      className="w-full px-3 py-2 rounded-xl border border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/20 text-body-sm text-navy-900 dark:text-navy-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setShowDeleteModal(false);
                      setDeleteConfirmText("");
                      setDeleteReason("");
                    }}
                    disabled={deleting}
                    className="flex-1 px-4 py-2 rounded-xl border border-navy-200 dark:border-navy-700 text-body-sm font-medium text-navy-600 dark:text-navy-400 hover:bg-navy-50 dark:hover:bg-navy-800 transition-colors disabled:opacity-50"
                  >
                    {isHi ? "रद्द करें" : "Cancel"}
                  </button>
                  <button
                    onClick={handleDelete}
                    disabled={deleting || deleteConfirmText !== "DELETE"}
                    className="flex-1 px-4 py-2 rounded-xl bg-red-600 text-white text-body-sm font-semibold hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {deleting ? (
                      <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                    ) : null}
                    {deleting
                      ? isHi
                        ? "हटाया जा रहा है..."
                        : "Deleting..."
                      : isHi
                      ? "स्थायी रूप से हटाएं"
                      : "Permanently Delete"}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      <MobileNav />
    </>
  );
}
