/**
 * Category-specific form fields for enhanced listing submission.
 * Each category has its own set of structured fields instead of generic key-value pairs.
 */

export interface SpecField {
  key: string;
  label: string;
  labelHi: string;
  type: "select" | "number" | "text";
  options?: { value: string; label: string; labelHi: string }[];
  placeholder?: string;
  required?: boolean;
}

export const CATEGORY_SPECS: Record<string, SpecField[]> = {
  "real-estate": [
    {
      key: "propertyType",
      label: "Property Type",
      labelHi: "संपत्ति प्रकार",
      type: "select",
      options: [
        { value: "apartment", label: "Apartment", labelHi: "अपार्टमेंट" },
        { value: "house", label: "House", labelHi: "मकान" },
        { value: "villa", label: "Villa", labelHi: "विला" },
        { value: "plot", label: "Plot", labelHi: "प्लॉट" },
        { value: "shop", label: "Shop", labelHi: "दुकान" },
        { value: "office", label: "Office", labelHi: "कार्यालय" },
        { value: "pg", label: "PG/Hostel", labelHi: "पीजी/हॉस्टल" },
      ],
    },
    {
      key: "bhk",
      label: "BHK",
      labelHi: "बीएचके",
      type: "select",
      options: [
        { value: "1", label: "1 BHK", labelHi: "1 BHK" },
        { value: "2", label: "2 BHK", labelHi: "2 BHK" },
        { value: "3", label: "3 BHK", labelHi: "3 BHK" },
        { value: "4", label: "4 BHK", labelHi: "4 BHK" },
        { value: "5+", label: "5+ BHK", labelHi: "5+ BHK" },
      ],
    },
    {
      key: "bathrooms",
      label: "Bathrooms",
      labelHi: "बाथरूम",
      type: "select",
      options: [
        { value: "1", label: "1", labelHi: "1" },
        { value: "2", label: "2", labelHi: "2" },
        { value: "3", label: "3", labelHi: "3" },
        { value: "4+", label: "4+", labelHi: "4+" },
      ],
    },
    { key: "area_sqft", label: "Area (sq.ft)", labelHi: "क्षेत्रफल (वर्ग फुट)", type: "number", placeholder: "1200" },
    {
      key: "furnishing",
      label: "Furnishing",
      labelHi: "फर्निशिंग",
      type: "select",
      options: [
        { value: "unfurnished", label: "Unfurnished", labelHi: "अनफर्निश्ड" },
        { value: "semi", label: "Semi-Furnished", labelHi: "सेमी-फर्निश्ड" },
        { value: "fully", label: "Fully Furnished", labelHi: "पूर्ण फर्निश्ड" },
      ],
    },
    {
      key: "floor",
      label: "Floor",
      labelHi: "मंज़िल",
      type: "text",
      placeholder: "3rd",
    },
    {
      key: "facing",
      label: "Facing",
      labelHi: "दिशा",
      type: "select",
      options: [
        { value: "north", label: "North", labelHi: "उत्तर" },
        { value: "south", label: "South", labelHi: "दक्षिण" },
        { value: "east", label: "East", labelHi: "पूर्व" },
        { value: "west", label: "West", labelHi: "पश्चिम" },
      ],
    },
    {
      key: "parking",
      label: "Parking",
      labelHi: "पार्किंग",
      type: "select",
      options: [
        { value: "yes", label: "Yes", labelHi: "हां" },
        { value: "no", label: "No", labelHi: "नहीं" },
      ],
    },
  ],
  vehicles: [
    {
      key: "vehicleType",
      label: "Vehicle Type",
      labelHi: "वाहन प्रकार",
      type: "select",
      options: [
        { value: "car", label: "Car", labelHi: "कार" },
        { value: "bike", label: "Bike", labelHi: "बाइक" },
        { value: "scooter", label: "Scooter", labelHi: "स्कूटर" },
        { value: "auto", label: "Auto", labelHi: "ऑटो" },
        { value: "truck", label: "Truck", labelHi: "ट्रक" },
      ],
    },
    { key: "brand", label: "Brand", labelHi: "ब्रांड", type: "text", placeholder: "Maruti, Honda..." },
    { key: "model", label: "Model", labelHi: "मॉडल", type: "text", placeholder: "Swift, City..." },
    {
      key: "year",
      label: "Year",
      labelHi: "वर्ष",
      type: "select",
      options: Array.from({ length: 27 }, (_, i) => {
        const y = String(new Date().getFullYear() + 1 - i);
        return { value: y, label: y, labelHi: y };
      }),
    },
    {
      key: "fuel",
      label: "Fuel Type",
      labelHi: "ईंधन",
      type: "select",
      options: [
        { value: "petrol", label: "Petrol", labelHi: "पेट्रोल" },
        { value: "diesel", label: "Diesel", labelHi: "डीजल" },
        { value: "electric", label: "Electric", labelHi: "इलेक्ट्रिक" },
        { value: "cng", label: "CNG", labelHi: "सीएनजी" },
        { value: "hybrid", label: "Hybrid", labelHi: "हाइब्रिड" },
      ],
    },
    { key: "km_driven", label: "KM Driven", labelHi: "किमी चली", type: "number", placeholder: "25000" },
    {
      key: "transmission",
      label: "Transmission",
      labelHi: "ट्रांसमिशन",
      type: "select",
      options: [
        { value: "manual", label: "Manual", labelHi: "मैनुअल" },
        { value: "automatic", label: "Automatic", labelHi: "ऑटोमैटिक" },
      ],
    },
    {
      key: "owners",
      label: "Owners",
      labelHi: "मालिक",
      type: "select",
      options: [
        { value: "1st", label: "1st Owner", labelHi: "पहला मालिक" },
        { value: "2nd", label: "2nd Owner", labelHi: "दूसरा मालिक" },
        { value: "3rd+", label: "3rd+ Owner", labelHi: "तीसरा+ मालिक" },
      ],
    },
  ],
  electronics: [
    {
      key: "productType",
      label: "Product Type",
      labelHi: "उत्पाद प्रकार",
      type: "select",
      options: [
        { value: "mobile", label: "Mobile Phone", labelHi: "मोबाइल फ़ोन" },
        { value: "laptop", label: "Laptop", labelHi: "लैपटॉप" },
        { value: "tv", label: "TV", labelHi: "टीवी" },
        { value: "camera", label: "Camera", labelHi: "कैमरा" },
        { value: "headphones", label: "Headphones", labelHi: "हेडफ़ोन" },
        { value: "tablet", label: "Tablet", labelHi: "टैबलेट" },
        { value: "other", label: "Other", labelHi: "अन्य" },
      ],
    },
    { key: "brand", label: "Brand", labelHi: "ब्रांड", type: "text", placeholder: "Apple, Samsung..." },
    {
      key: "condition",
      label: "Condition",
      labelHi: "स्थिति",
      type: "select",
      options: [
        { value: "new", label: "New", labelHi: "नया" },
        { value: "like_new", label: "Like New", labelHi: "नए जैसा" },
        { value: "good", label: "Good", labelHi: "अच्छा" },
        { value: "fair", label: "Fair", labelHi: "ठीक" },
      ],
    },
    {
      key: "warranty",
      label: "Warranty",
      labelHi: "वारंटी",
      type: "select",
      options: [
        { value: "under_warranty", label: "Under Warranty", labelHi: "वारंटी में" },
        { value: "expired", label: "Expired", labelHi: "समाप्त" },
        { value: "none", label: "No Warranty", labelHi: "कोई वारंटी नहीं" },
      ],
    },
  ],
  furniture: [
    {
      key: "furnitureType",
      label: "Furniture Type",
      labelHi: "फर्नीचर प्रकार",
      type: "select",
      options: [
        { value: "sofa", label: "Sofa/Couch", labelHi: "सोफा" },
        { value: "bed", label: "Bed", labelHi: "बेड" },
        { value: "table", label: "Table/Desk", labelHi: "मेज" },
        { value: "chair", label: "Chair", labelHi: "कुर्सी" },
        { value: "wardrobe", label: "Wardrobe/Almirah", labelHi: "अलमारी" },
        { value: "tv_unit", label: "TV Unit", labelHi: "टीवी यूनिट" },
        { value: "dining", label: "Dining Set", labelHi: "डाइनिंग सेट" },
        { value: "other", label: "Other", labelHi: "अन्य" },
      ],
    },
    {
      key: "material",
      label: "Material",
      labelHi: "सामग्री",
      type: "select",
      options: [
        { value: "wood", label: "Wood", labelHi: "लकड़ी" },
        { value: "metal", label: "Metal", labelHi: "धातु" },
        { value: "plastic", label: "Plastic", labelHi: "प्लास्टिक" },
        { value: "fabric", label: "Fabric", labelHi: "कपड़ा" },
        { value: "glass", label: "Glass", labelHi: "कांच" },
        { value: "mixed", label: "Mixed", labelHi: "मिश्रित" },
      ],
    },
    {
      key: "condition",
      label: "Condition",
      labelHi: "स्थिति",
      type: "select",
      options: [
        { value: "new", label: "New", labelHi: "नया" },
        { value: "like_new", label: "Like New", labelHi: "नए जैसा" },
        { value: "good", label: "Good", labelHi: "अच्छा" },
        { value: "fair", label: "Fair", labelHi: "ठीक" },
      ],
    },
  ],
  fashion: [
    {
      key: "clothingType",
      label: "Type",
      labelHi: "प्रकार",
      type: "select",
      options: [
        { value: "mens", label: "Men's Clothing", labelHi: "पुरुष वस्त्र" },
        { value: "womens", label: "Women's Clothing", labelHi: "महिला वस्त्र" },
        { value: "kids", label: "Kids' Clothing", labelHi: "बच्चों के कपड़े" },
        { value: "shoes", label: "Shoes/Footwear", labelHi: "जूते" },
        { value: "accessories", label: "Accessories", labelHi: "एक्सेसरीज" },
        { value: "jewelry", label: "Jewelry", labelHi: "गहने" },
        { value: "watches", label: "Watches", labelHi: "घड़ियाँ" },
      ],
    },
    { key: "brand", label: "Brand", labelHi: "ब्रांड", type: "text", placeholder: "Zara, Nike..." },
    {
      key: "condition",
      label: "Condition",
      labelHi: "स्थिति",
      type: "select",
      options: [
        { value: "new_with_tags", label: "New with Tags", labelHi: "टैग सहित नया" },
        { value: "new", label: "New without Tags", labelHi: "बिना टैग नया" },
        { value: "like_new", label: "Like New", labelHi: "नए जैसा" },
        { value: "good", label: "Good", labelHi: "अच्छा" },
      ],
    },
    { key: "size", label: "Size", labelHi: "साइज़", type: "text", placeholder: "M, L, XL, 42..." },
  ],
  services: [
    {
      key: "serviceType",
      label: "Service Type",
      labelHi: "सेवा प्रकार",
      type: "select",
      options: [
        { value: "repair", label: "Repair", labelHi: "मरम्मत" },
        { value: "cleaning", label: "Cleaning", labelHi: "सफाई" },
        { value: "tuition", label: "Tuition/Teaching", labelHi: "ट्यूशन" },
        { value: "plumbing", label: "Plumbing", labelHi: "प्लंबिंग" },
        { value: "electrician", label: "Electrician", labelHi: "इलेक्ट्रीशियन" },
        { value: "beauty", label: "Beauty/Salon", labelHi: "ब्यूटी/सैलून" },
        { value: "transport", label: "Transport/Moving", labelHi: "ट्रांसपोर्ट" },
        { value: "other", label: "Other", labelHi: "अन्य" },
      ],
    },
    {
      key: "availability",
      label: "Availability",
      labelHi: "उपलब्धता",
      type: "select",
      options: [
        { value: "daily", label: "Daily", labelHi: "रोज़ाना" },
        { value: "weekdays", label: "Weekdays", labelHi: "सप्ताह के दिन" },
        { value: "weekends", label: "Weekends", labelHi: "सप्ताहांत" },
        { value: "flexible", label: "Flexible", labelHi: "लचीला" },
      ],
    },
    { key: "experience_years", label: "Experience (years)", labelHi: "अनुभव (वर्ष)", type: "number", placeholder: "5" },
  ],
  "books-hobbies": [
    {
      key: "itemType",
      label: "Type",
      labelHi: "प्रकार",
      type: "select",
      options: [
        { value: "textbook", label: "Textbook", labelHi: "पाठ्यपुस्तक" },
        { value: "novel", label: "Novel/Fiction", labelHi: "उपन्यास" },
        { value: "competitive", label: "Competitive Exam", labelHi: "प्रतियोगी परीक्षा" },
        { value: "magazine", label: "Magazine", labelHi: "पत्रिका" },
        { value: "hobby_item", label: "Hobby Item", labelHi: "शौक सामान" },
        { value: "musical", label: "Musical Instrument", labelHi: "वाद्य यंत्र" },
        { value: "sports", label: "Sports Equipment", labelHi: "खेल उपकरण" },
      ],
    },
    {
      key: "condition",
      label: "Condition",
      labelHi: "स्थिति",
      type: "select",
      options: [
        { value: "new", label: "New", labelHi: "नया" },
        { value: "like_new", label: "Like New", labelHi: "नए जैसा" },
        { value: "good", label: "Good", labelHi: "अच्छा" },
        { value: "fair", label: "Fair", labelHi: "ठीक" },
      ],
    },
    { key: "author_brand", label: "Author/Brand", labelHi: "लेखक/ब्रांड", type: "text", placeholder: "Author or brand name" },
  ],
  jobs: [
    { key: "role", label: "Job Role", labelHi: "पद", type: "text", placeholder: "Software Engineer..." },
    { key: "company", label: "Company", labelHi: "कंपनी", type: "text", placeholder: "Company name" },
    {
      key: "experience",
      label: "Experience",
      labelHi: "अनुभव",
      type: "select",
      options: [
        { value: "fresher", label: "Fresher", labelHi: "फ्रेशर" },
        { value: "1-2", label: "1-2 years", labelHi: "1-2 वर्ष" },
        { value: "2-5", label: "2-5 years", labelHi: "2-5 वर्ष" },
        { value: "5-10", label: "5-10 years", labelHi: "5-10 वर्ष" },
        { value: "10+", label: "10+ years", labelHi: "10+ वर्ष" },
      ],
    },
    { key: "salary", label: "Salary Range", labelHi: "वेतन", type: "text", placeholder: "8-15 LPA" },
    {
      key: "jobType",
      label: "Job Type",
      labelHi: "नौकरी प्रकार",
      type: "select",
      options: [
        { value: "full-time", label: "Full-time", labelHi: "पूर्णकालिक" },
        { value: "part-time", label: "Part-time", labelHi: "अंशकालिक" },
        { value: "contract", label: "Contract", labelHi: "अनुबंध" },
        { value: "internship", label: "Internship", labelHi: "इंटर्नशिप" },
        { value: "freelance", label: "Freelance", labelHi: "फ्रीलांस" },
      ],
    },
    {
      key: "workMode",
      label: "Work Mode",
      labelHi: "कार्य स्थान",
      type: "select",
      options: [
        { value: "office", label: "Office", labelHi: "कार्यालय" },
        { value: "remote", label: "Remote", labelHi: "रिमोट" },
        { value: "hybrid", label: "Hybrid", labelHi: "हाइब्रिड" },
      ],
    },
  ],
};

