"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { X, Building2, Wrench, MapPin, Sparkles } from "lucide-react";

// ─── Types ──────────────────────────────────────────────────────────────────
type CityRevealModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onExplore: () => void;
  language: string;
};

// ─── Constants ──────────────────────────────────────────────────────────────
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const HAWA_MAHAL_URL = `${BASE}/images/hawa-mahal.jpg`;

const STATS = [
  { icon: Building2, num: 50, suffix: "+", en: "Properties", hi: "संपत्तियाँ" },
  { icon: Wrench, num: 100, suffix: "+", en: "Services", hi: "सेवाएं" },
  { icon: MapPin, num: 30, suffix: "+", en: "Areas", hi: "क्षेत्र" },
];

// 6 radial particles (reduced for mobile perf)
const PARTICLES = Array.from({ length: 6 }, (_, i) => {
  const angle = (i / 6) * 360;
  const rad = (angle * Math.PI) / 180;
  const dist = 70 + (i % 3) * 20;
  return {
    x: Math.cos(rad) * dist,
    y: Math.sin(rad) * dist,
    size: 5 + (i % 3) * 2,
    delay: i * 0.03,
  };
});

// Shared accent colors (same in both themes)
const GOLD = "#c9954c";
const GOLD_PARTICLE = "#e8c07d";

// ─── Count-up hook (requestAnimationFrame based) ────────────────────────────
function useCountUp(target: number, duration: number, startDelay: number, active: boolean) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active) { setValue(0); return; }
    const timer = setTimeout(() => {
      const start = performance.now();
      const tick = (now: number) => {
        const elapsed = now - start;
        const progress = Math.min(elapsed / (duration * 1000), 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setValue(Math.round(eased * target));
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, startDelay * 1000);
    return () => clearTimeout(timer);
  }, [target, duration, startDelay, active]);
  return value;
}

