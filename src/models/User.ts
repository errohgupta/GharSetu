import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  phone: string;
  password: string;
  avatar?: string;
  role: "admin" | "user";
  language: "en" | "hi";
  isVerified: boolean;
  favorites: string[];
  location?: {
    latitude?: number;
    longitude?: number;
    city?: string;
    area?: string;
    pincode?: string;
    lastUpdated?: Date;
    isInServiceArea?: boolean;
  };
  verificationStatus?: "none" | "pending" | "approved" | "rejected";
  trustScore?: number;
  isBlocked: boolean;
  blockedAt?: Date;
  blockedReason?: string;
  lastLoginAt?: Date;
  lastLoginIP?: string;
  lastLoginDevice?: string;
  lastActiveAt?: Date;
  loginCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    password: { type: String, required: true, select: false },
    avatar: { type: String },
    role: { type: String, enum: ["admin", "user"], default: "user" },
    language: { type: String, enum: ["en", "hi"], default: "en" },
    isVerified: { type: Boolean, default: false },
    favorites: [{ type: String }],
    location: {
      latitude: { type: Number },
      longitude: { type: Number },
      city: { type: String },
      area: { type: String },
      pincode: { type: String },
      lastUpdated: { type: Date },
      isInServiceArea: { type: Boolean },
    },
    verificationStatus: {
      type: String,
      enum: ["none", "pending", "approved", "rejected"],
      default: "none",
    },
    trustScore: { type: Number, default: 0 },
    isBlocked: { type: Boolean, default: false },
    blockedAt: { type: Date },
    blockedReason: { type: String },
    lastLoginAt: { type: Date },
    lastLoginIP: { type: String },
    lastLoginDevice: { type: String },
    lastActiveAt: { type: Date },
    loginCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

UserSchema.index({ role: 1 });
UserSchema.index({ isBlocked: 1 });

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
