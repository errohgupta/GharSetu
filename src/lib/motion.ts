/** Shared Framer Motion animation presets for GharSetu */

// Timing curves
const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;
const SPRING_SNAPPY = { type: "spring" as const, stiffness: 400, damping: 30 };
const SPRING_GENTLE = { type: "spring" as const, stiffness: 260, damping: 25 };

// ── Entrance animations ──────────────────────────────────

export const fadeIn = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.35, ease: EASE_OUT_EXPO },
  },
};

export const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: EASE_OUT_EXPO },
  },
};

export const fadeInDown = {
  hidden: { opacity: 0, y: -16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: EASE_OUT_EXPO },
  },
};

export const scaleIn = {
  hidden: { opacity: 0, scale: 0.92 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.3, ease: EASE_OUT_EXPO },
  },
};

export const slideInRight = {
  hidden: { opacity: 0, x: 24 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.35, ease: EASE_OUT_EXPO },
  },
};

export const slideInLeft = {
  hidden: { opacity: 0, x: -24 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.35, ease: EASE_OUT_EXPO },
  },
};

// ── Stagger (lists, grids) ───────────────────────────────

export const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.08 },
  },
};

export const staggerContainerFast = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.04, delayChildren: 0.05 },
  },
};

export const staggerItem = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: EASE_OUT_EXPO },
  },
};

// ── Micro-interactions ───────────────────────────────────

/** Use on buttons: whileTap={scaleOnTap} */
export const scaleOnTap = { scale: 0.97 };

/** Use on cards: whileHover={hoverLift} */
export const hoverLift = { y: -3, transition: SPRING_GENTLE };

/** Use on primary buttons: whileHover={hoverGlow} */
export const hoverGlow = {
  y: -2,
  transition: SPRING_GENTLE,
};

// ── Modal / Overlay ──────────────────────────────────────

export const overlayVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

export const modalVariants = {
  hidden: { opacity: 0, scale: 0.95, y: 12 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.22, ease: EASE_OUT_EXPO },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    y: 12,
    transition: { duration: 0.15 },
  },
};

/** Mobile bottom sheet variant */
export const sheetVariants = {
  hidden: { y: "100%" },
  visible: { y: 0, transition: SPRING_SNAPPY },
  exit: { y: "100%", transition: { duration: 0.2 } },
};

// ── Page / section transitions ───────────────────────────

export const pageTransition = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: EASE_OUT_EXPO },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.2 },
  },
};

// ── Feedback ─────────────────────────────────────────────

export const successPop = {
  hidden: { scale: 0, opacity: 0 },
  visible: {
    scale: 1,
    opacity: 1,
    transition: {
      type: "spring" as const,
      stiffness: 500,
      damping: 20,
    },
  },
};

export const shake = {
  x: [0, -4, 4, -3, 3, 0],
  transition: { duration: 0.4 },
};

// ── Viewport trigger options ─────────────────────────────

export const viewportOnce = { once: true, margin: "-60px" } as const;
export const viewportOnceEager = { once: true, margin: "-20px" } as const;

// ── Stories ─────────────────────────────────────────────

export const storyEnter = {
  hidden: { opacity: 0, scale: 0.8 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.3, ease: EASE_OUT_EXPO },
  },
  exit: { opacity: 0, scale: 0.8, transition: { duration: 0.2 } },
};

export const progressBar = {
  initial: { scaleX: 0 },
  animate: { scaleX: 1 },
};
