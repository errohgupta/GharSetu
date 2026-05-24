import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICategory extends Document {
  name: string;
  nameHi: string;
  slug: string;
  icon: string;
  description: string;
  listingsCount: number;
  isActive: boolean;
  order: number;
}

const CategorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, trim: true },
    nameHi: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    icon: { type: String, required: true },
    description: { type: String, default: "" },
    listingsCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

CategorySchema.index({ isActive: 1 });

/**
 * Recalculate listingsCount by counting only ACTIVE listings.
 * Call after any listing status change, creation, or deletion.
 */
CategorySchema.statics.recalculateCount = async function (categorySlug: string) {
  // Lazy-import to avoid circular dependency
  const { Listing } = await import("@/models/Listing");
  const count = await Listing.countDocuments({ categorySlug, status: "active" });
  await this.findOneAndUpdate({ slug: categorySlug }, { listingsCount: count });
};

export interface ICategoryModel extends Model<ICategory> {
  recalculateCount(categorySlug: string): Promise<void>;
}

export const Category: ICategoryModel =
  (mongoose.models.Category as ICategoryModel) ||
  mongoose.model<ICategory, ICategoryModel>("Category", CategorySchema);
