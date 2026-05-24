export interface City {
  name: string;
  nameHi: string;
  state: string;
  stateHi: string;
  slug: string;
  active: boolean;
}

/** All cities GharSetu operates in. Add new entries here as we expand. */
export const CITIES: City[] = [
  {
    name: "Jaipur",
    nameHi: "जयपुर",
    state: "Rajasthan",
    stateHi: "राजस्थान",
    slug: "jaipur",
    active: true,
  },
  // Future cities — set active: true to enable
  // { name: "Delhi", nameHi: "दिल्ली", state: "Delhi", stateHi: "दिल्ली", slug: "delhi", active: false },
  // { name: "Mumbai", nameHi: "मुंबई", state: "Maharashtra", stateHi: "महाराष्ट्र", slug: "mumbai", active: false },
];

/** The single currently-active city. */
export const ACTIVE_CITY: City = CITIES.find((c) => c.active) ?? CITIES[0];

/** True if only one city is active (single-city mode). */
export const IS_SINGLE_CITY = CITIES.filter((c) => c.active).length === 1;
