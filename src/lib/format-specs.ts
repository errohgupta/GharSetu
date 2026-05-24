/**
 * Category-aware spec badge formatting.
 * Turns raw spec key-value pairs into labeled display badges.
 */

export interface SpecBadge {
  label: string;
  value: string;
}

export function formatSpecBadges(
  specs: Record<string, string>,
  categorySlug: string
): SpecBadge[] {
  const badges: SpecBadge[] = [];

  // Case-insensitive spec lookup
  const get = (key: string): string | undefined => {
    if (specs[key]) return specs[key];
    const lower = key.toLowerCase();
    for (const k of Object.keys(specs)) {
      if (k.toLowerCase() === lower) return specs[k];
    }
    return undefined;
  };

  switch (categorySlug) {
    case "real-estate":
      if (get("Bedrooms"))
        badges.push({ label: "BHK", value: get("Bedrooms")! });
      if (get("Bathrooms"))
        badges.push({ label: "Bath", value: get("Bathrooms")! });
      if (get("Area")) badges.push({ label: "", value: get("Area")! });
      if (get("Furnishing"))
        badges.push({ label: "", value: get("Furnishing")! });
      break;

    case "vehicles":
      if (get("Year")) badges.push({ label: "", value: get("Year")! });
      if (get("Fuel")) badges.push({ label: "", value: get("Fuel")! });
      if (get("KM Driven"))
        badges.push({ label: "km", value: get("KM Driven")! });
      else if (get("KM"))
        badges.push({ label: "km", value: get("KM")! });
      break;

    case "jobs":
      if (get("Role")) badges.push({ label: "", value: get("Role")! });
      if (get("Experience"))
        badges.push({ label: "", value: get("Experience")! });
      if (get("Salary") || get("CTC"))
        badges.push({ label: "", value: get("Salary") || get("CTC") || "" });
      break;

    case "electronics":
      if (get("Brand")) badges.push({ label: "", value: get("Brand")! });
      if (get("Condition"))
        badges.push({ label: "", value: get("Condition")! });
      if (get("Storage"))
        badges.push({ label: "", value: get("Storage")! });
      break;

    case "furniture":
      if (get("Material"))
        badges.push({ label: "", value: get("Material")! });
      if (get("Condition"))
        badges.push({ label: "", value: get("Condition")! });
      break;

    case "fashion":
      if (get("Size")) badges.push({ label: "", value: get("Size")! });
      if (get("Brand")) badges.push({ label: "", value: get("Brand")! });
      if (get("Condition"))
        badges.push({ label: "", value: get("Condition")! });
      break;

    default: {
      const entries = Object.entries(specs).slice(0, 3);
      entries.forEach(([key, val]) => badges.push({ label: key, value: val }));
    }
  }

  return badges.slice(0, 3); // Max 3 badges per card
}

/** Format a single badge for display: "2 BHK" or "Petrol" */
export function badgeText(badge: SpecBadge): string {
  if (!badge.label) return badge.value;
  return `${badge.value} ${badge.label}`;
}
