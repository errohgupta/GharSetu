/**
 * Database Seed Script
 *
 * Usage: npx tsx scripts/seed.ts
 *
 * Requires MONGODB_URI in .env.local
 */

import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import path from "path";

// Load env from .env.local
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

if (process.env.NODE_ENV === "production") {
  console.error("ERROR: Seed script must not be run in production");
  process.exit(1);
}

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error("ERROR: MONGODB_URI not found in .env.local");
  process.exit(1);
}

// ============ SCHEMAS (inline to avoid import issues) ============

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    phone: { type: String, required: true },
    password: { type: String, required: true, select: false },
    avatar: String,
    role: { type: String, enum: ["admin", "user"], default: "user" },
    language: { type: String, enum: ["en", "hi"], default: "en" },
    isVerified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const CategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    nameHi: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    icon: { type: String, required: true },
    description: { type: String, default: "" },
    listingsCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const ListingSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true },
    priceType: { type: String, enum: ["fixed", "negotiable", "monthly", "yearly"], default: "fixed" },
    category: { type: String, required: true },
    categorySlug: { type: String, required: true },
    subcategory: String,
    images: [String],
    location: {
      city: { type: String, required: true },
      area: { type: String, required: true },
      pincode: { type: String, required: true },
    },
    specs: { type: Map, of: String, default: {} },
    seller: {
      id: { type: String, required: true },
      name: { type: String, required: true },
      avatar: String,
      isVerified: { type: Boolean, default: false },
      phone: { type: String, required: true },
    },
    status: { type: String, enum: ["active", "pending", "rejected", "sold", "expired"], default: "pending" },
    isFeatured: { type: Boolean, default: false },
    views: { type: Number, default: 0 },
    favorites: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const ActivityLogSchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    entity: { type: String, required: true },
    entityName: { type: String, required: true },
    details: { type: String, default: "" },
    performedBy: { type: String, required: true },
  },
  { timestamps: true }
);

const SupportTicketSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    subject: { type: String, required: true },
    message: { type: String, required: true },
    status: { type: String, enum: ["open", "replied", "closed"], default: "open" },
    adminReply: String,
    repliedAt: Date,
  },
  { timestamps: true }
);

const NotificationSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    type: { type: String, enum: ["listing_approved", "listing_rejected", "new_message", "system"], required: true },
    message: { type: String, required: true },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const User = mongoose.model("User", UserSchema);
const Category = mongoose.model("Category", CategorySchema);
const Listing = mongoose.model("Listing", ListingSchema);
const ActivityLog = mongoose.model("ActivityLog", ActivityLogSchema);
const SupportTicket = mongoose.model("SupportTicket", SupportTicketSchema);
const Notification = mongoose.model("Notification", NotificationSchema);

// ============ SEED DATA ============

