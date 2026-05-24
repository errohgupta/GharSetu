"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, X, ChevronDown, ChevronUp } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

const CONSENT_KEY = "gharsetu_consent";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

interface ConsentPreferences {
  essential: boolean; // always true
  analytics: boolean;
  marketing: boolean;
  accepted: boolean;
  date: string;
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

function sendConsentToServer(prefs: ConsentPreferences): void {
  try {
    const body = JSON.stringify(prefs);
    if (navigator.sendBeacon) {
      navigator.sendBeacon(`${basePath}/api/analytics/consent`, body);
    } else {
      fetch(`${basePath}/api/analytics/consent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {}
}

export default function ConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [analytics, setAnalytics] = useState(true);
  const [marketing, setMarketing] = useState(false);
  const { language } = useAuth();

  useEffect(() => {
    try {
      const consent = getStoredConsent();
      if (!consent) {
        const timer = setTimeout(() => setVisible(true), 1500);
        return () => clearTimeout(timer);
      }
    } catch {
      const timer = setTimeout(() => setVisible(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const saveConsent = useCallback((prefs: ConsentPreferences) => {
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify(prefs));
    } catch {}
    sendConsentToServer(prefs);
    setVisible(false);
  }, []);

  const acceptAll = () => {
    saveConsent({
      essential: true,
      analytics: true,
      marketing: true,
      accepted: true,
      date: new Date().toISOString(),
    });
  };

  const savePreferences = () => {
    saveConsent({
      essential: true,
      analytics,
      marketing,
      accepted: analytics, // considered "accepted" if analytics is on
      date: new Date().toISOString(),
    });
  };

  const essentialOnly = () => {
    saveConsent({
      essential: true,
      analytics: false,
      marketing: false,
      accepted: false,
      date: new Date().toISOString(),
    });
  };

  const t = {
    title: language === "hi" ? "गोपनीयता और डेटा सहमति" : "Privacy & Data Consent",
    description:
      language === "hi"
        ? "घरसेतु आपके अनुभव को बेहतर बनाने और प्लेटफ़ॉर्म सुरक्षा के लिए कुकीज़, डिवाइस जानकारी, और स्थान डेटा एकत्र करता है। DPDP अधिनियम 2023 के अनुसार, आप अपनी प्राथमिकताएं चुन सकते हैं।"
        : "GharSetu collects cookies, device information, and location data to improve your experience and ensure platform security. Under the DPDP Act 2023, you can choose your preferences.",
    accept: language === "hi" ? "सब स्वीकार करें" : "Accept All",
    essentialOnly: language === "hi" ? "केवल आवश्यक" : "Essential Only",
    manage: language === "hi" ? "प्राथमिकताएं प्रबंधित करें" : "Manage Preferences",
    save: language === "hi" ? "सेटिंग सेव करें" : "Save Preferences",
    learn: language === "hi" ? "और जानें" : "Learn more",
    essentialLabel: language === "hi" ? "आवश्यक (हमेशा सक्रिय)" : "Essential (always active)",
    essentialDesc:
      language === "hi"
        ? "लॉगिन, सुरक्षा, और बुनियादी कार्यक्षमता के लिए"
        : "Required for login, security, and basic functionality",
    analyticsLabel: language === "hi" ? "विश्लेषण" : "Analytics",
    analyticsDesc:
      language === "hi"
        ? "हमें यह समझने में मदद करता है कि आप साइट का उपयोग कैसे करते हैं"
        : "Helps us understand how you use the site",
    marketingLabel: language === "hi" ? "मार्केटिंग" : "Marketing",
    marketingDesc:
      language === "hi"
        ? "व्यक्तिगत सिफारिशें और प्रचार"
        : "Personalized recommendations and promotions",
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="fixed bottom-0 inset-x-0 z-[60] p-4 sm:p-6 pointer-events-none"
        >
          <div className="mx-auto max-w-3xl rounded-2xl bg-white dark:bg-navy-900 border border-navy-200 dark:border-navy-700 shadow-elevated p-5 pointer-events-auto">
            <div className="flex items-start gap-3">
              {/* Icon */}
              <div className="w-10 h-10 rounded-xl bg-accent-50 dark:bg-accent-900/30 flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5 text-accent-600 dark:text-accent-400" />
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <h3 className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 mb-1">
                  {t.title}
                </h3>
                <p className="text-caption text-navy-500 dark:text-navy-400 leading-relaxed">
                  {t.description}
                </p>

                {/* Preferences panel */}
                <AnimatePresence>
                  {showPrefs && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 space-y-2.5 border-t border-navy-100 dark:border-navy-800 pt-3">
                        {/* Essential - always on */}
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-caption font-medium text-navy-800 dark:text-navy-200">
                              {t.essentialLabel}
                            </span>
                            <p className="text-micro text-navy-400 dark:text-navy-500">
                              {t.essentialDesc}
                            </p>
                          </div>
                          <div className="w-10 h-5 rounded-full bg-accent-500 opacity-60 cursor-not-allowed relative">
                            <div className="absolute right-0.5 top-0.5 w-4 h-4 rounded-full bg-white" />
                          </div>
                        </div>

                        {/* Analytics toggle */}
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-caption font-medium text-navy-800 dark:text-navy-200">
                              {t.analyticsLabel}
                            </span>
                            <p className="text-micro text-navy-400 dark:text-navy-500">
                              {t.analyticsDesc}
                            </p>
                          </div>
                          <button
                            onClick={() => setAnalytics(!analytics)}
                            className={`w-10 h-5 rounded-full relative transition-colors ${
                              analytics ? "bg-accent-500" : "bg-navy-300 dark:bg-navy-600"
                            }`}
                          >
                            <div
                              className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                                analytics ? "right-0.5" : "left-0.5"
                              }`}
                            />
                          </button>
                        </div>

                        {/* Marketing toggle */}
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-caption font-medium text-navy-800 dark:text-navy-200">
                              {t.marketingLabel}
                            </span>
                            <p className="text-micro text-navy-400 dark:text-navy-500">
                              {t.marketingDesc}
                            </p>
                          </div>
                          <button
                            onClick={() => setMarketing(!marketing)}
                            className={`w-10 h-5 rounded-full relative transition-colors ${
                              marketing ? "bg-accent-500" : "bg-navy-300 dark:bg-navy-600"
                            }`}
                          >
                            <div
                              className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                                marketing ? "right-0.5" : "left-0.5"
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Buttons */}
                <div className="flex flex-wrap items-center gap-2.5 mt-3">
                  {showPrefs ? (
                    <button
                      onClick={savePreferences}
                      className="px-4 py-1.5 rounded-xl bg-accent-500 text-white text-body-sm font-semibold hover:bg-accent-600 transition-colors"
                    >
                      {t.save}
                    </button>
                  ) : (
                    <button
                      onClick={acceptAll}
                      className="px-4 py-1.5 rounded-xl bg-accent-500 text-white text-body-sm font-semibold hover:bg-accent-600 transition-colors"
                    >
                      {t.accept}
                    </button>
                  )}
                  <button
                    onClick={essentialOnly}
                    className="px-4 py-1.5 rounded-xl border border-navy-200 dark:border-navy-700 text-body-sm font-medium text-navy-600 dark:text-navy-400 hover:bg-navy-50 dark:hover:bg-navy-800 transition-colors"
                  >
                    {t.essentialOnly}
                  </button>
                  <button
                    onClick={() => setShowPrefs(!showPrefs)}
                    className="flex items-center gap-1 text-caption text-accent-600 dark:text-accent-400 hover:underline"
                  >
                    {t.manage}
                    {showPrefs ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </button>
                  <a
                    href="/privacy"
                    className="text-caption text-accent-600 dark:text-accent-400 hover:underline"
                  >
                    {t.learn}
                  </a>
                </div>
              </div>

              {/* Close button */}
              <button
                onClick={essentialOnly}
                className="p-1 rounded-lg text-navy-400 hover:text-navy-600 dark:hover:text-navy-300 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
