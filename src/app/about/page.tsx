"use client";

import Link from "next/link";
import Header from "@/components/layout/Header";
import MobileNav from "@/components/layout/MobileNav";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export default function AboutPage() {
  const { language } = useAuth();

  return (
    <>
      <Header />
      <main className="pt-24 pb-12 min-h-screen bg-[#faf7f2] dark:bg-[#0d0a06]">
        <div className="max-w-3xl mx-auto px-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-navy-600 dark:text-accent-400 hover:underline mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            {language === "hi" ? "होम पर वापस जाएं" : "Back to Home"}
          </Link>

          <h1 className="font-display text-3xl md:text-4xl font-extrabold text-navy-900 dark:text-white mb-6">
            {language === "hi" ? "घरसेतु के बारे में" : "About GharSetu"}
          </h1>

          <div className="space-y-6 text-slate-600 dark:text-slate-300 leading-relaxed">
            <p>
              {language === "hi"
                ? "घरसेतु भारत का विश्वसनीय क्लासीफाइड मार्केटप्लेस है, जो पूरे देश में लाखों खरीदारों और विक्रेताओं को जोड़ता है। हमारा मिशन है कि खरीदना और बेचना सभी के लिए सरल, सुरक्षित और सुलभ हो।"
                : "GharSetu is India's trusted classifieds marketplace, connecting millions of buyers and sellers across the country. Our mission is to make buying and selling simple, safe, and accessible for everyone \u2014 from bustling metros to emerging towns."}
            </p>

            <h2 className="text-xl font-bold text-navy-900 dark:text-white pt-2">
              {language === "hi" ? "हमारी दृष्टि" : "Our Vision"}
            </h2>
            <p>
              {language === "hi"
                ? "हम मानते हैं कि हर भारतीय एक आधुनिक, भरोसेमंद प्लेटफ़ॉर्म का हकदार है। घरसेतु पारंपरिक क्लासीफाइड और डिजिटल अर्थव्यवस्था के बीच सेतु का काम करता है \u2014 आधार सत्यापन और UPI भुगतान जैसे डिजिटल पब्लिक इंफ्रास्ट्रक्चर का उपयोग करके।"
                : "We believe every Indian deserves a modern, trustworthy platform to trade goods and services locally. GharSetu bridges the gap between traditional classifieds and the digital economy by integrating India's Digital Public Infrastructure \u2014 including Aadhaar-based verification and UPI payments \u2014 to create a seamless experience."}
            </p>

            <h2 className="text-xl font-bold text-navy-900 dark:text-white pt-2">
              {language === "hi" ? "हम क्या प्रदान करते हैं" : "What We Offer"}
            </h2>
            <p>
              {language === "hi"
                ? "रियल एस्टेट और वाहनों से लेकर इलेक्ट्रॉनिक्स, फर्नीचर और नौकरियों तक, घरसेतु सभी प्रमुख श्रेणियों को कवर करता है। हमारा प्लेटफ़ॉर्म कई भारतीय भाषाओं का समर्थन करता है।"
                : "From real estate and vehicles to electronics, furniture, and jobs, GharSetu covers all major categories that matter to Indian households. Our platform supports multiple Indian languages, ensuring that language is never a barrier to opportunity."}
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>{language === "hi" ? "रियल एस्टेट: अपार्टमेंट, मकान, प्लॉट खरीदें और बेचें" : "Real Estate: Buy and sell apartments, houses, and plots"}</li>
              <li>{language === "hi" ? "वाहन: कार, बाइक और वाणिज्यिक वाहन" : "Vehicles: Cars, bikes, and commercial vehicles"}</li>
              <li>{language === "hi" ? "इलेक्ट्रॉनिक्स: फोन, लैपटॉप, गैजेट्स" : "Electronics: Phones, laptops, and gadgets"}</li>
              <li>{language === "hi" ? "नौकरियाँ और सेवाएं: स्थानीय और रिमोट अवसर" : "Jobs & Services: Local and remote opportunities"}</li>
            </ul>

            <h2 className="text-xl font-bold text-navy-900 dark:text-white pt-2">
              {language === "hi" ? "विश्वास और सुरक्षा" : "Trust & Safety"}
            </h2>
            <p>
              {language === "hi"
                ? "घरसेतु पर हर विज्ञापन की गुणवत्ता की समीक्षा की जाती है। सत्यापित विक्रेता बैज, इन-ऐप चैट और हमारी सुरक्षा दिशानिर्देश यह सुनिश्चित करते हैं कि लेनदेन सुरक्षित और पारदर्शी हों।"
                : "Every listing on GharSetu is reviewed for quality. Verified seller badges, in-app chat, and our safety guidelines help ensure that transactions are secure and transparent. Your trust is our top priority."}
            </p>

            <h2 className="text-xl font-bold text-navy-900 dark:text-white pt-2">
              {language === "hi" ? "हमसे जुड़ें" : "Join Us"}
            </h2>
            <p>
              {language === "hi"
                ? "चाहे आप अपने घर की चीज़ें बेचना चाहें, अपनी अगली कार ढूंढना चाहें, या अपना छोटा व्यवसाय बढ़ाना चाहें \u2014 घरसेतु आपके लिए है।"
                : "Whether you're looking to declutter your home, find your next car, or grow your small business \u2014 GharSetu is here for you. Join millions of Indians who are already part of the GharSetu community."}
            </p>
          </div>
        </div>
      </main>
      <MobileNav />
    </>
  );
}