// ─── Component ──────────────────────────────────────────────────────────────
export default function CityRevealModal({
  isOpen,
  onClose,
  onExplore,
  language,
}: CityRevealModalProps) {
  const prefersReduced = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [showParticles, setShowParticles] = useState(true);

  // Focus close button on open
  useEffect(() => {
    if (isOpen && closeRef.current) {
      setTimeout(() => closeRef.current?.focus(), 350);
    }
  }, [isOpen]);

  // Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, onClose]);

  // Remove particles from DOM after burst
  useEffect(() => {
    if (!isOpen) { setShowParticles(true); return; }
    const t = setTimeout(() => setShowParticles(false), 900);
    return () => clearTimeout(t);
  }, [isOpen]);

  // Lock body scroll
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [isOpen]);

  const dur = useCallback((d: number) => (prefersReduced ? 0.15 : d), [prefersReduced]);
  const del = useCallback((d: number) => (prefersReduced ? 0.05 : d), [prefersReduced]);

  const spring = (stiffness: number, damping: number) =>
    prefersReduced
      ? { duration: 0.15 }
      : { type: "spring" as const, stiffness, damping };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* ── Font imports + shimmer keyframe ── */}
          <style>{`
            @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700;800&family=DM+Sans:wght@400;500;600;700&family=Noto+Serif+Devanagari:wght@400;600;700&display=swap');
            .gc-playfair { font-family: 'Playfair Display', serif; }
            .gc-hindi { font-family: 'Noto Serif Devanagari', 'DM Sans', serif; }
            @keyframes gc-shimmer {
              0% { transform: translateX(-100%); }
              100% { transform: translateX(200%); }
            }
          `}</style>

          {/* ── Phase 0: Backdrop ── */}
          <motion.div
            key="gc-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: dur(0.25) }}
            className="fixed inset-0 z-[70] backdrop-blur-md bg-black/80 dark:bg-black/[0.88]"
            style={{ willChange: "opacity" }}
            onClick={onClose}
            aria-hidden
          />

          {/* ── Modal container ── */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Jaipur City Information"
            className="fixed inset-0 z-[70] flex items-end sm:items-center sm:justify-center pointer-events-none"
            style={{ fontFamily: "'DM Sans', sans-serif" }}
          >
            <div className="relative pointer-events-auto w-full sm:max-w-lg lg:max-w-xl sm:mx-4">

              {/* ── Phase 1: Hand Bloom ── */}
              <motion.div
                key="gc-hand"
                className="absolute left-1/2 -translate-x-1/2 z-20"
                style={{ top: "-40px", willChange: "transform, opacity" }}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0, transition: { duration: dur(0.2) } }}
                transition={spring(300, 18)}
              >
                {/* ── Phase 3: Glow Halo ── */}
                <motion.div
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
                  style={{
                    width: 200,
                    height: 200,
                    background: "radial-gradient(circle, rgba(201,149,76,0.35) 0%, transparent 70%)",
                    willChange: "transform, opacity",
                  }}
                  initial={{ scale: 0, opacity: 0.8 }}
                  animate={{ scale: 2.5, opacity: 0 }}
                  transition={{ duration: dur(0.9), ease: "easeOut" }}
                />

                {/* ── Phase 2: Particle Burst (6 particles) ── */}
                {showParticles &&
                  PARTICLES.map((p, i) => (
                    <motion.span
                      key={`p-${i}`}
                      className="absolute top-1/2 left-1/2 rounded-full"
                      style={{
                        width: p.size,
                        height: p.size,
                        backgroundColor: GOLD_PARTICLE,
                        marginLeft: -p.size / 2,
                        marginTop: -p.size / 2,
                        willChange: "transform, opacity",
                      }}
                      initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                      animate={{ x: p.x, y: p.y, opacity: 0, scale: 0 }}
                      transition={{
                        duration: dur(0.7),
                        delay: del(0.05 + p.delay),
                        ease: [0.25, 0.46, 0.45, 0.94],
                      }}
                    />
                  ))}

                {/* Hand emoji with gentle bob */}
                <motion.span
                  className="text-5xl sm:text-6xl lg:text-7xl select-none drop-shadow-2xl block"
                  animate={
                    prefersReduced
                      ? {}
                      : { y: [0, -6, 0, 6, 0], rotate: [0, 14, -8, 14, -4, 10, 0] }
                  }
                  transition={{
                    y: { duration: 2, repeat: Infinity, ease: "easeInOut" },
                    rotate: { duration: 1, delay: 0.2, ease: "easeInOut" },
                  }}
                >
                  👋
                </motion.span>
              </motion.div>

              {/* ── Phase 4: Card Rise ── */}
              <motion.div
                key="gc-card"
                initial={{ opacity: 0, y: 100 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{
                  opacity: 0,
                  y: 80,
                  scale: 0.96,
                  transition: { duration: dur(0.28), ease: "easeIn" },
                }}
                transition={{ ...spring(280, 28), delay: del(0.15) }}
                className="relative overflow-hidden bg-[#faf7f2] dark:bg-[#0d0a06] border border-[rgba(201,149,76,0.25)] dark:border-[rgba(201,149,76,0.2)] shadow-[0_-8px_40px_rgba(0,0,0,0.12)] dark:shadow-[0_-8px_40px_rgba(0,0,0,0.4)]"
                style={{
                  borderRadius: "24px 24px 0 0",
                  willChange: "transform, opacity",
                }}
              >
                {/* Shimmer line on top edge */}
                <div
                  className="absolute top-0 left-0 right-0 h-[2px] overflow-hidden z-30"
                  style={{ background: "rgba(201,149,76,0.15)" }}
                >
                  <div
                    className="h-full w-[40%]"
                    style={{
                      background: "linear-gradient(90deg, transparent, #e8c07d, transparent)",
                      animation: "gc-shimmer 4s ease-in-out infinite",
                    }}
                  />
                </div>

                {/* ── Phase 5: Hero Image Reveal ── */}
                <motion.div
                  className="relative overflow-hidden"
                  style={{ height: "clamp(208px, 35vw, 256px)", willChange: "transform, opacity" }}
                  initial={{ scale: 1.08, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{
                    duration: dur(0.75),
                    delay: del(0.35),
                    ease: [0.76, 0, 0.24, 1],
                  }}
                >
                  <motion.img
                    src={HAWA_MAHAL_URL}
                    alt="Hawa Mahal, Jaipur"
                    width={800}
                    height={533}
                    className="w-full h-full object-cover"
                    style={{ willChange: "transform" }}
                    initial={{ scale: 1.12 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: dur(1.8), delay: del(0.35), ease: "easeOut" }}
                    draggable={false}
                  />

                  {/* Gradient overlay — MUST match card bg exactly */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#faf7f2] dark:from-[#0d0a06] to-transparent" />

                  {/* Diagonal linen texture */}
                  <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.03] dark:opacity-[0.06]" aria-hidden>
                    <defs>
                      <pattern
                        id="gc-lines"
                        width="4"
                        height="4"
                        patternUnits="userSpaceOnUse"
                        patternTransform="rotate(45)"
                      >
                        <line x1="0" y1="0" x2="0" y2="4" stroke="currentColor" strokeWidth="1" />
                      </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#gc-lines)" className="text-black dark:text-white" />
                  </svg>

                  {/* Close button */}
                  <motion.button
                    ref={closeRef}
                    onClick={onClose}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: del(0.6) }}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className="absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center z-20 text-white bg-black/45 dark:bg-black/55 backdrop-blur-xl"
                    aria-label="Close"
                  >
                    <X size={18} />
                  </motion.button>
                </motion.div>

                {/* ── Phase 6 & 7 & 8: Content Area ── */}
                <div className="relative px-5 pb-5 sm:px-6 sm:pb-6 pt-1">

                  {/* Phase 6a: City badge */}
                  <motion.div
                    className="flex justify-center -mt-5 mb-3 relative z-10"
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...spring(320, 24), delay: del(0.55) }}
                  >
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[rgba(201,149,76,0.10)] dark:bg-[rgba(255,245,230,0.06)] border border-[rgba(201,149,76,0.22)] dark:border-[rgba(201,149,76,0.15)]">
                      <Sparkles size={10} className="text-[#c9954c] dark:text-[rgba(245,237,224,0.7)]" />
                      <span className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#c9954c] dark:text-[rgba(245,237,224,0.7)]">
                        ✦ The Pink City · <span className="gc-hindi">गुलाबी नगर</span> ✦
                      </span>
                      <Sparkles size={10} className="text-[#c9954c] dark:text-[rgba(245,237,224,0.7)]" />
                    </span>
                  </motion.div>

                  {/* Phase 6b: City title */}
                  <motion.h3
                    className="gc-playfair text-center text-2xl sm:text-[34px] font-extrabold leading-tight relative z-10 text-[#1a1410] dark:text-[#f5ede0]"
                    style={{ marginTop: "-4px" }}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...spring(320, 24), delay: del(0.67) }}
                  >
                    {language === "hi" ? (
                      <span className="gc-hindi">जयपुर, राजस्थान</span>
                    ) : (
                      "Jaipur, Rajasthan"
                    )}
                  </motion.h3>

                  {/* Gold underline — scaleX for GPU compositing */}
                  <motion.div
                    className="mx-auto mt-2 mb-3 h-[2px] rounded-full"
                    style={{
                      backgroundColor: GOLD,
                      width: "40%",
                      transformOrigin: "center",
                    }}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: dur(0.5), delay: del(0.8), ease: "easeOut" }}
                  />

                  {/* Phase 6c: Subtext */}
                  <motion.p
                    className="text-center text-[13px] mb-5 flex items-center justify-center gap-1.5 text-[#5a4e42] dark:text-[rgba(245,237,224,0.55)]"
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...spring(320, 24), delay: del(0.79) }}
                  >
                    <MapPin size={12} style={{ color: GOLD }} />
                    {language === "hi" ? (
                      <span className="gc-hindi">
                        वर्तमान में जयपुर में सेवारत · और शहर जल्द आ रहे हैं
                      </span>
                    ) : (
                      "Currently serving Jaipur · More cities coming soon"
                    )}
                  </motion.p>

                  {/* ── Phase 7: Stats Grid ── */}
                  <div className="grid grid-cols-3 gap-2 mb-5">
                    {STATS.map((stat, i) => (
                      <StatCard
                        key={stat.en}
                        stat={stat}
                        language={language}
                        delay={del(0.82 + i * 0.08)}
                        duration={dur(0.8)}
                        prefersReduced={!!prefersReduced}
                        isOpen={isOpen}
                      />
                    ))}
                  </div>

                  {/* ── Phase 8: CTA Button ── */}
                  <motion.button
                    onClick={onExplore}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...spring(320, 24), delay: del(1.05) }}
                    whileHover={
                      prefersReduced
                        ? {}
                        : { scale: 1.02, filter: "brightness(1.1)" }
                    }
                    whileTap={{ scale: 0.97 }}
                    className="relative w-full py-3.5 rounded-[14px] font-semibold text-[15px] tracking-[0.02em] text-white shadow-[0_6px_20px_rgba(201,149,76,0.25)] dark:shadow-[0_6px_20px_rgba(201,149,76,0.35)]"
                    style={{
                      background: "linear-gradient(135deg, #c9954c, #9e3a3a)",
                      borderTop: "1px solid rgba(201,149,76,0.5)",
                    }}
                  >
                    {language === "hi" ? (
                      <span className="gc-hindi">जयपुर खोजें →</span>
                    ) : (
                      "Explore Jaipur →"
                    )}
                  </motion.button>
                </div>
              </motion.div>

              {/* sm+ override: full rounded corners */}
              <style>{`
                @media (min-width: 640px) {
                  [role="dialog"] .relative > div:last-of-type { border-radius: 24px !important; }
                }
              `}</style>
            </div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── StatCard sub-component ─────────────────────────────────────────────────
