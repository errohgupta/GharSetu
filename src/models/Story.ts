import mongoose, { Schema, Document, Model } from "mongoose";

export interface IStory extends Document {
  userId: string;
  userName: string;
  userAvatar?: string;
  image: string;
  text?: string;
  textPosition?: "top" | "center" | "bottom";
  textColor?: string;
  listingId?: string;
  listingTitle?: string;
  viewers: string[];
  viewCount: number;
  expiresAt: Date;
  createdAt: Date;
}

const StorySchema = new Schema<IStory>(
  {
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    userAvatar: { type: String },
    image: { type: String, required: true },
    text: { type: String, maxlength: 200 },
    textPosition: {
      type: String,
      enum: ["top", "center", "bottom"],
    },
    textColor: { type: String },
    listingId: { type: String },
    listingTitle: { type: String },
    viewers: [{ type: String }],
    viewCount: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

StorySchema.index({ userId: 1, expiresAt: 1 });
StorySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
StorySchema.index({ userId: 1, createdAt: -1 });

export const Story: Model<IStory> =
  mongoose.models.Story || mongoose.model<IStory>("Story", StorySchema);
