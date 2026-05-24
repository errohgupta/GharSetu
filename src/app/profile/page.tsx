"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  User as UserIcon,
  Mail,
  Phone,
  Calendar,
  Shield,
  ShieldCheck,
  Edit3,
  Save,
  X,
  ListOrdered,
  Heart,
  Globe,
  ChevronRight,
  Camera,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import { t } from "@/lib/translations";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Badge from "@/components/ui/Badge";
import Logo from "@/components/ui/Logo";
import Header from "@/components/layout/Header";
import MobileNav from "@/components/layout/MobileNav";
import toast from "react-hot-toast";
import { getListings, getFavoriteIds } from "@/lib/api-client";

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading: authLoading, language, setLanguage, updateProfile } = useAuth();

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editLang, setEditLang] = useState<"en" | "hi">("en");
  const [saving, setSaving] = useState(false);
  const [myListingsCount, setMyListingsCount] = useState(0);
  const [favoritesCount, setFavoritesCount] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login?callbackUrl=/profile");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (user) {
      setEditName(user.name);
      setEditPhone(user.phone);
      setEditLang(user.language);
      getListings({ sellerId: user.id, limit: 1 }).then((result) => {
        setMyListingsCount(result.total);
      });
      getFavoriteIds().then((ids) => setFavoritesCount(ids.length));
    }
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    if (!editName.trim()) {
      toast.error(language === "hi" ? "नाम आवश्यक है" : "Name is required");
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ name: editName.trim(), phone: editPhone.trim(), language: editLang });
      if (editLang !== language) setLanguage(editLang);
      toast.success(language === "hi" ? "प्रोफ़ाइल अपडेट हो गई" : "Profile updated successfully");
      setEditing(false);
    } catch {
      toast.error(language === "hi" ? "प्रोफ़ाइल अपडेट करने में विफल" : "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (!user) return;
    setEditName(user.name);
    setEditPhone(user.phone);
    setEditLang(user.language);
    setEditing(false);
  };

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error(language === "hi" ? "कृपया एक छवि चुनें" : "Please select an image file");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error(language === "hi" ? "छवि 10MB से छोटी होनी चाहिए" : "Image must be under 10MB");
      return;
    }
    setAvatarUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      try {
        await updateProfile({ avatar: base64 });
        toast.success(language === "hi" ? "अवतार अपडेट हो गया" : "Avatar updated");
      } catch {
        toast.error(language === "hi" ? "अवतार अपडेट विफल" : "Failed to update avatar");
      } finally {
        setAvatarUploading(false);
      }
    };
    reader.onerror = () => {
      toast.error(language === "hi" ? "फ़ाइल पढ़ने में विफल" : "Failed to read file");
      setAvatarUploading(false);
    };
    reader.readAsDataURL(file);
    if (avatarInputRef.current) avatarInputRef.current.value = "";
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#faf7f2] dark:bg-[#0d0a06]">
        <div className="animate-pulse flex flex-col items-center gap-3">
          <Logo size="lg" showText />
          <p className="text-body-sm text-slate-500 dark:text-slate-400">{t("common.loading", language)}</p>
        </div>
      </div>
    );
  }

  const memberSince = (() => {
    if (!user.createdAt) return language === "hi" ? "हाल ही में" : "Recently joined";
    const d = new Date(user.createdAt);
    if (isNaN(d.getTime())) return language === "hi" ? "हाल ही में" : "Recently joined";
    return d.toLocaleDateString("en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  })();

  const initial = user.name.charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-[#faf7f2] dark:bg-[#0d0a06]">
      <Header />

      <main className="pt-24 pb-24 md:pb-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate={mounted ? "visible" : "hidden"}
          >
            {/* Profile Header Card */}
            <motion.div variants={staggerItem} className="card rounded-2xl overflow-hidden">
              {/* Cover gradient */}
              <div className="h-32 bg-gradient-to-r from-accent-500 to-accent-700 relative">
                <div className="absolute -bottom-14 left-6 sm:left-8">
                  <div className="relative group">
                    <div className="w-28 h-28 rounded-2xl bg-gradient-to-br from-accent-500 to-accent-700 border-4 border-white dark:border-[#1a1712] shadow-lg flex items-center justify-center overflow-hidden">
                      {user.avatar ? (
                        <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" loading="lazy" />
                      ) : (
                        <span className="text-h1 font-bold text-white">{initial}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => !avatarUploading && avatarInputRef.current?.click()}
                      className={cn(
                        "absolute inset-0 rounded-2xl flex items-center justify-center transition-colors cursor-pointer",
                        avatarUploading ? "bg-black/50" : "bg-black/0 group-hover:bg-black/40"
                      )}
                      aria-label={language === "hi" ? "अवतार बदलें" : "Change avatar"}
                      disabled={avatarUploading}
                    >
                      {avatarUploading ? (
                        <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Camera className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </button>
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/heic"
                      className="hidden"
                      onChange={handleAvatarChange}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-18 pb-6 px-6 sm:px-8" style={{ paddingTop: "4.5rem" }}>
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h1 className="text-h2 font-bold text-[#1a1a1a] dark:text-[#f5f0eb]">{user.name}</h1>
                      {user.isVerified ? (
                        <Badge variant="success" size="sm" animated>
                          <ShieldCheck className="h-3 w-3 mr-1" />
                          Verified
                        </Badge>
                      ) : (
                        <Badge variant="warning" size="sm" animated>
                          <Shield className="h-3 w-3 mr-1" />
                          Unverified
                        </Badge>
                      )}
                    </div>
                    <div className="mt-3 space-y-1.5">
                      <p className="flex items-center gap-2 text-body-sm text-slate-500 dark:text-slate-400">
                        <Mail className="h-4 w-4 text-accent-500" />
                        {user.email}
                      </p>
                      {user.phone && (
                        <p className="flex items-center gap-2 text-body-sm text-slate-500 dark:text-slate-400">
                          <Phone className="h-4 w-4 text-accent-500" />
                          {user.phone}
                        </p>
                      )}
                    </div>
                  </div>

                  {!editing && (
                    <Button
                      variant="outline"
                      size="sm"
                      icon={<Edit3 />}
                      onClick={() => setEditing(true)}
                    >
                      {t("common.edit", language)}
                    </Button>
                  )}
                </div>
              </div>
            </motion.div>

            {/* Stats Row */}
            <motion.div variants={staggerItem} className="mt-4 grid grid-cols-2 gap-3">
              <div className="card rounded-2xl p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent-50 dark:bg-accent-900/30 flex items-center justify-center">
                  <ListOrdered className="h-5 w-5 text-accent-600 dark:text-accent-400" />
                </div>
                <div>
                  <p className="text-h3 font-bold text-[#1a1a1a] dark:text-[#f5f0eb]">{myListingsCount}</p>
                  <p className="text-caption text-slate-500 dark:text-slate-400">
                    {language === "hi" ? "विज्ञापन" : "Listings"}
                  </p>
                </div>
              </div>
              <div className="card rounded-2xl p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent-50 dark:bg-accent-900/30 flex items-center justify-center">
                  <Calendar className="h-5 w-5 text-accent-600 dark:text-accent-400" />
                </div>
                <div>
                  <p className="text-caption font-semibold text-[#1a1a1a] dark:text-[#f5f0eb] truncate">{memberSince}</p>
                  <p className="text-micro text-slate-500 dark:text-slate-400">
                    {language === "hi" ? "सदस्य तब से" : "Member since"}
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Edit Profile Form */}
            {editing && (
              <motion.div
                variants={fadeInUp}
                initial="hidden"
                animate="visible"
                className="mt-6 card rounded-2xl p-6 sm:p-8"
              >
                <h2 className="text-h3 font-semibold text-[#1a1a1a] dark:text-[#f5f0eb] mb-6">
                  {language === "hi" ? "प्रोफ़ाइल संपादित करें" : "Edit Profile"}
                </h2>

                <div className="space-y-5 max-w-lg">
                  <Input
                    label={t("auth.name", language)}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    icon={<UserIcon />}
                  />

                  <Input
                    label={t("auth.phone", language)}
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    icon={<Phone />}
                  />

                  {/* Language toggle */}
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 text-body-sm font-medium text-[#1a1a1a] dark:text-[#f5f0eb]/70">
                      <Globe className="h-4 w-4 text-accent-500" />
                      {language === "hi" ? "भाषा" : "Language"}
                    </label>
                    <div className="inline-flex rounded-xl bg-slate-100 dark:bg-[#0d0a06] p-1 gap-1">
                      <button
                        type="button"
                        onClick={() => setEditLang("en")}
                        className={cn(
                          "px-5 py-2 rounded-lg text-body-sm font-medium transition-all duration-200",
                          editLang === "en"
                            ? "bg-accent-600 text-white shadow-sm dark:bg-accent-500"
                            : "text-[#1a1a1a]/60 hover:text-[#1a1a1a] dark:text-[#f5f0eb]/50 dark:hover:text-[#f5f0eb]"
                        )}
                      >
                        English
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditLang("hi")}
                        className={cn(
                          "px-5 py-2 rounded-lg text-body-sm font-medium transition-all duration-200",
                          editLang === "hi"
                            ? "bg-accent-600 text-white shadow-sm dark:bg-accent-500"
                            : "text-[#1a1a1a]/60 hover:text-[#1a1a1a] dark:text-[#f5f0eb]/50 dark:hover:text-[#f5f0eb]"
                        )}
                      >
                        हिन्दी
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-3">
                    <Button
                      variant="primary"
                      icon={<Save />}
                      loading={saving}
                      onClick={handleSave}
                    >
                      {t("common.save", language)}
                    </Button>
                    <Button variant="outline" icon={<X />} onClick={handleCancel}>
                      {t("common.cancel", language)}
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Quick Actions */}
            <motion.div variants={staggerItem} className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <motion.div
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
                className="card rounded-2xl p-5 cursor-pointer group"
                onClick={() => router.push("/my-listings")}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-accent-50 dark:bg-accent-900/30 flex items-center justify-center group-hover:bg-accent-100 dark:group-hover:bg-accent-900/50 transition-colors">
                      <ListOrdered className="h-6 w-6 text-accent-600 dark:text-accent-400" />
                    </div>
                    <div>
                      <p className="text-h3 font-bold text-[#1a1a1a] dark:text-[#f5f0eb]">{myListingsCount}</p>
                      <p className="text-body-sm text-slate-500 dark:text-slate-400">
                        {language === "hi" ? "मेरे विज्ञापन" : "My Listings"}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-slate-300 dark:text-[#2d2820] group-hover:text-accent-500 transition-colors" />
                </div>
              </motion.div>

              <motion.div
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
                className="card rounded-2xl p-5 cursor-pointer group"
                onClick={() => router.push("/search?favorites=true")}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-900/20 flex items-center justify-center group-hover:bg-rose-100 dark:group-hover:bg-rose-900/30 transition-colors">
                      <Heart className="h-6 w-6 text-rose-500 dark:text-rose-400" />
                    </div>
                    <div>
                      <p className="text-h3 font-bold text-[#1a1a1a] dark:text-[#f5f0eb]">{favoritesCount}</p>
                      <p className="text-body-sm text-slate-500 dark:text-slate-400">
                        {language === "hi" ? "पसंदीदा" : "Favorites"}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-slate-300 dark:text-[#2d2820] group-hover:text-rose-500 transition-colors" />
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </main>

      <MobileNav />
    </div>
  );
}
