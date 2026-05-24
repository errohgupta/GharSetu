"use client";

import Link from "next/link";
import Header from "@/components/layout/Header";
import MobileNav from "@/components/layout/MobileNav";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export default function HelpPage() {
  const { language } = useAuth();

  const faqs = language === "hi"
    ? [
        { q: "विज्ञापन कैसे पोस्ट करें?", a: "नेविगेशन बार में \"विज्ञापन दें\" बटन पर टैप करें, एक श्रेणी चुनें, अपने आइटम के बारे में विवरण भरें, फ़ोटो अपलोड करें और प्रकाशित करें। आपका विज्ञापन संक्षिप्त समीक्षा के बाद लाइव हो जाएगा।" },
        { q: "क्या घरसेतु पर पोस्ट करना मुफ्त है?", a: "हाँ, बेसिक विज्ञापन पूरी तरह मुफ्त हैं। भविष्य में हम आपके विज्ञापन की दृश्यता बढ़ाने के लिए वैकल्पिक प्रीमियम सुविधाएं प्रदान कर सकते हैं।" },
        { q: "विक्रेता से कैसे संपर्क करें?", a: "कोई भी विज्ञापन खोलें और विक्रेता से सीधे जुड़ने के लिए \"चैट\" या \"कॉल\" बटन का उपयोग करें। हम आपकी सुरक्षा के लिए इन-ऐप चैट का उपयोग करने की सलाह देते हैं।" },
        { q: "सत्यापन कैसे काम करता है?", a: "घरसेतु पहचान सत्यापन के लिए भारत के डिजिटल पब्लिक इंफ्रास्ट्रक्चर का उपयोग करता है। सत्यापित उपयोगकर्ताओं के प्रोफ़ाइल पर एक बैज दिखाई देता है।" },
        { q: "संदिग्ध विज्ञापन की रिपोर्ट कैसे करें?", a: "हर विज्ञापन में \"रिपोर्ट\" विकल्प होता है। अपनी रिपोर्ट का कारण चुनें और हमारी मॉडरेशन टीम तुरंत इसकी समीक्षा करेगी। आप safety@gharsetu.in पर भी ईमेल कर सकते हैं।" },
        { q: "अपना खाता कैसे हटाएं?", a: "अपनी प्रोफ़ाइल सेटिंग्स में जाएं और \"खाता हटाएं\" चुनें। यह घरसेतु से आपका डेटा और विज्ञापन स्थायी रूप से हटा देगा। कृपया ध्यान दें कि यह क्रिया पूर्ववत नहीं की जा सकती।" },
      ]
    : [
        { q: "How do I create a listing?", a: "Tap the \"Post Ad\" button in the navigation bar, choose a category, fill in the details about your item, upload photos, and publish. Your listing will be live after a brief review." },
        { q: "Is it free to post on GharSetu?", a: "Yes, basic listings are completely free. We may offer optional premium features in the future to boost your listing's visibility." },
        { q: "How do I contact a seller?", a: "Open any listing and use the \"Chat\" or \"Call\" button to connect directly with the seller. We recommend using in-app chat for your safety." },
        { q: "How does verification work?", a: "GharSetu uses India's Digital Public Infrastructure for identity verification. Verified users display a badge on their profile, helping build trust within the community." },
        { q: "How do I report a suspicious listing?", a: "Every listing has a \"Report\" option. Select the reason for your report and our moderation team will review it promptly. You can also email us at safety@gharsetu.in." },
        { q: "How do I delete my account?", a: "Go to your Profile settings and select \"Delete Account.\" This will permanently remove your data and listings from GharSetu. Please note this action cannot be undone." },
      ];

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

          <h1 className="font-display text-3xl md:text-4xl font-extrabold text-navy-900 dark:text-white mb-4">
            {language === "hi" ? "सहायता केंद्र" : "Help Center"}
          </h1>
          <p className="text-slate-600 dark:text-slate-300 mb-10">
            {language === "hi"
              ? "घरसेतु के उपयोग के बारे में सामान्य प्रश्नों के उत्तर यहाँ पाएं। जो नहीं मिले, उसके लिए support@gharsetu.in पर संपर्क करें।"
              : "Find answers to common questions about using GharSetu. Can't find what you're looking for? Reach out to us at support@gharsetu.in."}
          </p>

          <div className="space-y-4">
            {faqs.map((faq, i) => (
              <div
                key={i}
                className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200/60 dark:border-navy-800/60 p-5"
              >
                <h3 className="font-semibold text-navy-900 dark:text-white mb-2">
                  {faq.q}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </main>
      <MobileNav />
    </>
  );
}
