"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import Header from "@/components/layout/Header";
import MobileNav from "@/components/layout/MobileNav";
import HeroSection from "@/components/home/HeroSection";
import CategoriesSection from "@/components/home/CategoriesSection";

const FeaturedListings = dynamic(() => import("@/components/home/FeaturedListings"));
const HowItWorks = dynamic(() => import("@/components/home/HowItWorks"));

export default function HomePage() {
  useEffect(() => {
    const saved = sessionStorage.getItem("gharsetu-home-scroll");
    if (saved) {
      const y = parseInt(saved, 10);
      const timer = setTimeout(() => window.scrollTo(0, y), 150);
      sessionStorage.removeItem("gharsetu-home-scroll");
      return () => clearTimeout(timer);
    }
  }, []);

  return (
    <div className="bg-[#faf7f2] dark:bg-[#0d0a06] min-h-screen">
      <Header />
      <main className="pt-14" style={{ paddingTop: "calc(3.5rem + env(safe-area-inset-top, 0px))" }}>
        {/* 1. Welcome + Search (sticky) */}
        <HeroSection />
        {/* 2. Category image grid */}
        <CategoriesSection />
        {/* 3. Trending — 2-col infinite scroll */}
        <FeaturedListings />
        {/* 4. How It Works */}
        <HowItWorks />
      </main>
      <MobileNav />
    </div>
  );
}
