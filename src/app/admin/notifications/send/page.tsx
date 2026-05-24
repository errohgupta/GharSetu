"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell,
  Send,
  Users,
  User,
  Layers,
  Mail,
  Smartphone,
  MessageSquare,
  Clock,
  Search,
  X,
  CheckCircle,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  staggerContainer,
  staggerItem,
  fadeInUp,
  modalVariants,
  overlayVariants,
} from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ─── Templates ──────────────────────────────────────────────────────────────

const TEMPLATES = [
  {
    id: "welcome",
    name: "Welcome Message",
    title: "Welcome to GharSetu!",
    message:
      "Thank you for joining GharSetu. Start exploring listings near you and find great deals today.",
  },
  {
    id: "new-feature",
    name: "New Feature Announcement",
    title: "New Feature: Voice Search",
    message:
      "You can now search for listings using voice commands! Tap the microphone icon to try it out.",
  },
  {
    id: "listing-reminder",
    name: "Listing Reminder",
    title: "Your listing is expiring soon",
    message:
      "Your listing will expire in 3 days. Renew it now to keep it visible to potential buyers.",
  },
  {
    id: "promotion",
    name: "Promotional Offer",
    title: "Special Offer for You",
    message:
      "Get 50% off on featured listings this week! Use code GHARSETU50 at checkout.",
  },
  {
    id: "system-maintenance",
    name: "System Maintenance",
    title: "Scheduled Maintenance",
    message:
      "GharSetu will be under maintenance on Sunday 2-4 AM IST. Thank you for your patience.",
  },
];

// ─── Component ──────────────────────────────────────────────────────────────

