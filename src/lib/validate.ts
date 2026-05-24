/**
 * Centralised validation rules — shared between API routes.
 *
 * Each validator returns null on success, or a human-readable
 * error string on failure.
 */

export function validateEmail(email: string): string | null {
  if (!email) return "Email is required";
  if (email.length > 254) return "Email is too long";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return "Invalid email format";
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return "Password is required";
  if (password.length < 8) return "Password must be at least 8 characters";
  if (password.length > 128) return "Password is too long";
  if (!/[A-Z]/.test(password)) return "Password must contain at least one uppercase letter";
  if (!/[a-z]/.test(password)) return "Password must contain at least one lowercase letter";
  if (!/[0-9]/.test(password)) return "Password must contain at least one number";
  return null;
}

export function validatePhone(phone: string): string | null {
  if (!phone) return "Phone number is required";
  if (phone.length > 20) return "Phone number is too long";
  // L8: Validate Indian mobile number format (10 digits, starts with 6-9)
  if (!/^[6-9]\d{9}$/.test(phone)) return "Invalid phone number. Must be a 10-digit Indian mobile number";
  return null;
}

export function validateName(name: string): string | null {
  if (!name || !name.trim()) return "Name is required";
  if (name.length > 100) return "Name is too long";
  return null;
}

export function validatePincode(pincode: string): string | null {
  if (!pincode) return "Pincode is required";
  if (!/^\d{6}$/.test(pincode)) return "Pincode must be 6 digits";
  return null;
}

export function validateListingTitle(title: string): string | null {
  if (!title || !title.trim()) return "Title is required";
  if (title.length > 200) return "Title must be under 200 characters";
  return null;
}

export function validateListingDescription(desc: string): string | null {
  if (!desc || !desc.trim()) return "Description is required";
  if (desc.length > 5000) return "Description must be under 5000 characters";
  return null;
}

export function validatePrice(price: unknown): string | null {
  if (price == null) return "Price is required";
  if (typeof price !== "number" || !isFinite(price))
    return "Price must be a valid number";
  if (price < 0) return "Price must be non-negative";
  if (price > 100_000_000_000) return "Price is unreasonably high";
  return null;
}

const VALID_IMAGE_PREFIXES = ["data:image/jpeg", "data:image/png", "data:image/webp", "data:image/gif", "data:image/avif"];

export function validateImages(images: unknown, maxImages = 5): string | null {
  if (!Array.isArray(images)) return null; // images are optional
  if (images.length > maxImages) return `Maximum ${maxImages} images allowed`;
  for (const img of images) {
    if (typeof img !== "string") return "Each image must be a string";
    // Allow base64 data URIs (up to ~10MB each ≈ 13.4M chars base64)
    if (img.length > 14_000_000) return "Individual image is too large";
    // Validate MIME type — only allow actual image formats
    if (!VALID_IMAGE_PREFIXES.some((prefix) => img.startsWith(prefix))) {
      return "Invalid image format. Only JPEG, PNG, WebP, GIF, and AVIF are allowed";
    }
  }
  return null;
}

export function validateLocation(location: any): string | null {
  if (!location) return "Location is required";
  if (!location.city?.trim()) return "City is required";
  if (!location.area?.trim()) return "Area is required";
  const pincodeErr = validatePincode(location.pincode);
  if (pincodeErr) return pincodeErr;
  return null;
}

/** Page number from query param — defaults to 1, clamped to [1, 1000] */
export function parsePage(raw: string | null): number {
  const n = parseInt(raw || "1", 10);
  if (isNaN(n) || n < 1) return 1;
  return Math.min(n, 1000);
}

/** Limit from query param — defaults to defaultLimit, clamped to [1, maxLimit] */
export function parseLimit(
  raw: string | null,
  defaultLimit = 20,
  maxLimit = 100
): number {
  const n = parseInt(raw || String(defaultLimit), 10);
  if (isNaN(n) || n < 1) return defaultLimit;
  return Math.min(n, maxLimit);
}
