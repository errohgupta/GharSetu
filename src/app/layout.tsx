import type { Metadata, Viewport } from "next";
import { Inter, Poppins } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { UnreadProvider } from "@/lib/unread-context";
import { Toaster } from "react-hot-toast";
import ErrorBoundary from "@/components/ErrorBoundary";
import ConsentBanner from "@/components/ConsentBanner";
import AnalyticsProvider from "@/components/AnalyticsProvider";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gharsetu.com";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  display: "swap",
  variable: "--font-poppins",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf7f2" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0a06" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "GharSetu Jaipur – Buy, Sell & Rent in Jaipur",
    template: "%s | GharSetu Jaipur",
  },
  description:
    "Explore properties, rentals, vehicles, electronics & services in Jaipur with GharSetu — Jaipur's trusted classifieds marketplace.",
  keywords: [
    "classifieds Jaipur",
    "buy sell Jaipur",
    "Jaipur marketplace",
    "real estate Jaipur",
    "property Jaipur",
    "used cars Jaipur",
    "electronics Jaipur",
    "GharSetu",
    "Jaipur classifieds",
    "second hand Jaipur",
    "rent Jaipur",
    "OLX Jaipur alternative",
  ],
  authors: [{ name: "GharSetu" }],
  creator: "GharSetu",
  publisher: "GharSetu",
  manifest: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/manifest.json`,
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: "/favicon.svg",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "GharSetu",
    title: "GharSetu Jaipur – Buy, Sell & Rent in Jaipur",
    description:
      "Explore properties, rentals, vehicles, electronics & services in Jaipur with GharSetu — Jaipur's trusted classifieds marketplace.",
    url: SITE_URL,
    images: [
      {
        url: "/og-default.png",
        width: 1200,
        height: 630,
        alt: "GharSetu - India's Trusted Classifieds Marketplace",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "GharSetu Jaipur – Buy, Sell & Rent in Jaipur",
    description:
      "Explore properties, rentals, and services in Jaipur with GharSetu.",
    images: ["/og-default.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: SITE_URL,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" translate="no" suppressHydrationWarning className={`notranslate ${inter.variable} ${poppins.variable}`}>
      <head>
        <meta name="google" content="notranslate" />
        <meta httpEquiv="Content-Language" content="en" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var theme = localStorage.getItem('gharsetu-theme');
                var isDark = theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches);
                if (isDark) document.documentElement.classList.add('dark');
                // Set theme-color meta to match actual bg
                var meta = document.querySelector('meta[name="theme-color"]');
                if (meta) meta.setAttribute('content', isDark ? '#0d0a06' : '#faf7f2');
                // Watch for class changes to update theme-color dynamically
                new MutationObserver(function() {
                  var d = document.documentElement.classList.contains('dark');
                  var m = document.querySelector('meta[name="theme-color"]');
                  if (m) m.setAttribute('content', d ? '#0d0a06' : '#faf7f2');
                }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
              } catch(e) {}
            `,
          }}
        />
      </head>
      <body className="min-h-screen font-sans antialiased">
        <AuthProvider>
          <UnreadProvider>
          <AnalyticsProvider>
            <ErrorBoundary>
              {children}
            </ErrorBoundary>
          </AnalyticsProvider>
          <ConsentBanner />
          <Toaster
            position="top-center"
            toastOptions={{
              className: "!bg-white !text-navy-900 !shadow-elevated !rounded-2xl !border !border-slate-200/40 !text-body-sm !font-medium dark:!bg-navy-900 dark:!text-white dark:!border-navy-700/80",
              duration: 3500,
              success: {
                iconTheme: { primary: "#10b981", secondary: "#fff" },
              },
              error: {
                iconTheme: { primary: "#f43f5e", secondary: "#fff" },
              },
            }}
          />
        </UnreadProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
