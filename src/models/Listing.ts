import mongoose, { Schema, Document, Model } from "mongoose";

export interface IListing extends Document {
  title: string;
  description: string;
  price: number;
  priceType: "fixed" | "negotiable" | "monthly" | "yearly";
  listingType: "sell" | "rent" | "hire" | "free" | "wanted";
  category: string;
  categorySlug: string;
  subcategory?: string;
  images: string[];
  location: {
    city: string;
    area: string;
    pincode: string;
  };
  specs: Map<string, string>;
  seller: {
    id: string;
    name: string;
    avatar?: string;
    isVerified: boolean;
    phone: string;
  };
  contactPhone: string;
  contactName?: string;
  useAccountPhone: boolean;
  contactWhatsApp?: string;
  showPhoneOnListing: boolean;
  status: "active" | "pending" | "rejected" | "sold" | "expired";
  rejectionReason?: string;
  flagReason?: string;
  isFeatured: boolean;
  featuredAt?: Date;
  featuredBy?: string;
  thumbnail?: string;
  views: number;
  favorites: number;
  submissionMeta?: {
    ipAddress?: string;
    deviceFingerprint?: string;
    geoLatitude?: number;
    geoLongitude?: number;
    geoCity?: string;
    userAgent?: string;
  };
  statusHistory: {
    status: string;
    changedBy?: string;
    changedAt: Date;
    reason?: string;
  }[];
  createdAt: Date;
  updatedAt: Date;
}

const ListingSchema = new Schema<IListing>(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    price: { type: Number, required: true, min: 0 },
    priceType: {
      type: String,
      enum: ["fixed", "negotiable", "monthly", "yearly"],
      default: "fixed",
    },
    listingType: {
      type: String,
      enum: ["sell", "rent", "hire", "free", "wanted"],
      default: "sell",
      index: true,
    },
    category: { type: String, required: true },
    categorySlug: { type: String, required: true },
    subcategory: { type: String },
    images: [{ type: String }],
    location: {
      city: { type: String, required: true, trim: true },
      area: { type: String, required: true, trim: true },
      pincode: {
        type: String,
        required: true,
        match: [/^\d{6}$/, "Pincode must be 6 digits"],
      },
    },
    specs: { type: Map, of: String, default: {} },
    seller: {
      id: { type: String, required: true },
      name: { type: String, required: true },
      avatar: { type: String },
      isVerified: { type: Boolean, default: false },
      phone: { type: String, required: true },
    },
    contactPhone: { type: String, default: "" },
    contactName: { type: String, default: "" },
    useAccountPhone: { type: Boolean, default: true },
    contactWhatsApp: { type: String, default: "" },
    showPhoneOnListing: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ["active", "pending", "rejected", "sold", "expired"],
      default: "pending",
    },
    rejectionReason: { type: String },
    flagReason: { type: String },
    isFeatured: { type: Boolean, default: false, index: true },
    featuredAt: { type: Date },
    featuredBy: { type: String },
    thumbnail: { type: String },
    views: { type: Number, default: 0 },
    favorites: { type: Number, default: 0 },
    submissionMeta: {
      ipAddress: { type: String },
      deviceFingerprint: { type: String },
      geoLatitude: { type: Number },
      geoLongitude: { type: Number },
      geoCity: { type: String },
      userAgent: { type: String },
    },
    statusHistory: [
      {
        status: { type: String, required: true },
        changedBy: { type: String },
        changedAt: { type: Date, default: Date.now },
        reason: { type: String },
        _id: false,
      },
    ],
  },
  { timestamps: true }
);

ListingSchema.index({ status: 1, listingType: 1, categorySlug: 1, createdAt: -1 });
ListingSchema.index({ status: 1, categorySlug: 1, createdAt: -1 });
ListingSchema.index({ "seller.id": 1, createdAt: -1 });
ListingSchema.index({ status: 1, "location.city": 1, createdAt: -1 });
ListingSchema.index({ isFeatured: 1, status: 1, createdAt: -1 });
ListingSchema.index({ status: 1, categorySlug: 1, price: 1 });
ListingSchema.index({ status: 1, price: 1 });
ListingSchema.index(
  { title: "text", description: "text", category: "text" },
  { weights: { title: 10, category: 5, description: 1 } }
);

export const Listing: Model<IListing> =
  mongoose.models.Listing || mongoose.model<IListing>("Listing", ListingSchema);
