"use client";

import Link from "next/link";
import Header from "@/components/layout/Header";
import MobileNav from "@/components/layout/MobileNav";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export default function TermsPage() {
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

          <h1 className="font-display text-3xl md:text-4xl font-extrabold text-navy-900 dark:text-white mb-2">
            {language === "hi" ? "सेवा की शर्तें" : "Terms of Service"}
          </h1>
          <p className="text-sm text-slate-400 dark:text-slate-500 mb-8">
            {language === "hi" ? "अंतिम अपडेट: 30 मार्च, 2026" : "Last updated: March 30, 2026"}
          </p>

          <div className="space-y-6 text-slate-600 dark:text-slate-300 leading-relaxed">
            <section>
              <h2 className="text-xl font-bold text-navy-900 dark:text-white mb-2">
                1. {language === "hi" ? "शर्तों की स्वीकृति" : "Acceptance of Terms"}
              </h2>
              <p>
                {language === "hi"
                  ? "घरसेतु प्लेटफ़ॉर्म का उपयोग करके, आप इन सेवा की शर्तों से बंधे होने के लिए सहमत होते हैं। यदि आप इन शर्तों से सहमत नहीं हैं, तो कृपया हमारी सेवाओं का उपयोग न करें।"
                  : "By accessing or using the GharSetu platform, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our services."}
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-navy-900 dark:text-white mb-2">
                2. {language === "hi" ? "पात्रता" : "Eligibility"}
              </h2>
              <p>
                {language === "hi"
                  ? "घरसेतु का उपयोग करने के लिए आपकी आयु कम से कम 18 वर्ष होनी चाहिए। प्लेटफ़ॉर्म का उपयोग करके आप प्रतिनिधित्व करते हैं कि आप इस आयु आवश्यकता को पूरा करते हैं।"
                  : "You must be at least 18 years of age to use GharSetu. By using our platform, you represent and warrant that you meet this age requirement and have the legal capacity to enter into these terms."}
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-navy-900 dark:text-white mb-2">
                3. {language === "hi" ? "उपयोगकर्ता खाते" : "User Accounts"}
              </h2>
              <p>
                {language === "hi"
                  ? "आप अपने खाते की सुरक्षा के लिए जिम्मेदार हैं। पंजीकरण के दौरान सटीक, वर्तमान और पूर्ण जानकारी प्रदान करें और अपनी खाता जानकारी अपडेट रखें।"
                  : "You are responsible for maintaining the confidentiality of your account credentials. You agree to provide accurate, current, and complete information during registration and to keep your account information updated."}
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-navy-900 dark:text-white mb-2">
                4. {language === "hi" ? "विज्ञापन और सामग्री दिशानिर्देश" : "Listing & Content Guidelines"}
              </h2>
              <p>
                {language === "hi"
                  ? "सभी विज्ञापन सटीक, कानूनी और हमारे सामुदायिक दिशानिर्देशों के अनुरूप होने चाहिए। घरसेतु किसी भी उल्लंघनकारी, भ्रामक या धोखाधड़ी वाले विज्ञापन को हटाने का अधिकार सुरक्षित रखता है।"
                  : "All listings must be accurate, lawful, and comply with our community guidelines. GharSetu reserves the right to remove any listing that violates these terms or is deemed inappropriate, misleading, or fraudulent."}
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-navy-900 dark:text-white mb-2">
                5. {language === "hi" ? "निषिद्ध गतिविधियाँ" : "Prohibited Activities"}
              </h2>
              <p>
                {language === "hi"
                  ? "उपयोगकर्ता प्लेटफ़ॉर्म पर धोखाधड़ी, स्पैम, उत्पीड़न या किसी भी अवैध गतिविधि में शामिल नहीं हो सकते। नकली सामान, हथियार और नियंत्रित पदार्थों की बिक्री सख्त वर्जित है।"
                  : "Users may not engage in fraud, spam, harassment, or any illegal activity on the platform. Selling prohibited items \u2014 including counterfeit goods, weapons, and controlled substances \u2014 is strictly forbidden."}
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-navy-900 dark:text-white mb-2">
                6. {language === "hi" ? "दायित्व की सीमा" : "Limitation of Liability"}
              </h2>
              <p>
                {language === "hi"
                  ? "घरसेतु एक मार्केटप्लेस प्लेटफ़ॉर्म है और खरीदारों और विक्रेताओं के बीच लेनदेन का पक्ष नहीं है। हम सूचीबद्ध वस्तुओं की गुणवत्ता, सुरक्षा या वैधता के लिए उत्तरदायी नहीं हैं।"
                  : "GharSetu acts as a marketplace platform and is not a party to transactions between buyers and sellers. We are not liable for the quality, safety, or legality of items listed, the accuracy of listings, or the ability of parties to complete a transaction."}
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-navy-900 dark:text-white mb-2">
                7. {language === "hi" ? "शर्तों में बदलाव" : "Changes to Terms"}
              </h2>
              <p>
                {language === "hi"
                  ? "हम समय-समय पर इन शर्तों को अपडेट कर सकते हैं। बदलावों के बाद घरसेतु का निरंतर उपयोग संशोधित शर्तों की स्वीकृति माना जाएगा।"
                  : "We may update these terms from time to time. Continued use of GharSetu after changes constitutes acceptance of the revised terms. We encourage you to review this page periodically."}
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-navy-900 dark:text-white mb-2">
                8. {language === "hi" ? "संपर्क करें" : "Contact Us"}
              </h2>
              <p>
                {language === "hi"
                  ? "इन सेवा की शर्तों के बारे में कोई भी प्रश्न हो तो support@gharsetu.in पर संपर्क करें।"
                  : "If you have any questions about these Terms of Service, please reach out to us at support@gharsetu.in."}
              </p>
            </section>
          </div>
        </div>
      </main>
      <MobileNav />
    </>
  );
}
