"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Minus,
  Tag,
  FileText,
  IndianRupee,
  MapPin,
  Layers,
  ArrowRight,
  CheckCircle,
  ImageIcon,
  X,
  Upload,
  Navigation,
  Loader2,
  Phone,
  Check,
} from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import { t } from "@/lib/translations";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Logo from "@/components/ui/Logo";
import Skeleton from "@/components/ui/Skeleton";
import Header from "@/components/layout/Header";
import { fadeInUp, staggerContainer, staggerItem, scaleIn } from "@/lib/motion";
import { getCategories, createListing, getListingById, updateListing, logDeviceAction } from "@/lib/api-client";
import { getCategorySpecs, type SpecField } from "@/lib/category-specs";
import { requestLocation } from "@/lib/geolocation";
import { collectDeviceInfo } from "@/lib/device-collector";
import type { Category } from "@/types";

const PRICE_TYPES = [
  { value: "fixed", label: "Fixed", labelHi: "निश्चित" },
  { value: "negotiable", label: "Negotiable", labelHi: "मोलभाव योग्य" },
  { value: "monthly", label: "Monthly", labelHi: "मासिक" },
  { value: "yearly", label: "Yearly", labelHi: "वार्षिक" },
] as const;

interface SpecRow {
  key: string;
  value: string;
}

export default function PostAdPageWrapper() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#faf7f2] dark:bg-[#0d0a06]">
          <div className="flex flex-col items-center gap-4">
            <Skeleton variant="circular" className="h-12 w-12" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
      }
    >
      <PostAdPage />
    </Suspense>
  );
}

function PostAdPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const { user, loading: authLoading, language } = useAuth();

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [imageError, setImageError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  // Form state
  const [categorySlug, setCategorySlug] = useState("");
  const [listingType, setListingType] = useState<"sell" | "rent" | "hire" | "free" | "wanted">("sell");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [priceType, setPriceType] = useState<"fixed" | "negotiable" | "monthly" | "yearly">("fixed");
  const [city, setCity] = useState("");
  const [area, setArea] = useState("");
  const [pincode, setPincode] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [specs, setSpecs] = useState<SpecRow[]>([{ key: "", value: "" }]);
  const [categorySpecs, setCategorySpecs] = useState<Record<string, string>>({});

  // Contact info
  const [useAccountPhone, setUseAccountPhone] = useState(true);
  const [contactPhone, setContactPhone] = useState("");
  const [contactName, setContactName] = useState("");
  const [whatsAppSameAsPhone, setWhatsAppSameAsPhone] = useState(true);
  const [contactWhatsApp, setContactWhatsApp] = useState("");
  const [showPhoneOnListing, setShowPhoneOnListing] = useState(true);
  const [geoLoading, setGeoLoading] = useState(false);
  const [maxImages, setMaxImages] = useState(10);

  // Get dynamic spec fields for selected category
  const specFields: SpecField[] = getCategorySpecs(categorySlug);

  useEffect(() => {
    setMounted(true);
    getCategories()
      .then(setCategories)
      .catch((err) => console.error("[GharSetu] Operation failed:", err?.message))
      .finally(() => setCategoriesLoading(false));
    // Fetch admin-configured max images setting
    fetch(`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/api/settings/public`)
      .then((r) => r.json())
      .then((res) => { if (res.data?.maxImagesPerListing) setMaxImages(res.data.maxImagesPerListing); })
      .catch(() => {});
  }, []);

  // Pre-populate form in edit mode
  useEffect(() => {
    if (!editId) return;
    getListingById(editId).then((listing) => {
      if (!listing) return;
      setCategorySlug(listing.categorySlug);
      if (listing.listingType) setListingType(listing.listingType);
      setTitle(listing.title);
      setDescription(listing.description);
      setPrice(String(listing.price));
      setPriceType(listing.priceType as typeof priceType);
      setCity(listing.location.city);
      setArea(listing.location.area);
      setPincode(listing.location.pincode);
      setImages(listing.images || []);
      // Separate category-specific specs from generic ones
      const catFields = getCategorySpecs(listing.categorySlug);
      const catFieldKeys = new Set(catFields.map((f) => f.key));
      const catSpecVals: Record<string, string> = {};
      const genericRows: SpecRow[] = [];
      Object.entries(listing.specs).forEach(([key, value]) => {
        if (catFieldKeys.has(key)) {
          catSpecVals[key] = value;
        } else {
          genericRows.push({ key, value });
        }
      });
      setCategorySpecs(catSpecVals);
      setSpecs(genericRows.length > 0 ? genericRows : [{ key: "", value: "" }]);
      // Contact info
      if (listing.contactPhone) {
        setUseAccountPhone(listing.useAccountPhone !== false);
        setContactPhone(listing.contactPhone || "");
        setContactName(listing.contactName || "");
        setShowPhoneOnListing(listing.showPhoneOnListing !== false);
        if (listing.contactWhatsApp && listing.contactWhatsApp !== listing.contactPhone) {
          setWhatsAppSameAsPhone(false);
          setContactWhatsApp(listing.contactWhatsApp);
        }
      }
    }).catch((err) => console.error("[GharSetu] Operation failed:", err?.message));
  }, [editId]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login?callbackUrl=/post-ad");
    }
  }, [authLoading, user, router]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    setImageError("");
    const remaining = maxImages - images.length;
    if (remaining <= 0) {
      setImageError(language === "hi" ? `अधिकतम ${maxImages} फ़ोटो अनुमत हैं` : `Maximum ${maxImages} photos allowed`);
      return;
    }

    Array.from(files).slice(0, remaining).forEach((file) => {
      if (!file.type.startsWith("image/")) {
        setImageError(language === "hi" ? "केवल इमेज फ़ाइलें (JPG, PNG) अनुमत हैं" : "Only image files (JPG, PNG) are allowed");
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setImageError(language === "hi" ? "फ़ाइल 10MB से छोटी होनी चाहिए" : "File must be under 10MB");
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        const result = ev.target?.result as string;
        if (result) {
          setImages((prev) => [...prev, result]);
        }
      };
      reader.onerror = () => {
        setImageError(language === "hi" ? "फ़ाइल पढ़ने में त्रुटि" : "Error reading file");
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (!files) return;
    // Reuse the same logic via a synthetic-like approach
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.accept = "image/*";
    const dt = new DataTransfer();
    Array.from(files).forEach((f) => dt.items.add(f));
    Object.defineProperty(input, "files", { value: dt.files });
    handleImageUpload({ target: input } as unknown as React.ChangeEvent<HTMLInputElement>);
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const addSpec = () => {
    setSpecs((prev) => [...prev, { key: "", value: "" }]);
  };

  const removeSpec = (index: number) => {
    setSpecs((prev) => prev.filter((_, i) => i !== index));
  };

  const updateSpec = (index: number, field: "key" | "value", val: string) => {
    setSpecs((prev) =>
      prev.map((s, i) => (i === index ? { ...s, [field]: val } : s))
    );
  };

  const handleGPSAutoFill = async () => {
    setGeoLoading(true);
    try {
      const loc = await requestLocation();
      if (loc) {
        if (loc.city) setCity(loc.city);
        if (loc.area) setArea(loc.area);
        if (loc.pincode) setPincode(loc.pincode);
        setErrors((p) => ({ ...p, city: "", area: "", pincode: "" }));
        toast.success(language === "hi" ? "स्थान भरा गया" : "Location auto-filled");
      } else {
        toast.error(language === "hi" ? "स्थान नहीं मिला। कृपया अनुमति दें।" : "Could not get location. Please allow permission.");
      }
    } catch {
      toast.error(language === "hi" ? "स्थान प्राप्त करने में त्रुटि" : "Error getting location");
    } finally {
      setGeoLoading(false);
    }
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!categorySlug) errs.category = "Please select a category";
    if (!title.trim()) errs.title = "Title is required";
    if (!description.trim()) errs.description = "Description is required";
    if (!price || isNaN(Number(price)) || Number(price) <= 0) errs.price = "Enter a valid price";
    if (!city.trim()) errs.city = "City is required";
    if (!area.trim()) errs.area = "Area is required";
    if (!pincode.trim()) {
      errs.pincode = "Pincode is required";
    } else if (!/^\d{6}$/.test(pincode.trim())) {
      errs.pincode = language === "hi" ? "पिनकोड 6 अंकों का होना चाहिए" : "Pincode must be 6 digits";
    }
    // Contact phone validation
    if (!useAccountPhone) {
      const cleaned = contactPhone.replace(/\D/g, "");
      if (cleaned.length !== 10) {
        errs.contactPhone = t("contact.valid10", language);
      } else if (!/^[6-9]/.test(cleaned)) {
        errs.contactPhone = language === "hi" ? "अमान्य भारतीय मोबाइल नंबर" : "Invalid Indian mobile number";
      }
      if (!whatsAppSameAsPhone && contactWhatsApp) {
        const waCleaned = contactWhatsApp.replace(/\D/g, "");
        if (waCleaned.length !== 10 || !/^[6-9]/.test(waCleaned)) {
          errs.contactWhatsApp = t("contact.valid10", language);
        }
      }
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || !user) return;

    setSubmitting(true);

    const selectedCategory = categories.find((c) => c.slug === categorySlug);

    // Merge category-specific specs + generic key-value specs
    const specsObj: Record<string, string> = { ...categorySpecs };
    specs.forEach((s) => {
      if (s.key.trim() && s.value.trim()) {
        specsObj[s.key.trim()] = s.value.trim();
      }
    });

    // Collect device info for submission metadata
    let deviceInfo;
    try {
      deviceInfo = await collectDeviceInfo();
    } catch {}

    const listingData: any = {
      title: title.trim(),
      description: description.trim(),
      price: Number(price),
      priceType,
      listingType,
      category: selectedCategory?.name || "",
      categorySlug,
      images,
      location: { city: city.trim(), area: area.trim(), pincode: pincode.trim() },
      specs: specsObj,
      useAccountPhone,
      contactPhone: useAccountPhone ? "" : contactPhone,
      contactName: useAccountPhone ? "" : contactName.trim(),
      whatsAppSameAsPhone,
      contactWhatsApp: useAccountPhone || whatsAppSameAsPhone ? "" : contactWhatsApp,
      showPhoneOnListing,
    };

    if (deviceInfo) {
      listingData.submissionMeta = {
        deviceFingerprint: deviceInfo.fingerprint,
        userAgent: deviceInfo.userAgent,
      };
    }

    try {
      const action = editId
        ? updateListing(editId, listingData)
        : createListing(listingData);

      await action;

      // Log the listing creation/update action
      logDeviceAction(editId ? "listing_update" : "listing_create", deviceInfo).catch((err) => console.error("[GharSetu] Operation failed:", err?.message));

      setSubmitting(false);
      router.push("/my-listings");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to submit listing";
      toast.error(msg);
      setSubmitting(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#faf7f2] dark:bg-[#0d0a06]">
        <div className="flex flex-col items-center gap-4">
          <Logo size="lg" showText />
          <Skeleton className="h-4 w-40" />
        </div>
      </div>
    );
  }

  /* ── Step progress indicator ─────────────────────────────── */
  const steps = [
    { label: language === "hi" ? "श्रेणी" : "Category", done: !!categorySlug },
    { label: language === "hi" ? "विवरण" : "Details", done: !!title.trim() && !!description.trim() },
    { label: language === "hi" ? "कीमत" : "Price", done: !!price && Number(price) > 0 },
    { label: language === "hi" ? "स्थान" : "Location", done: !!city.trim() && !!area.trim() && !!pincode.trim() },
    { label: language === "hi" ? "फ़ोटो" : "Photos", done: images.length > 0 },
  ];
  const completedSteps = steps.filter((s) => s.done).length;
  const progressPercent = (completedSteps / steps.length) * 100;

  return (
    <div className="min-h-screen bg-[#faf7f2] dark:bg-[#0d0a06]">
      <Header />

      <main className="pt-24 pb-12">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
          >
            {/* Page Header */}
            <motion.div variants={fadeInUp} className="mb-8">
              <h1 className="text-h1 font-display font-semibold text-navy-900 dark:text-white">
                {editId
                  ? (language === "hi" ? "विज्ञापन संपादित करें" : "Edit Listing")
                  : t("nav.postAd", language)}
              </h1>
              <p className="mt-1 text-body text-slate-500 dark:text-slate-400">
                {editId
                  ? (language === "hi" ? "अपने विज्ञापन की जानकारी अपडेट करें" : "Update your listing details")
                  : (language === "hi"
                    ? "अपना विज्ञापन भरें और लाखों खरीदारों तक पहुँचें"
                    : "Fill in the details and reach millions of buyers")}
              </p>
            </motion.div>

            {/* Progress Indicator */}
            <motion.div variants={fadeInUp} className="card p-4 sm:p-5 mb-8">
              <div className="flex items-center justify-between mb-3">
                <span className="text-body-sm font-semibold text-navy-800 dark:text-navy-200">
                  {language === "hi" ? "प्रगति" : "Progress"}
                </span>
                <span className="text-caption font-semibold text-accent-600 dark:text-accent-400">
                  {completedSteps}/{steps.length}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-navy-800 overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-accent-500"
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
              <div className="mt-3 flex justify-between">
                {steps.map((step, i) => (
                  <div key={i} className="flex flex-col items-center gap-1">
                    <div
                      className={cn(
                        "w-6 h-6 rounded-full flex items-center justify-center text-micro font-semibold transition-colors duration-300",
                        step.done
                          ? "bg-accent-500 text-white"
                          : "bg-slate-100 text-slate-400 dark:bg-navy-800 dark:text-navy-500"
                      )}
                    >
                      {step.done ? <CheckCircle className="w-3.5 h-3.5" /> : i + 1}
                    </div>
                    <span className="text-micro text-slate-500 dark:text-navy-400 hidden sm:block">
                      {step.label}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Category Card */}
              <motion.div variants={staggerItem} className="card p-4 sm:p-6">
                <div className="flex items-center gap-2 mb-4">
                  <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-accent-50 dark:bg-accent-900/30">
                    <Layers className="h-4 w-4 text-accent-600 dark:text-accent-400" />
                  </div>
                  <h2 className="text-h3 font-semibold text-navy-900 dark:text-white">
                    {language === "hi" ? "श्रेणी" : "Category"}
                  </h2>
                </div>
                {categoriesLoading ? (
                  <Skeleton className="h-10 w-full" variant="rectangular" />
                ) : (
                  <select
                    value={categorySlug}
                    onChange={(e) => { setCategorySlug(e.target.value); setCategorySpecs({}); setErrors((p) => ({ ...p, category: "" })); }}
                    className={cn(
                      "block w-full rounded-xl border bg-white px-3.5 py-2.5 text-[16px] text-navy-900",
                      "transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-offset-0",
                      "dark:bg-[#1a1712] dark:text-navy-100 dark:border-[#2d2820]",
                      errors.category
                        ? "border-red-400 focus:border-red-500 focus:ring-red-500/20"
                        : "border-navy-200 focus:border-accent-500 focus:ring-accent-500/20 dark:border-navy-700 dark:focus:border-accent-400 dark:focus:ring-accent-400/20"
                    )}
                  >
                    <option value="">
                      {language === "hi" ? "श्रेणी चुनें..." : "Select a category..."}
                    </option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.slug}>
                        {language === "hi" ? cat.nameHi : cat.name}
                      </option>
                    ))}
                  </select>
                )}
                {errors.category && (
                  <p className="mt-1.5 text-caption font-semibold text-red-600 dark:text-red-400">{errors.category}</p>
                )}
              </motion.div>

              {/* Listing Type Card — Rent/Sell/Hire/Free */}
              {categorySlug && (
                <motion.div variants={staggerItem} className="card p-4 sm:p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-accent-50 dark:bg-accent-900/30">
                      <Tag className="h-4 w-4 text-accent-600 dark:text-accent-400" />
                    </div>
                    <h2 className="text-h3 font-semibold text-navy-900 dark:text-white">
                      {language === "hi" ? "विज्ञापन प्रकार" : "Listing Type"}
                    </h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { value: "sell" as const, label: "Sell", labelHi: "बेचें", icon: "🏷", cats: ["real-estate", "vehicles", "electronics", "furniture", "fashion", "books-hobbies"] },
                      { value: "rent" as const, label: "Rent", labelHi: "किराया", icon: "🏠", cats: ["real-estate", "vehicles", "electronics", "furniture"] },
                      { value: "hire" as const, label: "Hire / Offer", labelHi: "सेवा", icon: "💼", cats: ["jobs", "services"] },
                      { value: "free" as const, label: "Give Free", labelHi: "मुफ़्त दें", icon: "🎁", cats: ["electronics", "furniture", "fashion", "books-hobbies"] },
                      { value: "wanted" as const, label: "Looking For", labelHi: "तलाश", icon: "🔍", cats: ["real-estate", "vehicles", "electronics", "furniture", "fashion", "jobs", "services", "books-hobbies"] },
                    ]
                      .filter((opt) => opt.cats.includes(categorySlug))
                      .map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setListingType(opt.value)}
                          className={cn(
                            "flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 text-body-sm font-semibold transition-all",
                            listingType === opt.value
                              ? "border-accent-500 bg-accent-50 dark:bg-accent-500/10 text-accent-700 dark:text-accent-300"
                              : "border-slate-200 dark:border-navy-700 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-navy-600"
                          )}
                        >
                          <span>{opt.icon}</span>
                          {language === "hi" ? opt.labelHi : opt.label}
                        </button>
                      ))}
                  </div>
                </motion.div>
              )}

              {/* Details Card */}
              <motion.div variants={staggerItem} className="card p-4 sm:p-6">
                <div className="flex items-center gap-2 mb-4">
                  <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-accent-50 dark:bg-accent-900/30">
                    <FileText className="h-4 w-4 text-accent-600 dark:text-accent-400" />
                  </div>
                  <h2 className="text-h3 font-semibold text-navy-900 dark:text-white">
                    {language === "hi" ? "विवरण" : "Details"}
                  </h2>
                </div>

                <div className="space-y-4">
                  <Input
                    label={language === "hi" ? "शीर्षक" : "Title"}
                    placeholder={language === "hi" ? "विज्ञापन का शीर्षक" : "What are you selling?"}
                    value={title}
                    onChange={(e) => { setTitle(e.target.value); setErrors((p) => ({ ...p, title: "" })); }}
                    icon={<Tag />}
                    error={errors.title}
                    required
                  />

                  <div className="space-y-1.5">
                    <label className="block text-body-sm font-semibold text-navy-800 dark:text-navy-200">
                      {language === "hi" ? "विवरण" : "Description"}
                    </label>
                    <textarea
                      placeholder={language === "hi" ? "विस्तार से बताएं..." : "Describe your item in detail..."}
                      value={description}
                      onChange={(e) => { setDescription(e.target.value); setErrors((p) => ({ ...p, description: "" })); }}
                      rows={4}
                      required
                      className={cn(
                        "block w-full rounded-xl border bg-white px-3.5 py-2.5 text-[16px] text-navy-900 resize-none",
                        "placeholder:text-navy-400 transition-colors duration-150",
                        "focus:outline-none focus:ring-2 focus:ring-offset-0",
                        "dark:bg-[#1a1712] dark:text-navy-100 dark:placeholder:text-navy-500 dark:border-[#2d2820]",
                        errors.description
                          ? "border-red-400 focus:border-red-500 focus:ring-red-500/20"
                          : "border-navy-200 focus:border-accent-500 focus:ring-accent-500/20 dark:border-navy-700 dark:focus:border-accent-400 dark:focus:ring-accent-400/20"
                      )}
                    />
                    {errors.description && (
                      <p className="text-caption font-semibold text-red-600 dark:text-red-400">{errors.description}</p>
                    )}
                  </div>
                </div>
              </motion.div>

              {/* Price Card */}
              <motion.div variants={staggerItem} className="card p-4 sm:p-6">
                <div className="flex items-center gap-2 mb-4">
                  <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-accent-50 dark:bg-accent-900/30">
                    <IndianRupee className="h-4 w-4 text-accent-600 dark:text-accent-400" />
                  </div>
                  <h2 className="text-h3 font-semibold text-navy-900 dark:text-white">
                    {language === "hi" ? "कीमत" : "Price"}
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label={language === "hi" ? "राशि (INR)" : "Amount (INR)"}
                    type="number"
                    placeholder="0"
                    value={price}
                    onChange={(e) => { setPrice(e.target.value); setErrors((p) => ({ ...p, price: "" })); }}
                    icon={<IndianRupee />}
                    error={errors.price}
                    min="0"
                    required
                  />

                  <div className="space-y-1.5">
                    <label className="block text-body-sm font-semibold text-navy-800 dark:text-navy-200">
                      {language === "hi" ? "मूल्य प्रकार" : "Price Type"}
                    </label>
                    <select
                      value={priceType}
                      onChange={(e) => setPriceType(e.target.value as typeof priceType)}
                      className="block w-full rounded-xl border border-navy-200 bg-white px-3.5 py-2.5 text-[16px] text-navy-900 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-offset-0 focus:border-accent-500 focus:ring-accent-500/20 dark:bg-[#1a1712] dark:text-navy-100 dark:border-[#2d2820] dark:focus:border-accent-400 dark:focus:ring-accent-400/20"
                    >
                      {PRICE_TYPES.map((pt) => (
                        <option key={pt.value} value={pt.value}>
                          {language === "hi" ? pt.labelHi : pt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </motion.div>

              {/* Location Card */}
              <motion.div variants={staggerItem} className="card p-4 sm:p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-accent-50 dark:bg-accent-900/30">
                      <MapPin className="h-4 w-4 text-accent-600 dark:text-accent-400" />
                    </div>
                    <h2 className="text-h3 font-semibold text-navy-900 dark:text-white">
                      {language === "hi" ? "स्थान" : "Location"}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={handleGPSAutoFill}
                    disabled={geoLoading}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-body-sm font-medium transition-colors",
                      "bg-accent-50 text-accent-600 hover:bg-accent-100 dark:bg-accent-900/30 dark:text-accent-400 dark:hover:bg-accent-900/50",
                      geoLoading && "opacity-60 cursor-not-allowed"
                    )}
                  >
                    {geoLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Navigation className="h-3.5 w-3.5" />
                    )}
                    {language === "hi" ? "GPS से भरें" : "Use GPS"}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Input
                    label={language === "hi" ? "शहर" : "City"}
                    placeholder="Bangalore"
                    value={city}
                    onChange={(e) => { setCity(e.target.value); setErrors((p) => ({ ...p, city: "" })); }}
                    error={errors.city}
                    required
                  />
                  <Input
                    label={language === "hi" ? "क्षेत्र" : "Area"}
                    placeholder="Whitefield"
                    value={area}
                    onChange={(e) => { setArea(e.target.value); setErrors((p) => ({ ...p, area: "" })); }}
                    error={errors.area}
                    required
                  />
                  <Input
                    label={language === "hi" ? "पिनकोड" : "Pincode"}
                    placeholder="560066"
                    value={pincode}
                    onChange={(e) => { setPincode(e.target.value); setErrors((p) => ({ ...p, pincode: "" })); }}
                    error={errors.pincode}
                    required
                  />
                </div>
              </motion.div>

              {/* Images Card */}
              <motion.div variants={staggerItem} className="card p-4 sm:p-6">
                <div className="flex items-center gap-2 mb-4">
                  <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-accent-50 dark:bg-accent-900/30">
                    <ImageIcon className="h-4 w-4 text-accent-600 dark:text-accent-400" />
                  </div>
                  <h2 className="text-h3 font-semibold text-navy-900 dark:text-white">
                    {language === "hi" ? "फ़ोटो (अधिकतम 10)" : "Photos (Max 10)"}
                  </h2>
                </div>

                {/* Drop zone */}
                {images.length < 10 && (
                  <label
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={cn(
                      "relative flex flex-col items-center justify-center w-full min-h-[160px] rounded-2xl border-2 border-dashed cursor-pointer",
                      "transition-all duration-200 mb-4",
                      isDragging
                        ? "border-accent-500 bg-accent-50 dark:bg-accent-500/10 shadow-glow-accent"
                        : "border-slate-300 dark:border-navy-600 hover:border-accent-500 hover:bg-accent-50/50 dark:hover:bg-accent-500/5"
                    )}
                  >
                    <Upload className={cn(
                      "w-8 h-8 mb-2 transition-colors duration-200",
                      isDragging ? "text-accent-500" : "text-slate-400 dark:text-navy-400"
                    )} />
                    <span className={cn(
                      "text-body-sm font-semibold transition-colors duration-200",
                      isDragging ? "text-accent-600 dark:text-accent-400" : "text-slate-500 dark:text-navy-400"
                    )}>
                      {language === "hi" ? "फ़ोटो खींचें या क्लिक करें" : "Drag photos here or click to browse"}
                    </span>
                    <span className="text-caption text-slate-400 dark:text-navy-500 mt-1">
                      {language === "hi"
                        ? "JPG, PNG — प्रत्येक 5MB तक"
                        : "JPG, PNG — up to 5MB each"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                )}

                {/* Image grid */}
                {images.length > 0 && (
                  <motion.div
                    variants={staggerContainer}
                    initial="hidden"
                    animate="visible"
                    className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3"
                  >
                    {images.map((img, i) => (
                      <motion.div
                        key={i}
                        variants={scaleIn}
                        className="relative aspect-square rounded-2xl overflow-hidden border border-slate-200 dark:border-navy-700 shadow-subtle"
                      >
                        <img src={img} alt={`Upload ${i + 1}`} className="w-full h-full object-cover" loading="lazy" />
                        <button
                          type="button"
                          onClick={() => removeImage(i)}
                          className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-red-500/90 backdrop-blur-sm text-white flex items-center justify-center hover:bg-red-600 transition-colors shadow-subtle"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </motion.div>
                    ))}
                  </motion.div>
                )}

                {imageError && (
                  <p className="mt-2 text-caption font-semibold text-red-600 dark:text-red-400">{imageError}</p>
                )}
              </motion.div>

              {/* Category-Specific Specs */}
              {specFields.length > 0 && (
                <motion.div variants={staggerItem} className="card p-4 sm:p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-violet-50 dark:bg-violet-900/30">
                      <Layers className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                    </div>
                    <h2 className="text-h3 font-semibold text-navy-900 dark:text-white">
                      {language === "hi" ? "विशेषताएं" : "Specifications"}
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {specFields.map((field) => (
                      <div key={field.key} className="space-y-1.5">
                        <label className="block text-body-sm font-semibold text-navy-800 dark:text-navy-200">
                          {language === "hi" ? field.labelHi : field.label}
                          {field.required && <span className="text-red-500 ml-0.5">*</span>}
                        </label>
                        {field.type === "select" && field.options ? (
                          <select
                            value={categorySpecs[field.key] || ""}
                            onChange={(e) => setCategorySpecs((p) => ({ ...p, [field.key]: e.target.value }))}
                            className="block w-full rounded-xl border border-navy-200 bg-white px-3.5 py-2.5 text-[16px] text-navy-900 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-offset-0 focus:border-accent-500 focus:ring-accent-500/20 dark:bg-[#1a1712] dark:text-navy-100 dark:border-[#2d2820] dark:focus:border-accent-400 dark:focus:ring-accent-400/20"
                          >
                            <option value="">
                              {language === "hi" ? "चुनें..." : "Select..."}
                            </option>
                            {field.options.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {language === "hi" ? opt.labelHi : opt.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type={field.type === "number" ? "number" : "text"}
                            value={categorySpecs[field.key] || ""}
                            onChange={(e) => setCategorySpecs((p) => ({ ...p, [field.key]: e.target.value }))}
                            placeholder={field.placeholder || ""}
                            className="block w-full rounded-xl border border-navy-200 bg-white px-3.5 py-2.5 text-[16px] text-navy-900 placeholder:text-navy-400 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-offset-0 focus:border-accent-500 focus:ring-accent-500/20 dark:bg-[#1a1712] dark:text-navy-100 dark:border-[#2d2820] dark:placeholder:text-navy-500 dark:focus:border-accent-400 dark:focus:ring-accent-400/20"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Contact Information Card */}
              <motion.div variants={staggerItem} className="card p-4 sm:p-6">
                <div className="flex items-center gap-2 mb-4">
                  <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-accent-50 dark:bg-accent-900/30">
                    <Phone className="h-4 w-4 text-accent-600 dark:text-accent-400" />
                  </div>
                  <h2 className="text-h3 font-semibold text-navy-900 dark:text-white">
                    {t("contact.information", language)}
                  </h2>
                </div>
                <div className="space-y-3">
                  {/* Use my number */}
                  <label className={cn(
                    "flex items-center gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-colors",
                    useAccountPhone
                      ? "border-accent-500 bg-accent-50/50 dark:bg-accent-900/20"
                      : "border-navy-200 dark:border-navy-700 hover:border-navy-300 dark:hover:border-navy-600"
                  )}>
                    <input
                      type="radio"
                      name="contactType"
                      checked={useAccountPhone}
                      onChange={() => { setUseAccountPhone(true); setContactPhone(""); setContactName(""); }}
                      className="w-4 h-4 text-accent-500 focus:ring-accent-500"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-navy-900 dark:text-navy-100">
                        {t("contact.useMyNumber", language)}
                      </p>
                      <p className="text-xs text-navy-400 dark:text-navy-500">
                        {user?.phone ? `${user.phone.slice(0, 2)}XXXXXX${user.phone.slice(-2)}` : "—"}
                      </p>
                    </div>
                    {useAccountPhone && (
                      <div className="w-5 h-5 rounded-full bg-accent-500 flex items-center justify-center">
                        <Check size={14} className="text-white" />
                      </div>
                    )}
                  </label>

                  {/* Use different number */}
                  <label className={cn(
                    "flex items-center gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-colors",
                    !useAccountPhone
                      ? "border-accent-500 bg-accent-50/50 dark:bg-accent-900/20"
                      : "border-navy-200 dark:border-navy-700 hover:border-navy-300 dark:hover:border-navy-600"
                  )}>
                    <input
                      type="radio"
                      name="contactType"
                      checked={!useAccountPhone}
                      onChange={() => { setUseAccountPhone(false); setContactPhone(""); setContactName(""); }}
                      className="w-4 h-4 text-accent-500 focus:ring-accent-500"
                    />
                    <div>
                      <p className="text-sm font-medium text-navy-900 dark:text-navy-100">
                        {t("contact.useDifferentNumber", language)}
                      </p>
                      <p className="text-xs text-navy-400 dark:text-navy-500">
                        {t("contact.useDifferentNumberHint", language)}
                      </p>
                    </div>
                  </label>

                  {/* Extra fields for different number */}
                  <AnimatePresence>
                    {!useAccountPhone && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden space-y-3 pl-3 border-l-2 border-accent-500/30 ml-4"
                      >
                        {/* Contact Phone */}
                        <div>
                          <label className="text-xs font-medium text-navy-600 dark:text-navy-300 mb-1 block">
                            {t("contact.phone", language)} *
                          </label>
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-navy-400 dark:text-navy-500 font-medium bg-navy-100 dark:bg-navy-800 px-3 py-2.5 rounded-lg">+91</span>
                            <input
                              type="tel"
                              inputMode="numeric"
                              maxLength={10}
                              value={contactPhone}
                              onChange={(e) => { setContactPhone(e.target.value.replace(/\D/g, "").slice(0, 10)); setErrors((p) => ({ ...p, contactPhone: "" })); }}
                              placeholder="98765 43210"
                              className="flex-1 text-[16px] px-3 py-2.5 rounded-lg bg-navy-100 dark:bg-navy-800 text-navy-900 dark:text-navy-100 placeholder:text-navy-400 dark:placeholder:text-navy-500 border border-transparent focus:border-accent-500/30 focus:ring-0 focus:outline-none"
                              style={{ touchAction: "manipulation" }}
                            />
                          </div>
                          {errors.contactPhone && <p className="text-xs text-red-500 mt-1">{errors.contactPhone}</p>}
                        </div>

                        {/* Contact Name */}
                        <div>
                          <label className="text-xs font-medium text-navy-600 dark:text-navy-300 mb-1 block">
                            {t("contact.name", language)} <span className="text-navy-400 font-normal">({t("contact.optional", language)})</span>
                          </label>
                          <input
                            type="text"
                            value={contactName}
                            onChange={(e) => setContactName(e.target.value)}
                            placeholder={t("contact.namePlaceholder", language)}
                            maxLength={50}
                            className="w-full text-[16px] px-3 py-2.5 rounded-lg bg-navy-100 dark:bg-navy-800 text-navy-900 dark:text-navy-100 placeholder:text-navy-400 dark:placeholder:text-navy-500 border border-transparent focus:border-accent-500/30 focus:ring-0 focus:outline-none"
                          />
                        </div>

                        {/* WhatsApp same as phone */}
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={whatsAppSameAsPhone}
                            onChange={(e) => setWhatsAppSameAsPhone(e.target.checked)}
                            className="w-4 h-4 rounded text-green-500 focus:ring-green-500"
                          />
                          <span className="text-xs text-navy-500 dark:text-navy-400">
                            {t("contact.whatsappSame", language)}
                          </span>
                        </label>

                        {/* Separate WhatsApp number */}
                        {!whatsAppSameAsPhone && (
                          <div>
                            <label className="text-xs font-medium text-navy-600 dark:text-navy-300 mb-1 block">
                              {t("contact.whatsappNumber", language)}
                            </label>
                            <div className="flex items-center gap-2">
                              <span className="text-sm text-navy-400 dark:text-navy-500 font-medium bg-navy-100 dark:bg-navy-800 px-3 py-2.5 rounded-lg">+91</span>
                              <input
                                type="tel"
                                inputMode="numeric"
                                maxLength={10}
                                value={contactWhatsApp}
                                onChange={(e) => { setContactWhatsApp(e.target.value.replace(/\D/g, "").slice(0, 10)); setErrors((p) => ({ ...p, contactWhatsApp: "" })); }}
                                placeholder="98765 43210"
                                className="flex-1 text-[16px] px-3 py-2.5 rounded-lg bg-navy-100 dark:bg-navy-800 text-navy-900 dark:text-navy-100 placeholder:text-navy-400 dark:placeholder:text-navy-500 border border-transparent focus:border-accent-500/30 focus:ring-0 focus:outline-none"
                                style={{ touchAction: "manipulation" }}
                              />
                            </div>
                            {errors.contactWhatsApp && <p className="text-xs text-red-500 mt-1">{errors.contactWhatsApp}</p>}
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Show phone on listing toggle */}
                  <label className="flex items-center justify-between p-3 rounded-xl bg-navy-50 dark:bg-navy-900/50 cursor-pointer">
                    <div>
                      <p className="text-sm font-medium text-navy-900 dark:text-navy-100">{t("contact.showPhone", language)}</p>
                      <p className="text-xs text-navy-400 dark:text-navy-500">{t("contact.showPhoneHint", language)}</p>
                    </div>
                    <div
                      className={cn("relative w-11 h-6 rounded-full transition-colors", showPhoneOnListing ? "bg-accent-500" : "bg-navy-300 dark:bg-navy-600")}
                      onClick={() => setShowPhoneOnListing(!showPhoneOnListing)}
                    >
                      <div className={cn("absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform", showPhoneOnListing ? "translate-x-[22px]" : "translate-x-0.5")} />
                    </div>
                  </label>
                </div>
              </motion.div>

              {/* Additional Specs Card (generic key-value) */}
              <motion.div variants={staggerItem} className="card p-4 sm:p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-accent-50 dark:bg-accent-900/30">
                      <Layers className="h-4 w-4 text-accent-600 dark:text-accent-400" />
                    </div>
                    <h2 className="text-h3 font-semibold text-navy-900 dark:text-white">
                      {language === "hi" ? "अतिरिक्त विशेषताएं (वैकल्पिक)" : "Additional Details (Optional)"}
                    </h2>
                  </div>
                  <Button type="button" variant="ghost" size="sm" icon={<Plus />} onClick={addSpec}>
                    {language === "hi" ? "जोड़ें" : "Add"}
                  </Button>
                </div>

                <div className="space-y-3">
                  {specs.map((spec, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25 }}
                      className="flex items-start gap-2"
                    >
                      <div className="flex-1 grid grid-cols-2 gap-2">
                        <input
                          placeholder={language === "hi" ? "विशेषता (जैसे: रंग)" : "Key (e.g. Color)"}
                          value={spec.key}
                          onChange={(e) => updateSpec(i, "key", e.target.value)}
                          className="block w-full rounded-xl border border-navy-200 bg-white px-3 py-2 text-[16px] text-navy-900 placeholder:text-navy-400 focus:outline-none focus:ring-2 focus:ring-offset-0 focus:border-accent-500 focus:ring-accent-500/20 dark:bg-[#1a1712] dark:text-navy-100 dark:border-[#2d2820] dark:placeholder:text-navy-500 dark:focus:border-accent-400 dark:focus:ring-accent-400/20"
                        />
                        <input
                          placeholder={language === "hi" ? "मान (जैसे: लाल)" : "Value (e.g. Red)"}
                          value={spec.value}
                          onChange={(e) => updateSpec(i, "value", e.target.value)}
                          className="block w-full rounded-xl border border-navy-200 bg-white px-3 py-2 text-[16px] text-navy-900 placeholder:text-navy-400 focus:outline-none focus:ring-2 focus:ring-offset-0 focus:border-accent-500 focus:ring-accent-500/20 dark:bg-[#1a1712] dark:text-navy-100 dark:border-[#2d2820] dark:placeholder:text-navy-500 dark:focus:border-accent-400 dark:focus:ring-accent-400/20"
                        />
                      </div>
                      {specs.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeSpec(i)}
                          className="mt-1 p-1.5 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                          aria-label="Remove spec"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                      )}
                    </motion.div>
                  ))}
                </div>
              </motion.div>

              {/* Submit */}
              <motion.div variants={staggerItem} className="flex justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push("/my-listings")}
                >
                  {t("common.cancel", language)}
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={submitting}
                  icon={!submitting ? <CheckCircle /> : undefined}
                >
                  {submitting
                    ? t("common.loading", language)
                    : editId
                      ? (language === "hi" ? "अपडेट करें" : "Update Listing")
                      : t("common.submit", language)}
                </Button>
              </motion.div>
            </form>
          </motion.div>
        </div>
      </main>

    </div>
  );
}
