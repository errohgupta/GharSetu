import type { Metadata } from "next";
import CategoriesClient from "./CategoriesClient";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gharsetu.com";

export const metadata: Metadata = {
  title: "Browse Categories - Real Estate, Vehicles, Electronics & More | GharSetu",
  description:
    "Explore all categories on GharSetu — real estate, vehicles, electronics, furniture, fashion, jobs, services, and more. Find what you need across India.",
  alternates: { canonical: `${SITE_URL}/categories` },
  openGraph: {
    title: "Browse All Categories | GharSetu",
    description:
      "Explore real estate, vehicles, electronics, furniture & more. India's trusted classifieds marketplace.",
    url: `${SITE_URL}/categories`,
    siteName: "GharSetu",
    type: "website",
    locale: "en_IN",
  },
  twitter: {
    card: "summary",
    title: "Browse All Categories | GharSetu",
    description:
      "Explore real estate, vehicles, electronics, furniture & more on GharSetu.",
  },
};

export default function CategoriesPage() {
  return <CategoriesClient />;
}
