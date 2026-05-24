import { cache } from "react";
import type { Metadata } from "next";
import { connectDB } from "@/lib/db";
import { Listing } from "@/models/Listing";
import ListingDetailClient from "./ListingDetailClient";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gharsetu.com";

interface Props {
  params: { id: string };
}

// Deduplicate DB query within same request using React cache
const getListingData = cache(async (id: string) => {
  await connectDB();
  return Listing.findById(id).lean();
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const doc = await getListingData(params.id);
    if (!doc) {
      return {
        title: "Listing Not Found | GharSetu",
        description: "This listing doesn't exist or has been removed.",
      };
    }

    const title = `${doc.title} - ${doc.category} in ${doc.location.city} | GharSetu`;
    const priceStr = `₹${doc.price.toLocaleString("en-IN")}`;
    const description = `${priceStr} — ${doc.description?.slice(0, 150) || doc.title}. ${doc.location.area}, ${doc.location.city}. Buy & sell on GharSetu.`;
    const url = `${SITE_URL}/listing/${params.id}`;
    const image = doc.images?.[0] || `${SITE_URL}/og-default.png`;

    return {
      title,
      description,
      alternates: { canonical: url },
      openGraph: {
        title: doc.title,
        description,
        url,
        siteName: "GharSetu",
        type: "website",
        locale: "en_IN",
        images: [{ url: image, width: 1200, height: 630, alt: doc.title }],
      },
      twitter: {
        card: "summary_large_image",
        title: doc.title,
        description,
        images: [image],
      },
    };
  } catch {
    return {
      title: "GharSetu - India's Trusted Classifieds Marketplace",
      description: "Buy, sell & discover anything near you.",
    };
  }
}

async function ListingJsonLd({ id }: { id: string }) {
  try {
    const doc = await getListingData(id);
    if (!doc) return null;

    const priceValid = doc.status === "active" || doc.status === "pending";
    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: doc.title,
      description: doc.description?.slice(0, 500),
      image: doc.images?.[0],
      url: `${SITE_URL}/listing/${id}`,
      category: doc.category,
      offers: {
        "@type": "Offer",
        price: doc.price,
        priceCurrency: "INR",
        availability: priceValid
          ? "https://schema.org/InStock"
          : "https://schema.org/SoldOut",
        itemCondition: "https://schema.org/UsedCondition",
        seller: {
          "@type": "Person",
          name: doc.seller.name,
        },
      },
      ...(doc.location && {
        contentLocation: {
          "@type": "Place",
          address: {
            "@type": "PostalAddress",
            addressLocality: doc.location.city,
            addressRegion: doc.location.area,
            postalCode: doc.location.pincode,
            addressCountry: "IN",
          },
        },
      }),
    };

    return (
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c").replace(/>/g, "\\u003e") }}
      />
    );
  } catch {
    return null;
  }
}

export default function ListingPage({ params }: Props) {
  return (
    <>
      <ListingJsonLd id={params.id} />
      <ListingDetailClient />
    </>
  );
}
