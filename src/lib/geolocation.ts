/**
 * Geolocation service — captures user location with reverse geocoding.
 * Uses OpenStreetMap Nominatim (free, no API key needed).
 */

export interface GeolocationResult {
  latitude: number;
  longitude: number;
  accuracy: number;
  city: string;
  area: string;
  pincode: string;
  state: string;
  fullAddress: string;
  isInJaipur: boolean;
}

/**
 * Request the user's current position and reverse-geocode it.
 * Returns null if the user denies permission or an error occurs.
 */
export async function requestLocation(): Promise<GeolocationResult | null> {
  if (typeof window === "undefined" || !("geolocation" in navigator))
    return null;

  try {
    const position = await new Promise<GeolocationPosition>(
      (resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000, // Cache for 5 minutes
        });
      }
    );

    const { latitude, longitude, accuracy } = position.coords;

    // Reverse geocode using OpenStreetMap Nominatim
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&addressdetails=1`,
      {
        headers: {
          "Accept-Language": "en",
          "User-Agent": "GharSetu/1.0",
        },
      }
    );
    const data = await response.json();

    return {
      latitude,
      longitude,
      accuracy,
      city:
        data.address?.city ||
        data.address?.town ||
        data.address?.state_district ||
        "",
      area:
        data.address?.suburb ||
        data.address?.neighbourhood ||
        data.address?.village ||
        "",
      pincode: data.address?.postcode || "",
      state: data.address?.state || "",
      fullAddress: data.display_name || "",
      isInJaipur: isLocationInJaipur(latitude, longitude),
    };
  } catch {
    return null;
  }
}

/**
 * Check if coordinates fall within the service city's bounding box.
 * Default: Jaipur. Update these bounds when expanding to other cities.
 */
const SERVICE_BOUNDS = {
  minLat: 26.75, maxLat: 27.05,
  minLng: 75.65, maxLng: 75.95,
};

export function isLocationInJaipur(lat: number, lng: number): boolean {
  return lat >= SERVICE_BOUNDS.minLat && lat <= SERVICE_BOUNDS.maxLat
    && lng >= SERVICE_BOUNDS.minLng && lng <= SERVICE_BOUNDS.maxLng;
}

/**
 * Get geolocation coordinates without reverse geocoding (lighter).
 */
export async function getCoordinates(): Promise<{
  latitude: number;
  longitude: number;
  accuracy: number;
} | null> {
  if (typeof window === "undefined" || !("geolocation" in navigator))
    return null;

  try {
    const position = await new Promise<GeolocationPosition>(
      (resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000,
        });
      }
    );

    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy,
    };
  } catch {
    return null;
  }
}
