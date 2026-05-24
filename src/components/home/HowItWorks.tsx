"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { UserPlus, Camera, MessageSquare, Handshake, ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { t } from "@/lib/translations";
import Button from "@/components/ui/Button";
import { staggerContainer, staggerItem, viewportOnce } from "@/lib/motion";

const steps = [
  { icon: UserPlus, titleKey: "how.step1Title", descKey: "how.step1Desc" },
  { icon: Camera, titleKey: "how.step2Title", descKey: "how.step2Desc" },
  { icon: MessageSquare, titleKey: "how.step3Title", descKey: "how.step3Desc" },
  { icon: Handshake, titleKey: "how.step4Title", descKey: "how.step4Desc" },
];

export default function HowItWorks() {
  const { language } = useAuth();
  const ctaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ctaRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        window.dispatchEvent(
          new CustomEvent("cta-post-visible", { detail: entry.isIntersecting })
        );
      },
      { threshold: 0.5 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="py-10 pb-24 sm:pb-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6">
          <h2 className="text-h2 text-navy-900 dark:text-white">
            {t("how.title", language)}
          </h2>
        </div>

        {/* Steps */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          className="flex lg:grid lg:grid-cols-4 gap-4 overflow-x-auto pb-2 scrollbar-hide snap-x snap-mandatory"
        >
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.titleKey}
                variants={staggerItem}
                className="shrink-0 w-[200px] sm:w-[220px] lg:w-auto snap-start"
              >
                <div className="card p-5 h-full">
                  <div className="w-12 h-12 rounded-xl bg-accent-50 dark:bg-accent-500/10 flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6 text-accent-600 dark:text-accent-400" />
                  </div>
                  <span className="text-micro font-bold text-accent-600 dark:text-accent-400 uppercase tracking-widest">
                    {language === "hi" ? `चरण ${index + 1}` : `Step ${index + 1}`}
                  </span>
                  <h3 className="text-body-sm font-semibold text-navy-900 dark:text-white mt-1 mb-1.5">
                    {t(step.titleKey, language)}
                  </h3>
                  <p className="text-caption text-slate-500 dark:text-slate-400 leading-relaxed">
                    {t(step.descKey, language)}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </motion.div>

        {/* CTA */}
        <motion.div
          ref={ctaRef}
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3, duration: 0.4 }}
          className="mt-10 flex justify-center"
        >
          <Link href="/post-ad">
            <Button variant="primary" size="lg" iconRight={<ArrowRight className="w-4 h-4" />}>
              {t("nav.postAd", language)}
            </Button>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
