import type { Metadata } from "next";
import SearchClient from "./SearchClient";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gharsetu.com";

export const metadata: Metadata = {
  title: "Search Listings - Buy & Sell Across India | GharSetu",
  description:
    "Search thousands of verified listings across India. Find real estate, vehicles, electronics, furniture, jobs & more near you on GharSetu.",
  alternates: { canonical: `${SITE_URL}/search` },
  openGraph: {
    title: "Search Listings | GharSetu",
    description:
      "Search thousands of verified listings. Real estate, vehicles, electronics & more across India.",
    url: `${SITE_URL}/search`,
    siteName: "GharSetu",
    type: "website",
    locale: "en_IN",
  },
  twitter: {
    card: "summary",
    title: "Search Listings | GharSetu",
    description:
      "Find verified listings across India on GharSetu.",
  },
};

export default function SearchPage() {
  return <SearchClient />;
}
