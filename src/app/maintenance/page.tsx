"use client";

import { useState, useEffect } from "react";

export default function MaintenancePage() {
  const [message, setMessage] = useState(
    "We are performing scheduled maintenance. Please check back soon."
  );

  useEffect(() => {
    fetch("/api/admin/maintenance")
      .then((r) => r.json())
      .then((res) => {
        if (res.message) setMessage(res.message);
        // If maintenance is off, redirect home
        if (!res.enabled) window.location.href = "/";
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-navy-50 dark:bg-navy-950 px-4">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
            <svg
              className="w-8 h-8 text-amber-600 dark:text-amber-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11.42 15.17l-1.42.83V18a1 1 0 001 1h2a1 1 0 001-1v-2l-1.42-.83a1 1 0 00-1.16 0zM12 2L2 22h20L12 2z"
              />
            </svg>
          </div>
        </div>
        <h1 className="text-2xl font-bold text-navy-900 dark:text-navy-100">
          Under Maintenance
        </h1>
        <p className="text-navy-600 dark:text-navy-400 text-sm leading-relaxed">
          {message}
        </p>
        <button
          onClick={() => window.location.reload()}
          className="px-5 py-2.5 rounded-xl bg-accent-500 text-white text-sm font-medium hover:bg-accent-600 transition-colors"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}