/**
 * Find the category specs based on category slug.
 * Tries exact match first, then partial matching.
 */
export function getCategorySpecs(slug: string): SpecField[] {
  if (!slug) return [];

  // Direct match
  if (CATEGORY_SPECS[slug]) return CATEGORY_SPECS[slug];

  // Partial match
  const lower = slug.toLowerCase();
  if (lower.includes("real") || lower.includes("property") || lower.includes("house") || lower.includes("flat"))
    return CATEGORY_SPECS["real-estate"];
  if (lower.includes("vehicle") || lower.includes("car") || lower.includes("bike") || lower.includes("auto"))
    return CATEGORY_SPECS["vehicles"];
  if (lower.includes("electronic") || lower.includes("mobile") || lower.includes("laptop") || lower.includes("phone"))
    return CATEGORY_SPECS["electronics"];
  if (lower.includes("job") || lower.includes("career") || lower.includes("hiring"))
    return CATEGORY_SPECS["jobs"];
  if (lower.includes("furniture") || lower.includes("sofa") || lower.includes("bed"))
    return CATEGORY_SPECS["furniture"];
  if (lower.includes("fashion") || lower.includes("cloth") || lower.includes("shoe") || lower.includes("jewelry"))
    return CATEGORY_SPECS["fashion"];
  if (lower.includes("service") || lower.includes("repair") || lower.includes("tuition"))
    return CATEGORY_SPECS["services"];
  if (lower.includes("book") || lower.includes("hobby") || lower.includes("sport") || lower.includes("music"))
    return CATEGORY_SPECS["books-hobbies"];

  return [];
}
