"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield,
  Database,
  Eye,
  Clock,
  UserCheck,
  Mail,
  Download,
  Trash2,
  Globe,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  Lock,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import Header from "@/components/layout/Header";
import MobileNav from "@/components/layout/MobileNav";
import { staggerContainer } from "@/lib/motion";

interface SectionProps {
  icon: React.ReactNode;
  titleEn: string;
  titleHi: string;
  contentEn: React.ReactNode;
  contentHi: React.ReactNode;
  lang: "en" | "hi";
  defaultOpen?: boolean;
}

function PolicySection({
  icon,
  titleEn,
  titleHi,
  contentEn,
  contentHi,
  lang,
  defaultOpen = true,
}: SectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0 },
      }}
      className="bg-white dark:bg-navy-900 border border-navy-100 dark:border-navy-800 rounded-2xl overflow-hidden"
    >
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 p-5 text-left hover:bg-navy-50 dark:hover:bg-navy-800/50 transition-colors"
      >
        <div className="w-10 h-10 rounded-xl bg-accent-50 dark:bg-accent-900/30 flex items-center justify-center shrink-0">
          {icon}
        </div>
        <h2 className="flex-1 text-body-sm font-semibold text-navy-900 dark:text-navy-100">
          {lang === "hi" ? titleHi : titleEn}
        </h2>
        {open ? (
          <ChevronUp className="w-5 h-5 text-navy-400" />
        ) : (
          <ChevronDown className="w-5 h-5 text-navy-400" />
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 text-caption text-navy-600 dark:text-navy-400 leading-relaxed space-y-3">
              {lang === "hi" ? contentHi : contentEn}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function PrivacyPolicyPage() {
  const { language } = useAuth();
  const [lang, setLang] = useState<"en" | "hi">(language || "en");

  const lastUpdated = "2026-04-01";

  return (
    <>
      <Header />
      <main className="min-h-screen bg-navy-50 dark:bg-navy-950 pb-24 pt-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          {/* Back link */}
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-navy-600 dark:text-accent-400 hover:underline mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            {lang === "hi" ? "होम पर वापस जाएं" : "Back to Home"}
          </Link>

          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <div className="w-16 h-16 rounded-2xl bg-accent-50 dark:bg-accent-900/30 flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-accent-600 dark:text-accent-400" />
            </div>
            <h1 className="text-heading-md font-bold text-navy-900 dark:text-navy-100 mb-2">
              {lang === "hi" ? "गोपनीयता नीति" : "Privacy Policy"}
            </h1>
            <p className="text-body-sm text-navy-500 dark:text-navy-400">
              {lang === "hi"
                ? "डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 (DPDP) के अनुसार"
                : "In compliance with the Digital Personal Data Protection Act, 2023 (DPDP)"}
            </p>
            <p className="text-caption text-navy-400 dark:text-navy-500 mt-1">
              {lang === "hi"
                ? `अंतिम अपडेट: ${lastUpdated}`
                : `Last updated: ${lastUpdated}`}
            </p>

            {/* Language toggle */}
            <button
              onClick={() => setLang(lang === "en" ? "hi" : "en")}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-navy-200 dark:border-navy-700 text-body-sm font-medium text-navy-600 dark:text-navy-400 hover:bg-navy-100 dark:hover:bg-navy-800 transition-colors"
            >
              <Globe className="w-4 h-4" />
              {lang === "en" ? "हिंदी में पढ़ें" : "Read in English"}
            </button>
          </motion.div>

          {/* Sections */}
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="space-y-4"
          >
            {/* 1. What Data We Collect */}
            <PolicySection
              lang={lang}
              icon={
                <Database className="w-5 h-5 text-accent-600 dark:text-accent-400" />
              }
              titleEn="1. What Data We Collect"
              titleHi="1. हम कौन सा डेटा एकत्र करते हैं"
              contentEn={
                <>
                  <p>
                    GharSetu collects the following categories of personal data:
                  </p>
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li>
                      <strong>Account Information:</strong> Name, email address,
                      phone number, password (encrypted), profile avatar,
                      language preference.
                    </li>
                    <li>
                      <strong>Listing Data:</strong> Titles, descriptions,
                      prices, categories, images, and location (city, area,
                      pincode) of items you post.
                    </li>
                    <li>
                      <strong>Communication Data:</strong> Messages exchanged
                      with other users through our platform.
                    </li>
                    <li>
                      <strong>Device Information:</strong> Browser type,
                      operating system, screen resolution, device model,
                      hardware details (CPU cores, RAM, GPU), battery status,
                      and browser fingerprint for security purposes.
                    </li>
                    <li>
                      <strong>Network Information:</strong> IP address,
                      approximate geographic location (city/state), internet
                      service provider, and connection type.
                    </li>
                    <li>
                      <strong>Usage Data:</strong> Pages visited, searches
                      performed, listings viewed, session duration, click
                      patterns, and engagement metrics.
                    </li>
                    <li>
                      <strong>Location Data:</strong> Approximate location based
                      on IP address, and precise geolocation only if you
                      explicitly grant permission.
                    </li>
                    <li>
                      <strong>Voice Search Data:</strong> Audio transcripts from
                      voice search feature (if used), along with confidence
                      scores and language metadata.
                    </li>
                    <li>
                      <strong>Verification Data:</strong> Identity documents
                      submitted for seller verification (Aadhaar, PAN, DL, Voter
                      ID, Passport). Only the last 4 digits of the ID number are
                      stored.
                    </li>
                  </ul>
                </>
              }
              contentHi={
                <>
                  <p>
                    घरसेतु निम्नलिखित श्रेणियों का व्यक्तिगत डेटा एकत्र करता
                    है:
                  </p>
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li>
                      <strong>खाता जानकारी:</strong> नाम, ईमेल पता, फ़ोन नंबर,
                      पासवर्ड (एन्क्रिप्टेड), प्रोफ़ाइल अवतार, भाषा
                      प्राथमिकता।
                    </li>
                    <li>
                      <strong>लिस्टिंग डेटा:</strong> आपके द्वारा पोस्ट की गई
                      वस्तुओं के शीर्षक, विवरण, कीमत, श्रेणियां, चित्र और
                      स्थान (शहर, क्षेत्र, पिनकोड)।
                    </li>
                    <li>
                      <strong>संचार डेटा:</strong> हमारे प्लेटफ़ॉर्म के माध्यम
                      से अन्य उपयोगकर्ताओं के साथ आदान-प्रदान किए गए संदेश।
                    </li>
                    <li>
                      <strong>डिवाइस जानकारी:</strong> सुरक्षा उद्देश्यों के
                      लिए ब्राउज़र प्रकार, ऑपरेटिंग सिस्टम, स्क्रीन
                      रिज़ॉल्यूशन, डिवाइस मॉडल, हार्डवेयर विवरण (CPU, RAM,
                      GPU), बैटरी स्थिति और ब्राउज़र फ़िंगरप्रिंट।
                    </li>
                    <li>
                      <strong>नेटवर्क जानकारी:</strong> IP पता, अनुमानित
                      भौगोलिक स्थान (शहर/राज्य), इंटरनेट सेवा प्रदाता और
                      कनेक्शन प्रकार।
                    </li>
                    <li>
                      <strong>उपयोग डेटा:</strong> देखे गए पृष्ठ, की गई खोजें,
                      देखी गई लिस्टिंग, सत्र अवधि, क्लिक पैटर्न और जुड़ाव
                      मेट्रिक्स।
                    </li>
                    <li>
                      <strong>स्थान डेटा:</strong> IP पते पर आधारित अनुमानित
                      स्थान, और सटीक जियोलोकेशन केवल तभी जब आप स्पष्ट रूप से
                      अनुमति देते हैं।
                    </li>
                    <li>
                      <strong>वॉयस सर्च डेटा:</strong> वॉयस सर्च फ़ीचर से
                      ऑडियो ट्रांसक्रिप्ट (यदि उपयोग किया जाता है), साथ ही
                      कॉन्फिडेंस स्कोर और भाषा मेटाडेटा।
                    </li>
                    <li>
                      <strong>सत्यापन डेटा:</strong> विक्रेता सत्यापन के लिए
                      प्रस्तुत पहचान दस्तावेज़ (आधार, PAN, DL, वोटर आईडी,
                      पासपोर्ट)। केवल ID नंबर के अंतिम 4 अंक संग्रहित किए जाते
                      हैं।
                    </li>
                  </ul>
                </>
              }
            />

            {/* 2. Why We Collect It */}
            <PolicySection
              lang={lang}
              icon={
                <Eye className="w-5 h-5 text-accent-600 dark:text-accent-400" />
              }
              titleEn="2. Why We Collect It (Purpose & Lawful Basis)"
              titleHi="2. हम इसे क्यों एकत्र करते हैं (उद्देश्य और कानूनी आधार)"
              contentEn={
                <>
                  <p>
                    Under the DPDP Act 2023, we process your personal data for
                    the following lawful purposes:
                  </p>
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li>
                      <strong>Contract Performance (Section 4):</strong> To
                      create and maintain your account, process your listings,
                      facilitate buyer-seller communication, and provide our
                      classifieds service.
                    </li>
                    <li>
                      <strong>Consent (Section 6):</strong> For analytics
                      tracking, marketing communications, and personalized
                      recommendations -- only when you provide explicit consent.
                    </li>
                    <li>
                      <strong>Legitimate Interest (Section 7):</strong> For
                      platform security (fraud detection via device
                      fingerprinting, abuse prevention), service improvement, and
                      protecting the rights of other users.
                    </li>
                    <li>
                      <strong>Legal Obligation:</strong> To comply with Indian
                      laws, respond to lawful requests from authorities, and
                      maintain records as required by law.
                    </li>
                  </ul>
                </>
              }
              contentHi={
                <>
                  <p>
                    DPDP अधिनियम 2023 के तहत, हम निम्नलिखित कानूनी उद्देश्यों
                    के लिए आपके व्यक्तिगत डेटा को प्रोसेस करते हैं:
                  </p>
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li>
                      <strong>अनुबंध निष्पादन (धारा 4):</strong> आपका खाता
                      बनाने और बनाए रखने, आपकी लिस्टिंग प्रोसेस करने,
                      खरीदार-विक्रेता संचार की सुविधा प्रदान करने और हमारी
                      क्लासीफाइड सेवा प्रदान करने के लिए।
                    </li>
                    <li>
                      <strong>सहमति (धारा 6):</strong> एनालिटिक्स ट्रैकिंग,
                      मार्केटिंग संचार और व्यक्तिगत सिफारिशों के लिए -- केवल
                      तभी जब आप स्पष्ट सहमति प्रदान करते हैं।
                    </li>
                    <li>
                      <strong>वैध हित (धारा 7):</strong> प्लेटफ़ॉर्म सुरक्षा
                      (डिवाइस फ़िंगरप्रिंटिंग द्वारा धोखाधड़ी का पता लगाना,
                      दुरुपयोग की रोकथाम), सेवा सुधार और अन्य उपयोगकर्ताओं के
                      अधिकारों की रक्षा के लिए।
                    </li>
                    <li>
                      <strong>कानूनी दायित्व:</strong> भारतीय कानूनों का पालन
                      करने, अधिकारियों के वैध अनुरोधों का जवाब देने और कानून
                      द्वारा आवश्यक रिकॉर्ड बनाए रखने के लिए।
                    </li>
                  </ul>
                </>
              }
            />

            {/* 3. How We Use It */}
            <PolicySection
              lang={lang}
              icon={
                <Eye className="w-5 h-5 text-accent-600 dark:text-accent-400" />
              }
              titleEn="3. How We Use Your Data"
              titleHi="3. हम आपके डेटा का उपयोग कैसे करते हैं"
              contentEn={
                <>
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li>
                      <strong>Service Delivery:</strong> Displaying your listings
                      to potential buyers, enabling messaging between users,
                      sending notifications about listing status and messages.
                    </li>
                    <li>
                      <strong>Security:</strong> Device fingerprinting and IP
                      logging to detect fraudulent accounts, prevent spam, and
                      protect against unauthorized access. We maintain device
                      logs for 180 days.
                    </li>
                    <li>
                      <strong>Analytics (with consent):</strong> Understanding
                      usage patterns, popular categories, search trends, and
                      session behavior to improve the platform experience.
                    </li>
                    <li>
                      <strong>Communication:</strong> Sending transactional
                      notifications (listing approvals, new messages), and
                      marketing communications only with your consent.
                    </li>
                    <li>
                      <strong>Trust & Verification:</strong> Computing trust
                      scores based on verification status, listing quality, and
                      user behavior to help buyers make informed decisions.
                    </li>
                  </ul>
                  <p className="mt-2 font-medium">We do NOT:</p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>Sell your personal data to third parties</li>
                    <li>Share your data with advertisers</li>
                    <li>
                      Use your data for automated decision-making that affects
                      your legal rights
                    </li>
                    <li>
                      Transfer your data outside India without appropriate
                      safeguards
                    </li>
                  </ul>
                </>
              }
              contentHi={
                <>
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li>
                      <strong>सेवा वितरण:</strong> संभावित खरीदारों को आपकी
                      लिस्टिंग दिखाना, उपयोगकर्ताओं के बीच मैसेजिंग सक्षम
                      करना, लिस्टिंग स्थिति और संदेशों के बारे में सूचनाएं
                      भेजना।
                    </li>
                    <li>
                      <strong>सुरक्षा:</strong> धोखाधड़ी वाले खातों का पता
                      लगाने, स्पैम रोकने और अनधिकृत पहुंच से बचाव के लिए
                      डिवाइस फ़िंगरप्रिंटिंग और IP लॉगिंग। हम 180 दिनों तक
                      डिवाइस लॉग रखते हैं।
                    </li>
                    <li>
                      <strong>एनालिटिक्स (सहमति के साथ):</strong> प्लेटफ़ॉर्म
                      अनुभव को बेहतर बनाने के लिए उपयोग पैटर्न, लोकप्रिय
                      श्रेणियों, खोज रुझानों और सत्र व्यवहार को समझना।
                    </li>
                    <li>
                      <strong>संचार:</strong> ट्रांसैक्शनल नोटिफिकेशन (लिस्टिंग
                      स्वीकृतियां, नए संदेश) भेजना, और मार्केटिंग संचार केवल
                      आपकी सहमति से।
                    </li>
                    <li>
                      <strong>विश्वास और सत्यापन:</strong> खरीदारों को सूचित
                      निर्णय लेने में मदद करने के लिए सत्यापन स्थिति, लिस्टिंग
                      गुणवत्ता और उपयोगकर्ता व्यवहार के आधार पर विश्वास स्कोर
                      की गणना करना।
                    </li>
                  </ul>
                  <p className="mt-2 font-medium">हम यह नहीं करते:</p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>
                      आपका व्यक्तिगत डेटा तीसरे पक्ष को बेचना
                    </li>
                    <li>विज्ञापनदाताओं के साथ आपका डेटा साझा करना</li>
                    <li>
                      स्वचालित निर्णय लेने के लिए आपके डेटा का उपयोग करना जो
                      आपके कानूनी अधिकारों को प्रभावित करता है
                    </li>
                    <li>
                      उचित सुरक्षा उपायों के बिना आपके डेटा को भारत के बाहर
                      स्थानांतरित करना
                    </li>
                  </ul>
                </>
              }
            />

            {/* 4. Data Retention */}
            <PolicySection
              lang={lang}
              icon={
                <Clock className="w-5 h-5 text-accent-600 dark:text-accent-400" />
              }
              titleEn="4. Data Retention"
              titleHi="4. डेटा प्रतिधारण"
              contentEn={
                <>
                  <p>
                    We retain your data only as long as necessary for the
                    purposes outlined above:
                  </p>
                  <div className="mt-2 overflow-x-auto">
                    <table className="w-full text-left text-caption">
                      <thead>
                        <tr className="border-b border-navy-200 dark:border-navy-700">
                          <th className="py-2 pr-4 font-semibold text-navy-800 dark:text-navy-200">
                            Data Type
                          </th>
                          <th className="py-2 font-semibold text-navy-800 dark:text-navy-200">
                            Retention Period
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                        <tr>
                          <td className="py-2 pr-4">Account data</td>
                          <td>Until account deletion</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4">Listings</td>
                          <td>Until deleted or 2 years after expiry</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4">Messages</td>
                          <td>Until account deletion</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4">Analytics events</td>
                          <td>12 months (auto-deleted via TTL)</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4">Device logs</td>
                          <td>180 days (auto-deleted via TTL)</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4">Voice search logs</td>
                          <td>180 days (auto-deleted via TTL)</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4">Session data</td>
                          <td>12 months</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4">Hourly statistics</td>
                          <td>90 days (auto-deleted, aggregated)</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4">Daily statistics</td>
                          <td>Indefinitely (aggregated, non-personal)</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4">Audit logs</td>
                          <td>3 years (legal requirement)</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4">
                            Verification documents
                          </td>
                          <td>90 days after verification complete</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </>
              }
              contentHi={
                <>
                  <p>
                    हम आपका डेटा केवल उपरोक्त उद्देश्यों के लिए आवश्यक अवधि
                    तक रखते हैं:
                  </p>
                  <div className="mt-2 overflow-x-auto">
                    <table className="w-full text-left text-caption">
                      <thead>
                        <tr className="border-b border-navy-200 dark:border-navy-700">
                          <th className="py-2 pr-4 font-semibold text-navy-800 dark:text-navy-200">
                            डेटा प्रकार
                          </th>
                          <th className="py-2 font-semibold text-navy-800 dark:text-navy-200">
                            प्रतिधारण अवधि
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                        <tr>
                          <td className="py-2 pr-4">खाता डेटा</td>
                          <td>खाता हटाने तक</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4">लिस्टिंग</td>
                          <td>हटाने तक या समाप्ति के 2 वर्ष बाद</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4">संदेश</td>
                          <td>खाता हटाने तक</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4">एनालिटिक्स इवेंट</td>
                          <td>12 महीने (TTL द्वारा स्वतः हटाए जाते हैं)</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4">डिवाइस लॉग</td>
                          <td>180 दिन (TTL द्वारा स्वतः हटाए जाते हैं)</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4">वॉयस सर्च लॉग</td>
                          <td>180 दिन (TTL द्वारा स्वतः हटाए जाते हैं)</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4">सत्र डेटा</td>
                          <td>12 महीने</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4">प्रति घंटा आंकड़े</td>
                          <td>90 दिन (स्वतः हटाए, एकत्रित)</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4">दैनिक आंकड़े</td>
                          <td>अनिश्चित काल (एकत्रित, गैर-व्यक्तिगत)</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4">ऑडिट लॉग</td>
                          <td>3 वर्ष (कानूनी आवश्यकता)</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4">सत्यापन दस्तावेज़</td>
                          <td>सत्यापन पूर्ण होने के 90 दिन बाद</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </>
              }
            />

            {/* 5. Your Rights */}
            <PolicySection
              lang={lang}
              icon={
                <UserCheck className="w-5 h-5 text-accent-600 dark:text-accent-400" />
              }
              titleEn="5. Your Rights Under DPDP Act 2023"
              titleHi="5. DPDP अधिनियम 2023 के तहत आपके अधिकार"
              contentEn={
                <>
                  <p>
                    As a Data Principal under the DPDP Act, you have the
                    following rights:
                  </p>
                  <ul className="list-disc pl-5 space-y-2">
                    <li>
                      <strong>Right to Access (Section 11):</strong> You can
                      request a complete copy of all personal data we hold about
                      you. Use the data export feature in your{" "}
                      <a
                        href="/profile/privacy"
                        className="text-accent-600 dark:text-accent-400 underline"
                      >
                        Privacy Settings
                      </a>
                      .
                    </li>
                    <li>
                      <strong>Right to Correction (Section 12):</strong> You can
                      update your personal information at any time through your
                      profile settings.
                    </li>
                    <li>
                      <strong>Right to Erasure (Section 12):</strong> You can
                      request complete deletion of your account and all
                      associated data. This action is irreversible. Use the
                      account deletion feature in your{" "}
                      <a
                        href="/profile/privacy"
                        className="text-accent-600 dark:text-accent-400 underline"
                      >
                        Privacy Settings
                      </a>
                      .
                    </li>
                    <li>
                      <strong>Right to Withdraw Consent (Section 6):</strong> You
                      can withdraw consent for analytics and marketing data
                      processing at any time through the consent preferences
                      banner or your privacy settings.
                    </li>
                    <li>
                      <strong>
                        Right to Grievance Redressal (Section 13):
                      </strong>{" "}
                      You can raise a complaint about our data processing
                      practices by contacting our Data Protection Officer.
                    </li>
                    <li>
                      <strong>Right to Nominate (Section 14):</strong> You can
                      nominate another person to exercise your data rights in
                      case of your death or incapacity.
                    </li>
                  </ul>
                </>
              }
              contentHi={
                <>
                  <p>
                    DPDP अधिनियम के तहत एक डेटा प्रिंसिपल के रूप में, आपके
                    पास निम्नलिखित अधिकार हैं:
                  </p>
                  <ul className="list-disc pl-5 space-y-2">
                    <li>
                      <strong>पहुंच का अधिकार (धारा 11):</strong> आप हमारे पास
                      मौजूद आपके सभी व्यक्तिगत डेटा की पूरी प्रतिलिपि का
                      अनुरोध कर सकते हैं। अपनी{" "}
                      <a
                        href="/profile/privacy"
                        className="text-accent-600 dark:text-accent-400 underline"
                      >
                        गोपनीयता सेटिंग्स
                      </a>{" "}
                      में डेटा निर्यात सुविधा का उपयोग करें।
                    </li>
                    <li>
                      <strong>सुधार का अधिकार (धारा 12):</strong> आप किसी भी
                      समय अपनी प्रोफ़ाइल सेटिंग्स के माध्यम से अपनी व्यक्तिगत
                      जानकारी अपडेट कर सकते हैं।
                    </li>
                    <li>
                      <strong>मिटाने का अधिकार (धारा 12):</strong> आप अपने खाते
                      और सभी संबंधित डेटा को पूरी तरह से हटाने का अनुरोध कर
                      सकते हैं। यह क्रिया अपरिवर्तनीय है। अपनी{" "}
                      <a
                        href="/profile/privacy"
                        className="text-accent-600 dark:text-accent-400 underline"
                      >
                        गोपनीयता सेटिंग्स
                      </a>{" "}
                      में खाता हटाने की सुविधा का उपयोग करें।
                    </li>
                    <li>
                      <strong>
                        सहमति वापस लेने का अधिकार (धारा 6):
                      </strong>{" "}
                      आप किसी भी समय सहमति प्राथमिकता बैनर या अपनी गोपनीयता
                      सेटिंग्स के माध्यम से एनालिटिक्स और मार्केटिंग डेटा
                      प्रोसेसिंग के लिए सहमति वापस ले सकते हैं।
                    </li>
                    <li>
                      <strong>
                        शिकायत निवारण का अधिकार (धारा 13):
                      </strong>{" "}
                      आप हमारे डेटा संरक्षण अधिकारी से संपर्क करके हमारी डेटा
                      प्रोसेसिंग प्रथाओं के बारे में शिकायत दर्ज कर सकते हैं।
                    </li>
                    <li>
                      <strong>नामांकन का अधिकार (धारा 14):</strong> आप अपनी
                      मृत्यु या अक्षमता के मामले में अपने डेटा अधिकारों का
                      प्रयोग करने के लिए किसी अन्य व्यक्ति को नामांकित कर सकते
                      हैं।
                    </li>
                  </ul>
                </>
              }
            />

            {/* 6. Data Security */}
            <PolicySection
              lang={lang}
              icon={
                <Lock className="w-5 h-5 text-accent-600 dark:text-accent-400" />
              }
              titleEn="6. Data Security"
              titleHi="6. डेटा सुरक्षा"
              contentEn={
                <>
                  <p>
                    We implement appropriate technical and organizational
                    measures to protect your data:
                  </p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>
                      Passwords are hashed using bcrypt with salt rounds
                    </li>
                    <li>
                      All data transmission is encrypted via HTTPS/TLS
                    </li>
                    <li>
                      Database access is restricted with role-based
                      authentication
                    </li>
                    <li>PII is redacted from application logs</li>
                    <li>
                      Regular security audits and vulnerability assessments
                    </li>
                    <li>
                      Rate limiting on all API endpoints to prevent abuse
                    </li>
                    <li>
                      Device fingerprinting for suspicious activity detection
                    </li>
                    <li>
                      JWT-based session management with periodic re-validation
                    </li>
                  </ul>
                </>
              }
              contentHi={
                <>
                  <p>
                    हम आपके डेटा की सुरक्षा के लिए उचित तकनीकी और संगठनात्मक
                    उपाय लागू करते हैं:
                  </p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>
                      पासवर्ड bcrypt के साथ सॉल्ट राउंड्स का उपयोग करके हैश
                      किए जाते हैं
                    </li>
                    <li>
                      सभी डेटा ट्रांसमिशन HTTPS/TLS के माध्यम से एन्क्रिप्टेड
                      है
                    </li>
                    <li>
                      डेटाबेस एक्सेस रोल-आधारित प्रमाणीकरण से प्रतिबंधित है
                    </li>
                    <li>एप्लिकेशन लॉग से PII को हटाया जाता है</li>
                    <li>नियमित सुरक्षा ऑडिट और भेद्यता मूल्यांकन</li>
                    <li>
                      दुरुपयोग रोकने के लिए सभी API एंडपॉइंट्स पर रेट
                      लिमिटिंग
                    </li>
                    <li>
                      संदिग्ध गतिविधि का पता लगाने के लिए डिवाइस
                      फ़िंगरप्रिंटिंग
                    </li>
                    <li>
                      आवधिक पुनर्सत्यापन के साथ JWT-आधारित सत्र प्रबंधन
                    </li>
                  </ul>
                </>
              }
            />

            {/* 7. Contact */}
            <PolicySection
              lang={lang}
              icon={
                <Mail className="w-5 h-5 text-accent-600 dark:text-accent-400" />
              }
              titleEn="7. Contact & Grievance Officer"
              titleHi="7. संपर्क और शिकायत अधिकारी"
              contentEn={
                <>
                  <p>
                    For any questions, concerns, or to exercise your data rights,
                    contact our Data Protection Officer:
                  </p>
                  <div className="mt-2 p-3 bg-navy-50 dark:bg-navy-800/50 rounded-xl space-y-1">
                    <p>
                      <strong>Data Protection Officer</strong>
                    </p>
                    <p>GharSetu</p>
                    <p>Email: privacy@gharsetu.in</p>
                  </div>
                  <p className="mt-2">
                    We will respond to your request within 72 hours as required
                    by the DPDP Act. If you are not satisfied with our response,
                    you may file a complaint with the Data Protection Board of
                    India.
                  </p>
                </>
              }
              contentHi={
                <>
                  <p>
                    किसी भी प्रश्न, चिंता या अपने डेटा अधिकारों का प्रयोग करने
                    के लिए, हमारे डेटा संरक्षण अधिकारी से संपर्क करें:
                  </p>
                  <div className="mt-2 p-3 bg-navy-50 dark:bg-navy-800/50 rounded-xl space-y-1">
                    <p>
                      <strong>डेटा संरक्षण अधिकारी</strong>
                    </p>
                    <p>घरसेतु</p>
                    <p>ईमेल: privacy@gharsetu.in</p>
                  </div>
                  <p className="mt-2">
                    हम DPDP अधिनियम की आवश्यकता के अनुसार 72 घंटों के भीतर
                    आपके अनुरोध का जवाब देंगे। यदि आप हमारी प्रतिक्रिया से
                    संतुष्ट नहीं हैं, तो आप भारत के डेटा संरक्षण बोर्ड में
                    शिकायत दर्ज कर सकते हैं।
                  </p>
                </>
              }
            />

            {/* Quick Actions */}
            <motion.div
              variants={{
                hidden: { opacity: 0, y: 20 },
                visible: { opacity: 1, y: 0 },
              }}
              className="bg-accent-50 dark:bg-accent-900/20 border border-accent-200 dark:border-accent-800 rounded-2xl p-5"
            >
              <h3 className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 mb-3">
                {lang === "hi" ? "त्वरित कार्रवाइयां" : "Quick Actions"}
              </h3>
              <div className="flex flex-wrap gap-3">
                <a
                  href="/profile/privacy"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-accent-500 text-white text-body-sm font-semibold hover:bg-accent-600 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  {lang === "hi"
                    ? "अपना डेटा निर्यात करें"
                    : "Export Your Data"}
                </a>
                <a
                  href="/profile/privacy"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 text-body-sm font-medium hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  {lang === "hi" ? "खाता हटाएं" : "Delete Account"}
                </a>
                <a
                  href="/profile"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-navy-200 dark:border-navy-700 text-navy-600 dark:text-navy-400 text-body-sm font-medium hover:bg-navy-100 dark:hover:bg-navy-800 transition-colors"
                >
                  <UserCheck className="w-4 h-4" />
                  {lang === "hi" ? "प्रोफ़ाइल अपडेट करें" : "Update Profile"}
                </a>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </main>
      <MobileNav />
    </>
  );
}
