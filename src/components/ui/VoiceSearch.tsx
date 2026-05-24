"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, X } from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import {
  isVoiceSupported,
  startVoiceRecognition,
  getVoiceLangPref,
  setVoiceLangPref,
  type VoiceLang,
  type VoiceSearchResult,
} from "@/lib/voice-search";

interface VoiceSearchProps {
  onResult: (transcript: string) => void;
  searchPage?: string;
  className?: string;
}

export default function VoiceSearch({ onResult, searchPage = "home", className }: VoiceSearchProps) {
  const { language } = useAuth();
  const isHindi = language === "hi";
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [voiceLang, setVoiceLang] = useState<VoiceLang>("en");
  const [showOverlay, setShowOverlay] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setSupported(isVoiceSupported());
    setVoiceLang(getVoiceLangPref());
  }, []);

  const logVoiceSearch = useCallback(
    async (result: VoiceSearchResult) => {
      try {
        const ua = navigator.userAgent;
        await fetch("/api/voice-log", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            transcript: result.transcript,
            alternatives: result.alternatives,
            confidence: result.confidence,
            languageRequested: result.language,
            duration: result.duration,
            status: result.status,
            errorType: result.errorType,
            errorMessage: result.errorMessage,
            searchPage,
            device: {
              type: /Mobile|Android/.test(ua) ? "mobile" : /Tablet|iPad/.test(ua) ? "tablet" : "desktop",
              os: /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Windows/.test(ua) ? "Windows" : /Mac/.test(ua) ? "macOS" : "Other",
              browser: /Edg/.test(ua) ? "Edge" : /Chrome/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : /Firefox/.test(ua) ? "Firefox" : "Other",
              browserVersion: (ua.match(/(?:Chrome|Safari|Firefox|Edg)\/(\d+)/) || [])[1] || "",
            },
          }),
        });
      } catch {}
    },
    [searchPage]
  );

  const startListening = useCallback(async () => {
    // HTTPS check — Web Speech API requires secure context in production
    if (typeof window !== "undefined" && !window.isSecureContext) {
      const host = window.location.hostname;
      const isLocal = host === "localhost" || host === "127.0.0.1" || host.startsWith("192.168.") || host.startsWith("10.");
      if (!isLocal) {
        toast.error(
          isHindi
            ? "वॉइस सर्च के लिए HTTPS आवश्यक है। कृपया टाइप करके खोजें।"
            : "Voice search requires a secure (HTTPS) connection. Please type your search instead."
        );
        return;
      }
    }

    // Check microphone permission
    try {
      const permission = await navigator.permissions.query({ name: "microphone" as PermissionName });
      if (permission.state === "denied") {
        toast.error(isHindi ? "माइक्रोफ़ोन अनुमति नहीं दी गई" : "Microphone access denied. Enable in browser settings.");
        return;
      }
    } catch {}

    setShowOverlay(true);
    setInterimText("");

    const stop = startVoiceRecognition(voiceLang, isHindi, {
      onStart: () => setListening(true),
      onInterim: (text) => setInterimText(text),
      onResult: (result) => {
        setListening(false);
        setShowOverlay(false);
        setInterimText("");
        logVoiceSearch(result);

        if (result.status === "success" && result.transcript) {
          onResult(result.transcript);
          toast.success(
            isHindi
              ? `खोजा: "${result.transcript}"`
              : `Searched for: "${result.transcript}"`,
            { duration: 2000 }
          );
        } else if (result.status !== "cancelled") {
          toast.error(
            result.errorMessage ||
              (isHindi ? "वॉइस सर्च विफल। कृपया टाइप करें।" : "Voice search failed. Try typing instead.")
          );
        }
      },
      onEnd: () => setListening(false),
    });

    stopRef.current = stop;
  }, [voiceLang, isHindi, logVoiceSearch, onResult]);

  const cancelListening = useCallback(() => {
    stopRef.current?.();
    stopRef.current = null;
    setListening(false);
    setShowOverlay(false);
    setInterimText("");
  }, []);

  const toggleLang = useCallback(() => {
    const next: VoiceLang = voiceLang === "en" ? "hi" : "en";
    setVoiceLang(next);
    setVoiceLangPref(next);
  }, [voiceLang]);

  if (!supported) return null;

  return (
    <>
      {/* Mic Button */}
      <button
        type="button"
        onClick={startListening}
        className={cn(
          "flex items-center justify-center w-10 h-10 rounded-full transition-colors shrink-0",
          listening
            ? "text-red-500"
            : "text-navy-400 hover:text-accent-500 hover:bg-accent-50 dark:hover:bg-accent-900/20",
          className
        )}
        aria-label={isHindi ? "वॉइस सर्च" : "Voice search"}
      >
        <Mic className="w-5 h-5" />
      </button>

      {/* Listening Overlay */}
      <AnimatePresence>
        {showOverlay && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={cancelListening}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className="bg-white dark:bg-navy-900 rounded-3xl shadow-elevated p-8 max-w-sm w-full text-center"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Animated Mic with Pulse Rings */}
              <div className="relative w-24 h-24 mx-auto mb-6">
                {listening && (
                  <>
                    <motion.div
                      className="absolute inset-0 rounded-full border-2 border-red-400"
                      animate={{ scale: [1, 1.8], opacity: [0.6, 0] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    />
                    <motion.div
                      className="absolute inset-0 rounded-full border-2 border-red-300"
                      animate={{ scale: [1, 2.2], opacity: [0.4, 0] }}
                      transition={{ duration: 1.5, repeat: Infinity, delay: 0.3 }}
                    />
                  </>
                )}
                <motion.div
                  className={cn(
                    "w-24 h-24 rounded-full flex items-center justify-center",
                    listening ? "bg-red-50 dark:bg-red-900/30" : "bg-navy-100 dark:bg-navy-800"
                  )}
                  animate={listening ? { scale: [1, 1.1, 1] } : { scale: 1 }}
                  transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                >
                  <Mic
                    className={cn("w-10 h-10", listening ? "text-red-500" : "text-navy-400")}
                  />
                </motion.div>
              </div>

              {/* Status Text */}
              <p className="text-h3 font-semibold text-navy-900 dark:text-navy-100 mb-2">
                {listening
                  ? isHindi ? "सुन रहा है..." : "Listening..."
                  : isHindi ? "शुरू हो रहा है..." : "Starting..."}
              </p>

              {/* Interim Transcript */}
              {interimText && (
                <motion.p
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-body text-navy-600 dark:text-navy-300 mb-4 min-h-[28px]"
                >
                  &ldquo;{interimText}&rdquo;
                </motion.p>
              )}

              {!interimText && (
                <p className="text-body-sm text-navy-400 mb-4 min-h-[28px]">
                  {isHindi ? "अभी बोलें..." : "Speak now..."}
                </p>
              )}

              {/* Language Toggle */}
              <div className="flex items-center justify-center gap-2 mb-5">
                <button
                  type="button"
                  onClick={toggleLang}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-body-sm font-medium transition-colors",
                    voiceLang === "en"
                      ? "bg-accent-500 text-white"
                      : "bg-navy-100 dark:bg-navy-800 text-navy-600 dark:text-navy-400"
                  )}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={toggleLang}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-body-sm font-medium transition-colors",
                    voiceLang === "hi"
                      ? "bg-accent-500 text-white"
                      : "bg-navy-100 dark:bg-navy-800 text-navy-600 dark:text-navy-400"
                  )}
                >
                  हिंदी
                </button>
              </div>

              {/* Cancel Button */}
              <button
                type="button"
                onClick={cancelListening}
                className="flex items-center justify-center gap-2 mx-auto px-5 py-2 rounded-xl text-body-sm font-medium text-navy-600 dark:text-navy-400 hover:bg-navy-50 dark:hover:bg-navy-800 transition-colors"
              >
                <X className="w-4 h-4" />
                {isHindi ? "रद्द करें" : "Cancel"}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
