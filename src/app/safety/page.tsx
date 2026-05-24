"use client";

import Link from "next/link";
import Header from "@/components/layout/Header";
import MobileNav from "@/components/layout/MobileNav";
import { ArrowLeft, Shield, MapPin, Eye, Phone, AlertTriangle, Lock, Flag } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export default function SafetyPage() {
  const { language } = useAuth();

  const tips = language === "hi"
    ? [
        { icon: MapPin, title: "सार्वजनिक स्थान पर मिलें", desc: "हमेशा मॉल, कैफ़े या पुलिस स्टेशन के पास जैसी अच्छी रोशनी वाली सार्वजनिक जगहों पर मिलें। अपने घर पर या एकांत इलाकों में मिलने से बचें, खासकर उच्च-मूल्य की वस्तुओं के लिए।" },
        { icon: Eye, title: "भुगतान से पहले जाँच करें", desc: "कोई भी भुगतान करने से पहले वस्तु की अच्छी तरह जाँच करें। इलेक्ट्रॉनिक्स के लिए, सुनिश्चित करें कि वे चालू होते हैं और सही काम करते हैं। वाहनों के लिए, दस्तावेज़ माँगें।" },
        { icon: Phone, title: "सुरक्षित भुगतान का उपयोग करें", desc: "उच्च-मूल्य लेनदेन के लिए नकद की बजाय UPI या बैंक ट्रांसफर को प्राथमिकता दें। अपना OTP, PIN या बैंकिंग पासवर्ड कभी किसी के साथ साझा न करें।" },
        { icon: Shield, title: "सत्यापित प्रोफ़ाइल पर भरोसा करें", desc: "विक्रेता प्रोफ़ाइल पर सत्यापित बैज देखें। सत्यापित उपयोगकर्ताओं ने DPI एकीकरण के माध्यम से पहचान जाँच पूरी की है।" },
        { icon: AlertTriangle, title: "बहुत अच्छे सौदों से सावधान रहें", desc: "यदि कीमत अवास्तविक रूप से कम लगती है, तो सावधानी बरतें। बाजार दरों की जाँच करें और आगे बढ़ने से पहले समान विज्ञापनों से तुलना करें।" },
        { icon: Lock, title: "व्यक्तिगत जानकारी सुरक्षित रखें", desc: "केवल लेनदेन के लिए आवश्यक जानकारी साझा करें। अज्ञात पार्टियों को अपना घर का पता, वित्तीय विवरण या पहचान दस्तावेज़ न दें। संवाद के लिए घरसेतु की इन-ऐप चैट का उपयोग करें।" },
        { icon: Flag, title: "संदिग्ध गतिविधि की रिपोर्ट करें", desc: "अगर कुछ गड़बड़ लगे, तो अपनी सहज बुद्धि पर भरोसा करें। ऐप के माध्यम से संदिग्ध विज्ञापनों या उपयोगकर्ताओं की रिपोर्ट करें या safety@gharsetu.in पर संपर्क करें।" },
      ]
    : [
        { icon: MapPin, title: "Meet in Public Places", desc: "Always meet buyers or sellers in well-lit, public locations such as malls, cafes, or near police stations. Avoid meeting at your home or in isolated areas, especially for high-value items." },
        { icon: Eye, title: "Verify Before You Pay", desc: "Inspect the item thoroughly before making any payment. For electronics, ensure they power on and function correctly. For vehicles, request documentation and consider a professional inspection." },
        { icon: Phone, title: "Use Secure Payment Methods", desc: "Prefer UPI or bank transfers over cash for high-value transactions. Never share your OTP, PIN, or banking passwords with anyone. Be cautious of buyers who insist on unusual payment methods." },
        { icon: Shield, title: "Trust Verified Profiles", desc: "Look for the verified badge on seller profiles. Verified users have completed identity checks through our DPI integration, giving you greater confidence in the transaction." },
        { icon: AlertTriangle, title: "Beware of Deals Too Good to Be True", desc: "If a price seems unrealistically low, exercise caution. Scammers often lure victims with attractive prices. Research market rates and compare with similar listings before proceeding." },
        { icon: Lock, title: "Protect Your Personal Information", desc: "Share only the information necessary for the transaction. Do not disclose your home address, financial details, or identity documents to unknown parties. Use GharSetu's in-app chat to communicate." },
        { icon: Flag, title: "Report Suspicious Activity", desc: "If something feels off, trust your instincts. Report suspicious listings or users through the app or contact us at safety@gharsetu.in. Your reports help keep the community safe." },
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

          <h1 className="font-display text-3xl md:text-4xl font-extrabold text-navy-900 dark:text-white mb-2">
            {language === "hi" ? "सुरक्षा टिप्स" : "Safety Tips"}
          </h1>
          <p className="text-slate-600 dark:text-slate-300 mb-10">
            {language === "hi"
              ? "आपकी सुरक्षा हमारे लिए महत्वपूर्ण है। घरसेतु पर सुरक्षित अनुभव के लिए इन दिशानिर्देशों का पालन करें।"
              : "Your safety matters to us. Follow these guidelines to have a secure experience on GharSetu."}
          </p>

          <div className="space-y-4">
            {tips.map((tip, i) => {
              const Icon = tip.icon;
              return (
                <div
                  key={i}
                  className="flex gap-4 bg-white dark:bg-navy-900 rounded-xl border border-slate-200/60 dark:border-navy-800/60 p-5"
                >
                  <div className="w-10 h-10 rounded-lg bg-accent-50 dark:bg-accent-500/10 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-accent-500" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-navy-900 dark:text-white mb-1">
                      {tip.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      {tip.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
      <MobileNav />
    </>
  );
}
