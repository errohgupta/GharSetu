import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUserVerification extends Document {
  userId: string;

  // Government ID
  idType?:
    | "aadhaar"
    | "pan"
    | "driving_license"
    | "voter_id"
    | "passport"
    | "other";
  idFrontImage?: string;
  idBackImage?: string;
  idNumber?: string; // Last 4 digits only

  // Selfie
  selfieImage?: string;

  // Address proof
  addressProofType?: string;
  addressProofImage?: string;

  // Status
  status: "pending" | "approved" | "rejected" | "expired";

  // Admin review
  reviewedBy?: string;
  reviewedAt?: Date;
  rejectionReason?: string;
  adminNotes?: string;

  // Trust score
  trustScore: number;

  // Submission context
  submissionIP?: string;
  submissionLocation?: {
    latitude?: number;
    longitude?: number;
    city?: string;
  };

  createdAt: Date;
  updatedAt: Date;
}

const UserVerificationSchema = new Schema<IUserVerification>(
  {
    userId: { type: String, required: true, unique: true, index: true },

    // Government ID
    idType: {
      type: String,
      enum: [
        "aadhaar",
        "pan",
        "driving_license",
        "voter_id",
        "passport",
        "other",
      ],
    },
    idFrontImage: { type: String },
    idBackImage: { type: String },
    idNumber: { type: String },

    // Selfie
    selfieImage: { type: String },

    // Address proof
    addressProofType: { type: String },
    addressProofImage: { type: String },

    // Status
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "expired"],
      default: "pending",
      index: true,
    },

    // Admin review
    reviewedBy: { type: String },
    reviewedAt: { type: Date },
    rejectionReason: { type: String },
    adminNotes: { type: String },

    // Trust score
    trustScore: { type: Number, default: 0 },

    // Submission context
    submissionIP: { type: String },
    submissionLocation: {
      latitude: { type: Number },
      longitude: { type: Number },
      city: { type: String },
    },
  },
  { timestamps: true }
);

UserVerificationSchema.index({ status: 1, createdAt: -1 });

export const UserVerification: Model<IUserVerification> =
  mongoose.models.UserVerification ||
  mongoose.model<IUserVerification>(
    "UserVerification",
    UserVerificationSchema
  );