async function seed() {
  console.log("Connecting to MongoDB...");
  await mongoose.connect(MONGODB_URI!);
  console.log("Connected.\n");

  // Clear existing data
  console.log("Clearing existing data...");
  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Listing.deleteMany({}),
    ActivityLog.deleteMany({}),
    SupportTicket.deleteMany({}),
    Notification.deleteMany({}),
  ]);
  console.log("Cleared.\n");

  // Hash passwords
  const adminPass = await bcrypt.hash("Admin@123", 12);
  const userPass = await bcrypt.hash("User@123", 12);
  const testPass = await bcrypt.hash("Test@123", 12);

  // ---- USERS ----
  console.log("Seeding users...");
  const users = await User.insertMany([
    {
      name: "GharSetu Admin",
      email: "admin@gharsetu.com",
      phone: "+91 98765 43210",
      password: adminPass,
      role: "admin",
      language: "en",
      isVerified: true,
    },
    {
      name: "Rahul Sharma",
      email: "user@gharsetu.com",
      phone: "+91 98765 12345",
      password: userPass,
      role: "user",
      language: "en",
      isVerified: true,
    },
    {
      name: "Priya Menon",
      email: "priya@example.com",
      phone: "+91 87654 32109",
      password: testPass,
      role: "user",
      language: "hi",
      isVerified: true,
    },
    {
      name: "Arun Kumar",
      email: "arun@example.com",
      phone: "+91 76543 21098",
      password: testPass,
      role: "user",
      language: "en",
      isVerified: false,
    },
  ]);
  console.log(`  Created ${users.length} users`);

  const [admin, rahul, priya, arun] = users;

  // ---- CATEGORIES ----
  console.log("Seeding categories...");
  const categories = await Category.insertMany([
    { name: "Real Estate", nameHi: "रियल एस्टेट", slug: "real-estate", icon: "Building2", description: "Properties for sale and rent", listingsCount: 0, isActive: true, order: 1 },
    { name: "Vehicles", nameHi: "वाहन", slug: "vehicles", icon: "Car", description: "Cars, bikes, and commercial vehicles", listingsCount: 0, isActive: true, order: 2 },
    { name: "Electronics", nameHi: "इलेक्ट्रॉनिक्स", slug: "electronics", icon: "Smartphone", description: "Phones, laptops, gadgets", listingsCount: 0, isActive: true, order: 3 },
    { name: "Furniture", nameHi: "फर्नीचर", slug: "furniture", icon: "Sofa", description: "Home and office furniture", listingsCount: 0, isActive: true, order: 4 },
    { name: "Fashion", nameHi: "फैशन", slug: "fashion", icon: "Shirt", description: "Clothing and accessories", listingsCount: 0, isActive: true, order: 5 },
    { name: "Jobs", nameHi: "नौकरियाँ", slug: "jobs", icon: "Briefcase", description: "Local and remote jobs", listingsCount: 0, isActive: true, order: 6 },
    { name: "Services", nameHi: "सेवाएं", slug: "services", icon: "Wrench", description: "Professional services", listingsCount: 0, isActive: true, order: 7 },
    { name: "Books & Hobbies", nameHi: "पुस्तकें और शौक", slug: "books-hobbies", icon: "BookOpen", description: "Books, sports, hobbies", listingsCount: 0, isActive: true, order: 8 },
    { name: "Mobile Phones", nameHi: "मोबाइल फोन", slug: "mobile-phones", icon: "Smartphone-mobile", description: "New and used mobile phones", listingsCount: 0, isActive: true, order: 9 },
    { name: "Pets & Animals", nameHi: "पालतू जानवर", slug: "pets-animals", icon: "PawPrint", description: "Pets, pet food, and accessories", listingsCount: 0, isActive: true, order: 10 },
    { name: "Sports & Fitness", nameHi: "खेल और फिटनेस", slug: "sports-fitness", icon: "Dumbbell", description: "Sports equipment and gym gear", listingsCount: 0, isActive: true, order: 11 },
    { name: "Health & Beauty", nameHi: "स्वास्थ्य और सौंदर्य", slug: "health-beauty", icon: "Sparkles", description: "Health products and beauty items", listingsCount: 0, isActive: true, order: 12 },
    { name: "Kids & Baby", nameHi: "बच्चों का सामान", slug: "kids-baby", icon: "Baby", description: "Baby products, toys, and kids items", listingsCount: 0, isActive: true, order: 13 },
    { name: "Home & Garden", nameHi: "घर और बगीचा", slug: "home-garden", icon: "Flower2", description: "Home decor, plants, gardening", listingsCount: 0, isActive: true, order: 14 },
    { name: "Agriculture", nameHi: "कृषि", slug: "agriculture", icon: "Tractor", description: "Farm equipment and agricultural supplies", listingsCount: 0, isActive: true, order: 15 },
    { name: "Education", nameHi: "शिक्षा", slug: "education", icon: "GraduationCap", description: "Courses, coaching, and study material", listingsCount: 0, isActive: true, order: 16 },
    { name: "Music & Instruments", nameHi: "संगीत और वाद्ययंत्र", slug: "music-instruments", icon: "Music", description: "Musical instruments and accessories", listingsCount: 0, isActive: true, order: 17 },
    { name: "Kitchen & Dining", nameHi: "किचन और डाइनिंग", slug: "kitchen-dining", icon: "UtensilsCrossed", description: "Kitchen appliances and dining items", listingsCount: 0, isActive: true, order: 18 },
    { name: "Weddings & Events", nameHi: "शादी और इवेंट", slug: "weddings-events", icon: "PartyPopper", description: "Wedding supplies and event services", listingsCount: 0, isActive: true, order: 19 },
    { name: "Business & Industrial", nameHi: "व्यापार और उद्योग", slug: "business-industrial", icon: "Factory", description: "Business equipment and industrial supplies", listingsCount: 0, isActive: true, order: 20 },
  ]);
  console.log(`  Created ${categories.length} categories`);

  // ---- LISTINGS ----
  console.log("Seeding listings...");
  const listings = await Listing.insertMany([
    {
      title: "3BHK Premium Apartment in Whitefield",
      description: "Spacious 3BHK apartment with modern amenities, 24/7 security, swimming pool, gym, and children's play area. East facing with excellent ventilation. Located near IT parks and metro station.",
      price: 4500000, priceType: "fixed", category: "Real Estate", categorySlug: "real-estate", subcategory: "Apartments",
      images: [], location: { city: "Bangalore", area: "Whitefield", pincode: "560066" },
      specs: { Bedrooms: "3", Bathrooms: "2", Area: "1,450 sq.ft", Floor: "12th", Facing: "East", Parking: "1 Covered" },
      seller: { id: rahul._id.toString(), name: "Rahul S.", isVerified: true, phone: "+91 98765 12345" },
      status: "active", isFeatured: true, views: 0, favorites: 0,
    },
    {
      title: "2021 Hyundai Creta SX(O) Diesel",
      description: "Single owner, excellent condition. Full service history with authorized dealer. All original documents. New tyres, recently serviced. Insurance valid till Dec 2026.",
      price: 875000, priceType: "negotiable", category: "Vehicles", categorySlug: "vehicles", subcategory: "Cars",
      images: [], location: { city: "Bangalore", area: "Koramangala", pincode: "560034" },
      specs: { "KM Driven": "32,000", Fuel: "Diesel", Transmission: "Automatic", Year: "2021", Owners: "1st", Color: "Phantom Black" },
      seller: { id: priya._id.toString(), name: "Priya M.", isVerified: true, phone: "+91 87654 32109" },
      status: "active", isFeatured: true, views: 0, favorites: 0,
    },
    {
      title: "MacBook Air M2 (2023) - 256GB Space Grey",
      description: "Barely used MacBook Air M2. Battery health 95%. Comes with original charger and box. No scratches or dents. Perfect for students and professionals.",
      price: 62000, priceType: "fixed", category: "Electronics", categorySlug: "electronics", subcategory: "Laptops",
      images: [], location: { city: "Bangalore", area: "HSR Layout", pincode: "560102" },
      specs: { Processor: "M2 Chip", RAM: "8 GB", Storage: "256GB SSD", Battery: "95% Health", Warranty: "6 months left" },
      seller: { id: arun._id.toString(), name: "Arun K.", isVerified: false, phone: "+91 76543 21098" },
      status: "active", isFeatured: false, views: 0, favorites: 0,
    },
    {
      title: "2BHK Fully Furnished Flat for Rent",
      description: "Beautiful fully furnished 2BHK in prime location. Modular kitchen, AC in all rooms, washing machine, fridge included. Walking distance to metro and malls.",
      price: 25000, priceType: "monthly", category: "Real Estate", categorySlug: "real-estate", subcategory: "Apartments",
      images: [], location: { city: "Bangalore", area: "Indiranagar", pincode: "560038" },
      specs: { Bedrooms: "2", Bathrooms: "2", Area: "1,100 sq.ft", Furnishing: "Fully Furnished", Floor: "5th", Deposit: "2 months" },
      seller: { id: priya._id.toString(), name: "Priya M.", isVerified: true, phone: "+91 87654 32109" },
      status: "active", isFeatured: true, views: 0, favorites: 0,
    },
    {
      title: "L-Shape Sectional Sofa - Premium Teak Wood",
      description: "Handcrafted L-shape sofa in premium teak wood with cushions. Excellent build quality. Selling due to relocation. Minor wear on armrest.",
      price: 18500, priceType: "negotiable", category: "Furniture", categorySlug: "furniture", subcategory: "Sofas",
      images: [], location: { city: "Bangalore", area: "JP Nagar", pincode: "560078" },
      specs: { Material: "Teak Wood", Length: "8.5 ft", Color: "Walnut", Age: "2 years", Condition: "Good", Seating: "6-7" },
      seller: { id: rahul._id.toString(), name: "Rahul S.", isVerified: true, phone: "+91 98765 12345" },
      status: "active", isFeatured: false, views: 0, favorites: 0,
    },
    {
      title: "Royal Enfield Classic 350 Signals Edition",
      description: "Well maintained RE Classic 350 Signals. ABS model. New chain set, battery replaced recently. All documents clear. Stormrider Sand color.",
      price: 135000, priceType: "negotiable", category: "Vehicles", categorySlug: "vehicles", subcategory: "Motorcycles",
      images: [], location: { city: "Bangalore", area: "MG Road", pincode: "560001" },
      specs: { "KM Driven": "15,000", Fuel: "Petrol", Year: "2022", Owners: "1st", Color: "Stormrider Sand" },
      seller: { id: arun._id.toString(), name: "Arun K.", isVerified: false, phone: "+91 76543 21098" },
      status: "active", isFeatured: false, views: 0, favorites: 0,
    },
    {
      title: "iPhone 15 Pro Max 256GB - Natural Titanium",
      description: "11 months old iPhone 15 Pro Max. Battery health 96%. AppleCare+ till Feb 2027. All accessories included with original box.",
      price: 95000, priceType: "fixed", category: "Electronics", categorySlug: "electronics", subcategory: "Phones",
      images: [], location: { city: "Mumbai", area: "Andheri West", pincode: "400053" },
      specs: { Storage: "256GB", Battery: "96% Health", Color: "Natural Titanium", Warranty: "AppleCare+ Feb 2027" },
      seller: { id: priya._id.toString(), name: "Priya M.", isVerified: true, phone: "+91 87654 32109" },
      status: "active", isFeatured: true, views: 0, favorites: 0,
    },
    {
      title: "Senior React Developer - Remote",
      description: "We are hiring a Senior React Developer with 4+ years of experience. Remote work, competitive salary, ESOPs. Must have Next.js experience.",
      price: 2500000, priceType: "yearly", category: "Jobs", categorySlug: "jobs", subcategory: "IT & Software",
      images: [], location: { city: "Bangalore", area: "Remote", pincode: "560001" },
      specs: { Experience: "4+ years", Type: "Full-time", Mode: "Remote", Skills: "React, Next.js, TypeScript" },
      seller: { id: rahul._id.toString(), name: "Rahul S.", isVerified: true, phone: "+91 98765 12345" },
      status: "active", isFeatured: false, views: 0, favorites: 0,
    },
    {
      title: "Office Desk + Chair Combo - Ergonomic",
      description: "Height adjustable standing desk (4x2 ft) with ergonomic mesh chair. Perfect for WFH setup. Desk has cable management tray.",
      price: 12000, priceType: "fixed", category: "Furniture", categorySlug: "furniture", subcategory: "Office Furniture",
      images: [], location: { city: "Hyderabad", area: "Gachibowli", pincode: "500032" },
      specs: { "Desk Size": "4 x 2 ft", "Chair Type": "Mesh Ergonomic", Height: "Adjustable", Age: "1 year" },
      seller: { id: arun._id.toString(), name: "Arun K.", isVerified: false, phone: "+91 76543 21098" },
      status: "active", isFeatured: false, views: 0, favorites: 0,
    },
    {
      title: "Plumber - Emergency & Scheduled Services",
      description: "Experienced plumber available for all types of plumbing work. Pipe fitting, leak repair, bathroom installation, water tank cleaning. 10+ years experience.",
      price: 500, priceType: "fixed", category: "Services", categorySlug: "services", subcategory: "Home Services",
      images: [], location: { city: "Delhi", area: "Dwarka", pincode: "110075" },
      specs: { Experience: "10+ years", Availability: "Mon-Sat", "Service Area": "South & West Delhi" },
      seller: { id: rahul._id.toString(), name: "Rahul S.", isVerified: true, phone: "+91 98765 12345" },
      status: "pending", isFeatured: false, views: 0, favorites: 0,
    },
  ]);
  console.log(`  Created ${listings.length} listings`);

  // Update category listing counts (only active listings)
  const catCounts: Record<string, number> = {};
  listings
    .filter((l) => l.status === "active")
    .forEach((l) => {
      catCounts[l.categorySlug] = (catCounts[l.categorySlug] || 0) + 1;
    });
  for (const [slug, count] of Object.entries(catCounts)) {
    await Category.updateOne({ slug }, { $set: { listingsCount: count } });
  }
  console.log("  Updated category listing counts");

  // ---- ACTIVITY LOGS ----
  console.log("Seeding activity logs...");
  await ActivityLog.insertMany([
    { action: "create", entity: "listing", entityName: "3BHK Premium Apartment", details: "New listing created", performedBy: "Rahul Sharma" },
    { action: "login", entity: "user", entityName: "Admin", details: "Admin logged in", performedBy: "GharSetu Admin" },
    { action: "create", entity: "user", entityName: "Arun Kumar", details: "New user registered", performedBy: "Arun Kumar" },
    { action: "update", entity: "listing", entityName: "Hyundai Creta", details: "Price updated", performedBy: "Priya Menon" },
    { action: "create", entity: "listing", entityName: "Plumber Services", details: "New listing pending review", performedBy: "Rahul Sharma" },
  ]);
  console.log("  Created 5 activity logs");

  // ---- SUPPORT TICKETS ----
  console.log("Seeding support tickets...");
  await SupportTicket.insertMany([
    { userId: rahul._id.toString(), userName: "Rahul Sharma", subject: "Unable to upload photos", message: "I am getting an error when trying to upload more than 5 photos to my listing.", status: "open" },
    { userId: priya._id.toString(), userName: "Priya Menon", subject: "Wrong category shown", message: "My vehicle listing is showing under electronics category. Please fix.", status: "replied", adminReply: "We have corrected the category. Please check now.", repliedAt: new Date() },
  ]);
  console.log("  Created 2 support tickets");

  // ---- NOTIFICATIONS ----
  console.log("Seeding notifications...");
  await Notification.insertMany([
    { userId: rahul._id.toString(), type: "listing_approved", message: "Your listing '3BHK Premium Apartment' has been approved!", read: false },
    { userId: priya._id.toString(), type: "system", message: "Welcome to GharSetu! Complete your profile to get verified.", read: true },
  ]);
  console.log("  Created 2 notifications");

  console.log("\n✅ Seed complete!");
  console.log("\n--- Test Credentials ---");
  console.log("Admin: admin@gharsetu.com / Admin@123");
  console.log("User:  user@gharsetu.com  / User@123");
  console.log("------------------------\n");

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
