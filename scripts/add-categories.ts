/**
 * One-time script to add new categories to the database.
 * Run: npx tsx scripts/add-categories.ts
 */
import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/gharsetu";

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    nameHi: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    icon: { type: String, required: true },
    description: { type: String },
    listingsCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const Category =
  mongoose.models.Category || mongoose.model("Category", categorySchema);

const NEW_CATEGORIES = [
  { name: "Mobile Phones", nameHi: "मोबाइल फोन", slug: "mobile-phones", icon: "Smartphone-mobile", description: "New and used mobile phones", order: 9 },
  { name: "Pets & Animals", nameHi: "पालतू जानवर", slug: "pets-animals", icon: "PawPrint", description: "Pets, pet food, and accessories", order: 10 },
  { name: "Sports & Fitness", nameHi: "खेल और फिटनेस", slug: "sports-fitness", icon: "Dumbbell", description: "Sports equipment and gym gear", order: 11 },
  { name: "Health & Beauty", nameHi: "स्वास्थ्य और सौंदर्य", slug: "health-beauty", icon: "Sparkles", description: "Health products and beauty items", order: 12 },
  { name: "Kids & Baby", nameHi: "बच्चों का सामान", slug: "kids-baby", icon: "Baby", description: "Baby products, toys, and kids items", order: 13 },
  { name: "Home & Garden", nameHi: "घर और बगीचा", slug: "home-garden", icon: "Flower2", description: "Home decor, plants, gardening", order: 14 },
  { name: "Agriculture", nameHi: "कृषि", slug: "agriculture", icon: "Tractor", description: "Farm equipment and agricultural supplies", order: 15 },
  { name: "Education", nameHi: "शिक्षा", slug: "education", icon: "GraduationCap", description: "Courses, coaching, and study material", order: 16 },
  { name: "Music & Instruments", nameHi: "संगीत और वाद्ययंत्र", slug: "music-instruments", icon: "Music", description: "Musical instruments and accessories", order: 17 },
  { name: "Kitchen & Dining", nameHi: "किचन और डाइनिंग", slug: "kitchen-dining", icon: "UtensilsCrossed", description: "Kitchen appliances and dining items", order: 18 },
  { name: "Weddings & Events", nameHi: "शादी और इवेंट", slug: "weddings-events", icon: "PartyPopper", description: "Wedding supplies and event services", order: 19 },
  { name: "Business & Industrial", nameHi: "व्यापार और उद्योग", slug: "business-industrial", icon: "Factory", description: "Business equipment and industrial supplies", order: 20 },
];

async function main() {
  console.log("Connecting to MongoDB...");
  await mongoose.connect(MONGODB_URI);
  console.log("Connected.");

  // Update order for existing categories first
  const existing = await Category.find({}).sort({ order: 1 });
  for (let i = 0; i < existing.length; i++) {
    if (existing[i].order !== i + 1) {
      await Category.updateOne({ _id: existing[i]._id }, { order: i + 1 });
    }
  }
  console.log(`Updated order for ${existing.length} existing categories.`);

  let added = 0;
  for (const cat of NEW_CATEGORIES) {
    const exists = await Category.findOne({ slug: cat.slug });
    if (exists) {
      console.log(`  Skipping "${cat.name}" — already exists`);
      continue;
    }
    await Category.create({ ...cat, listingsCount: 0, isActive: true });
    console.log(`  Added "${cat.name}"`);
    added++;
  }

  console.log(`\nDone! Added ${added} new categories.`);
  const total = await Category.countDocuments();
  console.log(`Total categories in DB: ${total}`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
