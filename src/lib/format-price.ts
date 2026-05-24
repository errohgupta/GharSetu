/**
 * Indian price formatting utilities for GharSetu.
 * Use these EVERYWHERE instead of raw number formatting.
 */

/** Format a number in Indian numbering system with ₹ prefix */
export function formatIndianPrice(price: number, priceType?: string): string {
  if (price === 0) return "Free";

  let formatted: string;
  if (price >= 10000000) {
    const cr = price / 10000000;
    formatted = `₹${Number.isInteger(cr) ? cr.toFixed(0) : cr.toFixed(1)} Crore`;
  } else if (price >= 100000) {
    const lk = price / 100000;
    formatted = `₹${Number.isInteger(lk) ? lk.toFixed(0) : lk.toFixed(1)} Lakh`;
  } else {
    formatted = `₹${price.toLocaleString("en-IN")}`;
  }

  const suffix =
    priceType === "monthly"
      ? "/month"
      : priceType === "yearly"
      ? "/year"
      : "";
  const negotiable = priceType === "negotiable" ? " (Negotiable)" : "";
  return `${formatted}${suffix}${negotiable}`;
}

/**
 * Category-aware display price.
 * - Jobs with price 0 → salary from specs or "See Details"
 * - Other with price 0 → "Free"
 * - Everything else → formatted Indian price
 */
export function getDisplayPrice(listing: {
  price: number;
  priceType?: string;
  listingType?: string;
  categorySlug: string;
  specs?: Record<string, string> | Map<string, string>;
}): string {
  // Free listings
  if (listing.listingType === "free") return "FREE";
  // Wanted listings show budget or "Looking for"
  if (listing.listingType === "wanted") {
    if (listing.price > 0) return `Budget: ${formatIndianPrice(listing.price)}`;
    return "Looking for";
  }
  if (listing.categorySlug === "jobs") {
    const specs = listing.specs;
    let salary: string | undefined;
    if (specs instanceof Map) {
      salary = specs.get("Salary") || specs.get("salary") || specs.get("CTC") || specs.get("LPA");
    } else if (specs) {
      salary = specs["Salary"] || specs["salary"] || specs["CTC"] || specs["LPA"];
    }
    if (salary) return salary;
    if (listing.price === 0) return "See Details";
  }
  if (listing.price === 0) return "Free";
  // Rental listings default to /month if no priceType set
  if (listing.listingType === "rent" && !listing.priceType) {
    return formatIndianPrice(listing.price, "monthly");
  }
  return formatIndianPrice(listing.price, listing.priceType);
}
