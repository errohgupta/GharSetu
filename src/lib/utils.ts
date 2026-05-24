import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format price in Indian numbering system (₹1,25,000) */
export function formatPrice(price: number): string {
  return price.toLocaleString("en-IN");
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return "";
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Build WhatsApp deep link with pre-filled message about a listing */
export function buildWhatsAppLink(phone: string, listingTitle?: string, language?: string): string {
  let cleaned = phone.replace(/[\s\-\(\)\+]/g, "");
  if (cleaned.length === 10) cleaned = "91" + cleaned;
  else if (cleaned.startsWith("0")) cleaned = "91" + cleaned.slice(1);

  let message = "";
  if (listingTitle) {
    message =
      language === "hi"
        ? `नमस्ते, मैं GharSetu पर "${listingTitle}" के बारे में बात करना चाहता/चाहती हूँ।`
        : `Hi, I'm contacting you about "${listingTitle}" on GharSetu.`;
  }

  return `https://wa.me/${cleaned}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}