function StatCard({
  stat,
  language,
  delay,
  duration,
  prefersReduced,
  isOpen,
}: {
  stat: (typeof STATS)[number];
  language: string;
  delay: number;
  duration: number;
  prefersReduced: boolean;
  isOpen: boolean;
}) {
  const Icon = stat.icon;
  const count = useCountUp(stat.num, duration, delay + 0.15, isOpen);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={
        prefersReduced
          ? { duration: 0.15 }
          : { type: "spring", stiffness: 400, damping: 25, delay }
      }
      className="flex flex-col items-center gap-1.5 py-3 rounded-xl bg-[rgba(201,149,76,0.06)] dark:bg-[rgba(255,245,230,0.04)] border border-[rgba(201,149,76,0.18)] dark:border-[rgba(201,149,76,0.12)]"
    >
      <Icon size={16} className="text-[#8a7e72] dark:text-[rgba(245,237,224,0.35)]" />
      <span className="gc-playfair text-[22px] font-bold leading-none text-[#c9954c] dark:text-[#e8c07d]">
        {count}
        {stat.suffix}
      </span>
      <span
        className={`text-[11px] text-[#5a4e42] dark:text-[rgba(245,237,224,0.5)] ${language === "hi" ? "gc-hindi" : ""}`}
      >
        {language === "hi" ? stat.hi : stat.en}
      </span>
    </motion.div>
  );
}