export default function SendNotificationPage() {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState<"in-app" | "push" | "email">("in-app");
  const [target, setTarget] = useState<"all" | "segment" | "user">("all");
  const [targetValue, setTargetValue] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduledFor, setScheduledFor] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const SEGMENTS = [
    "new_users",
    "power_sellers",
    "inactive_30d",
    "high_value",
    "mobile_users",
    "first_time_buyers",
    "returning_visitors",
    "premium_members",
  ];

  const handleTemplateSelect = (templateId: string) => {
    const template = TEMPLATES.find((t) => t.id === templateId);
    if (template) {
      setTitle(template.title);
      setMessage(template.message);
    }
  };

  const handleSend = async () => {
    setSending(true);
    setResult(null);
    try {
      const res = await fetch(`${BASE}/api/admin/notifications/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          message,
          type,
          target,
          targetValue: target === "all" ? undefined : targetValue,
          scheduledFor: scheduleEnabled ? scheduledFor : undefined,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setResult({
          success: true,
          message: `Notification sent to ${json.data.sent} users${json.data.scheduled ? " (scheduled)" : ""}`,
        });
        // Reset form
        setTitle("");
        setMessage("");
        setTargetValue("");
        setScheduleEnabled(false);
        setScheduledFor("");
      } else {
        setResult({ success: false, message: json.error || "Failed to send" });
      }
    } catch {
      setResult({ success: false, message: "Network error" });
    } finally {
      setSending(false);
      setShowConfirm(false);
    }
  };

  const isValid = title.trim() && message.trim() && (target === "all" || targetValue);

  return (
    <motion.div
      variants={fadeInUp}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <div>
        <h1 className="text-h1 text-navy-900 dark:text-navy-100">
          Send Notification
        </h1>
        <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
          Compose and send notifications to users
        </p>
      </div>

      {/* Result Toast */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={cn(
              "rounded-xl p-4 flex items-center gap-3",
              result.success
                ? "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300"
                : "bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300"
            )}
          >
            {result.success ? (
              <CheckCircle size={18} />
            ) : (
              <AlertTriangle size={18} />
            )}
            <span className="text-body-sm font-medium">{result.message}</span>
            <button
              onClick={() => setResult(null)}
              className="ml-auto"
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Template Selection */}
          <motion.div variants={staggerItem} className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
              <Layers size={16} className="text-violet-500" />
              <h2 className="text-h3 text-navy-900 dark:text-navy-100">
                Templates
              </h2>
            </div>
            <div className="p-5">
              <div className="flex flex-wrap gap-2">
                {TEMPLATES.map((template) => (
                  <button
                    key={template.id}
                    onClick={() => handleTemplateSelect(template.id)}
                    className="px-3 py-1.5 rounded-lg border border-navy-200 dark:border-navy-700 text-body-sm text-navy-600 dark:text-navy-400 hover:bg-accent-50 dark:hover:bg-accent-900/30 hover:text-accent-600 dark:hover:text-accent-400 hover:border-accent-300 dark:hover:border-accent-700 transition-colors"
                  >
                    {template.name}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Notification Content */}
          <motion.div variants={staggerItem} className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
              <Bell size={16} className="text-accent-500" />
              <h2 className="text-h3 text-navy-900 dark:text-navy-100">
                Content
              </h2>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-[11px] font-medium text-navy-500 uppercase tracking-wider mb-1.5">
                  Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Notification title..."
                  className="w-full rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 px-4 py-2.5 text-body-sm text-navy-900 dark:text-navy-100 placeholder:text-navy-400 focus:ring-2 focus:ring-accent-500 focus:border-transparent transition-all"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-navy-500 uppercase tracking-wider mb-1.5">
                  Message *
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your message..."
                  rows={4}
                  className="w-full rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 px-4 py-2.5 text-body-sm text-navy-900 dark:text-navy-100 placeholder:text-navy-400 focus:ring-2 focus:ring-accent-500 focus:border-transparent transition-all resize-none"
                />
              </div>

              {/* Notification Type */}
              <div>
                <label className="block text-[11px] font-medium text-navy-500 uppercase tracking-wider mb-1.5">
                  Type
                </label>
                <div className="flex gap-2">
                  {[
                    { value: "in-app", label: "In-App", icon: MessageSquare },
                    { value: "push", label: "Push", icon: Smartphone },
                    { value: "email", label: "Email", icon: Mail },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.value}
                        onClick={() => setType(opt.value as any)}
                        className={cn(
                          "flex items-center gap-2 px-4 py-2 rounded-lg border text-body-sm font-medium transition-colors",
                          type === opt.value
                            ? "border-accent-500 bg-accent-50 dark:bg-accent-900/30 text-accent-600 dark:text-accent-400"
                            : "border-navy-200 dark:border-navy-700 text-navy-500 hover:bg-navy-50 dark:hover:bg-navy-800"
                        )}
                      >
                        <Icon size={14} />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Target */}
          <motion.div variants={staggerItem} className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
              <Users size={16} className="text-sky-500" />
              <h2 className="text-h3 text-navy-900 dark:text-navy-100">
                Target Audience
              </h2>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex gap-2">
                {[
                  { value: "all", label: "All Users", icon: Users },
                  { value: "segment", label: "Segment", icon: Layers },
                  { value: "user", label: "Specific User", icon: User },
                ].map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => {
                        setTarget(opt.value as any);
                        setTargetValue("");
                      }}
                      className={cn(
                        "flex items-center gap-2 px-4 py-2 rounded-lg border text-body-sm font-medium transition-colors",
                        target === opt.value
                          ? "border-accent-500 bg-accent-50 dark:bg-accent-900/30 text-accent-600 dark:text-accent-400"
                          : "border-navy-200 dark:border-navy-700 text-navy-500 hover:bg-navy-50 dark:hover:bg-navy-800"
                      )}
                    >
                      <Icon size={14} />
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {target === "segment" && (
                <div>
                  <label className="block text-[11px] font-medium text-navy-500 uppercase tracking-wider mb-1.5">
                    Select Segment
                  </label>
                  <select
                    value={targetValue}
                    onChange={(e) => setTargetValue(e.target.value)}
                    className="w-full rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 px-3 py-2 text-body-sm text-navy-900 dark:text-navy-100"
                  >
                    <option value="">Choose a segment...</option>
                    {SEGMENTS.map((seg) => (
                      <option key={seg} value={seg}>
                        {seg.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {target === "user" && (
                <div>
                  <label className="block text-[11px] font-medium text-navy-500 uppercase tracking-wider mb-1.5">
                    User ID or Email
                  </label>
                  <div className="relative">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400"
                    />
                    <input
                      type="text"
                      value={targetValue}
                      onChange={(e) => setTargetValue(e.target.value)}
                      placeholder="Enter user ID or email..."
                      className="w-full pl-8 pr-3 py-2 rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-body-sm text-navy-900 dark:text-navy-100 placeholder:text-navy-400"
                    />
                  </div>
                </div>
              )}
            </div>
          </motion.div>

          {/* Schedule */}
          <motion.div variants={staggerItem} className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock size={16} className="text-amber-500" />
                <h2 className="text-h3 text-navy-900 dark:text-navy-100">
                  Schedule
                </h2>
              </div>
              <button
                onClick={() => setScheduleEnabled(!scheduleEnabled)}
                className={cn(
                  "relative w-11 h-6 rounded-full transition-colors",
                  scheduleEnabled
                    ? "bg-accent-500"
                    : "bg-navy-300 dark:bg-navy-600"
                )}
              >
                <motion.div
                  animate={{ x: scheduleEnabled ? 20 : 2 }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm"
                />
              </button>
            </div>
            {scheduleEnabled && (
              <div className="p-5">
                <label className="block text-[11px] font-medium text-navy-500 uppercase tracking-wider mb-1.5">
                  Send At
                </label>
                <input
                  type="datetime-local"
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                  className="w-full rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 px-3 py-2 text-body-sm text-navy-900 dark:text-navy-100"
                />
              </div>
            )}
          </motion.div>

          {/* Send Button */}
          <button
            onClick={() => setShowConfirm(true)}
            disabled={!isValid || sending}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-accent-600 text-white text-body-sm font-semibold hover:bg-accent-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Send size={16} />
            {scheduleEnabled ? "Schedule Notification" : "Send Notification"}
          </button>
        </div>

        {/* Preview Column */}
        <div className="space-y-6">
          <motion.div variants={staggerItem} className="card overflow-hidden sticky top-6">
            <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
              <Smartphone size={16} className="text-navy-400" />
              <h2 className="text-h3 text-navy-900 dark:text-navy-100">
                Preview
              </h2>
            </div>
            <div className="p-5">
              {/* In-App Preview */}
              <div className="rounded-xl border border-navy-200 dark:border-navy-700 overflow-hidden">
                <div className="bg-navy-50 dark:bg-navy-800 px-4 py-2">
                  <span className="text-[10px] font-medium text-navy-400 uppercase tracking-wider">
                    {type === "email" ? "Email Preview" : type === "push" ? "Push Preview" : "In-App Preview"}
                  </span>
                </div>
                <div className="p-4">
                  {type === "email" ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-accent-500 flex items-center justify-center">
                          <Bell size={14} className="text-white" />
                        </div>
                        <div>
                          <p className="text-[10px] text-navy-400">From: GharSetu</p>
                          <p className="text-body-sm font-semibold text-navy-900 dark:text-navy-100">
                            {title || "Notification Title"}
                          </p>
                        </div>
                      </div>
                      <div className="border-t border-navy-100 dark:border-navy-800 pt-3">
                        <p className="text-body-sm text-navy-600 dark:text-navy-400">
                          {message || "Your message will appear here..."}
                        </p>
                      </div>
                    </div>
                  ) : type === "push" ? (
                    <div className="bg-white dark:bg-navy-900 rounded-xl shadow-lg p-3 border border-navy-100 dark:border-navy-800">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-accent-500 flex items-center justify-center shrink-0">
                          <Bell size={12} className="text-white" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center justify-between">
                            <p className="text-[11px] font-bold text-navy-900 dark:text-navy-100">
                              GharSetu
                            </p>
                            <span className="text-[9px] text-navy-400">now</span>
                          </div>
                          <p className="text-[11px] font-semibold text-navy-800 dark:text-navy-200 mt-0.5">
                            {title || "Notification Title"}
                          </p>
                          <p className="text-[10px] text-navy-500 mt-0.5 line-clamp-2">
                            {message || "Your message will appear here..."}
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-3 p-3 rounded-lg bg-accent-50/50 dark:bg-accent-900/10 border border-accent-100 dark:border-accent-800/30">
                      <div className="w-8 h-8 rounded-full bg-accent-100 dark:bg-accent-900/30 flex items-center justify-center shrink-0">
                        <Bell size={14} className="text-accent-600 dark:text-accent-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-body-sm font-semibold text-navy-900 dark:text-navy-100">
                          {title || "Notification Title"}
                        </p>
                        <p className="text-caption text-navy-500 mt-0.5">
                          {message || "Your message will appear here..."}
                        </p>
                        <span className="text-[10px] text-navy-400 mt-1 block">
                          Just now
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Summary */}
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-caption">
                  <span className="text-navy-400">Type</span>
                  <span className="text-navy-700 dark:text-navy-300 font-medium">
                    {type}
                  </span>
                </div>
                <div className="flex items-center justify-between text-caption">
                  <span className="text-navy-400">Target</span>
                  <span className="text-navy-700 dark:text-navy-300 font-medium">
                    {target === "all"
                      ? "All Users"
                      : target === "segment"
                        ? targetValue || "Select segment"
                        : targetValue || "Enter user"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-caption">
                  <span className="text-navy-400">Schedule</span>
                  <span className="text-navy-700 dark:text-navy-300 font-medium">
                    {scheduleEnabled && scheduledFor
                      ? new Date(scheduledFor).toLocaleString("en-IN")
                      : "Send Now"}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {showConfirm && (
          <>
            <motion.div
              variants={overlayVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/40 z-50"
              onClick={() => setShowConfirm(false)}
            />
            <motion.div
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
            >
              <div className="bg-white dark:bg-navy-900 rounded-2xl shadow-xl max-w-md w-full p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-accent-50 dark:bg-accent-900/30 flex items-center justify-center">
                    <Send size={18} className="text-accent-600 dark:text-accent-400" />
                  </div>
                  <div>
                    <h3 className="text-body-sm font-bold text-navy-900 dark:text-navy-100">
                      Confirm Send
                    </h3>
                    <p className="text-caption text-navy-400">
                      This action cannot be undone
                    </p>
                  </div>
                </div>

                <div className="rounded-lg bg-navy-50 dark:bg-navy-800 p-3 mb-4">
                  <p className="text-body-sm font-semibold text-navy-900 dark:text-navy-100">
                    {title}
                  </p>
                  <p className="text-caption text-navy-500 mt-1">{message}</p>
                  <div className="flex items-center gap-4 mt-2 text-[10px] text-navy-400">
                    <span>Type: {type}</span>
                    <span>
                      Target:{" "}
                      {target === "all"
                        ? "All Users"
                        : `${target}: ${targetValue}`}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setShowConfirm(false)}
                    className="flex-1 px-4 py-2.5 rounded-lg border border-navy-200 dark:border-navy-700 text-body-sm font-medium text-navy-600 dark:text-navy-400 hover:bg-navy-50 dark:hover:bg-navy-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSend}
                    disabled={sending}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-accent-600 text-white text-body-sm font-semibold hover:bg-accent-700 transition-colors disabled:opacity-50"
                  >
                    {sending ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Send size={14} />
                    )}
                    {sending ? "Sending..." : "Send"}
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
