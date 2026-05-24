"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Cookie, X, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";

const CONSENT_KEY = "gharsetu_consent";

export default function ConsentBanner() {
  const [visible, setVisible] = useState(false);
  const { language } = useAuth();

  useEffect(() => {
    try {
      const consent = localStorage.getItem(CONSENT_KEY);
      if (!consent) {
        const timer = setTimeout(() => setVisible(true), 1500);
        return () => clearTimeout(timer);
      }
    } catch {
      // localStorage unavailable (private browsing) — show banner
      const timer = setTimeout(() => setVisible(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const accept = () => {
    try { localStorage.setItem(CONSENT_KEY, JSON.stringify({ accepted: true, date: new Date().toISOString() })); } catch {}
    setVisible(false);
  };

  const decline = () => {
    try { localStorage.setItem(CONSENT_KEY, JSON.stringify({ accepted: false, date: new Date().toISOString() })); } catch {}
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="fixed bottom-0 inset-x-0 z-[60] p-4 sm:p-6"
        >
          <div className="mx-auto max-w-3xl rounded-2xl bg-white dark:bg-navy-900 border border-navy-200 dark:border-navy-700 shadow-elevated p-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent-50 dark:bg-accent-900/30 flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5 text-accent-600 dark:text-accent-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 mb-1">
                  {language === "hi" ? "गोपनीयता और डेटा सहमति" : "Privacy & Data Consent"}
                </h3>
                <p className="text-caption text-navy-500 dark:text-navy-400 leading-relaxed">
                  {language === "hi"
                    ? "घरसेतु आपके अनुभव को बेहतर बनाने और प्लेटफ़ॉर्म सुरक्षा के लिए कुकीज़, डिवाइस जानकारी, और स्थान डेटा एकत्र करता है। \"स्वीकार करें\" पर क्लिक करके, आप हमारी गोपनीयता नीति से सहमत होते हैं।"
                    : "GharSetu collects cookies, device information, and location data to improve your experience and ensure platform security. By clicking \"Accept\", you agree to our Privacy Policy."}
                </p>
                <div className="flex items-center gap-3 mt-3">
                  <button
                    onClick={accept}
                    className="px-4 py-1.5 rounded-xl bg-accent-500 text-white text-body-sm font-semibold hover:bg-accent-600 transition-colors"
                  >
                    {language === "hi" ? "स्वीकार करें" : "Accept"}
                  </button>
                  <button
                    onClick={decline}
                    className="px-4 py-1.5 rounded-xl border border-navy-200 dark:border-navy-700 text-body-sm font-medium text-navy-600 dark:text-navy-400 hover:bg-navy-50 dark:hover:bg-navy-800 transition-colors"
                  >
                    {language === "hi" ? "केवल आवश्यक" : "Essential Only"}
                  </button>
                  <a
                    href="/privacy"
                    className="text-caption text-accent-600 dark:text-accent-400 hover:underline"
                  >
                    {language === "hi" ? "और जानें" : "Learn more"}
                  </a>
                </div>
              </div>
              <button
                onClick={decline}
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
