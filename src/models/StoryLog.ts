import mongoose, { Schema, Document, Model } from "mongoose";

export interface IStoryLog extends Document {
  // Event info
  action: "created" | "viewed" | "deleted" | "expired" | "link_clicked";
  storyId: string;

  // Story snapshot at time of event
  storyUserId: string;
  storyUserName: string;
  storyImage?: string; // thumbnail hash, not full image
  storyText?: string;
  storyListingId?: string;
  storyListingTitle?: string;
  storyCreatedAt?: Date;
  storyExpiresAt?: Date;

  // Who triggered the event
  actorUserId?: string;
  actorUserName?: string;

  // View-specific
  viewerCount?: number; // total viewers at time of event
  uniqueViewers?: number;

  // Timing
  storyAgeSeconds?: number; // how old was the story when this event happened
  timeToFirstView?: number; // seconds from creation to first view (only on first view)

  // Context
  platform?: string; // web, pwa, mobile
  referrer?: string; // where the viewer came from

  createdAt: Date;
}

const StoryLogSchema = new Schema<IStoryLog>(
  {
    action: {
      type: String,
      required: true,
      enum: ["created", "viewed", "deleted", "expired", "link_clicked"],
    },
    storyId: { type: String, required: true, index: true },

    storyUserId: { type: String, required: true, index: true },
    storyUserName: { type: String },
    storyImage: { type: String },
    storyText: { type: String },
    storyListingId: { type: String },
    storyListingTitle: { type: String },
    storyCreatedAt: { type: Date },
    storyExpiresAt: { type: Date },

    actorUserId: { type: String, index: true },
    actorUserName: { type: String },

    viewerCount: { type: Number },
    uniqueViewers: { type: Number },

    storyAgeSeconds: { type: Number },
    timeToFirstView: { type: Number },

    platform: { type: String },
    referrer: { type: String },
  },
  { timestamps: true }
);

// Indexes for analytics queries
StoryLogSchema.index({ action: 1, createdAt: -1 });
StoryLogSchema.index({ storyUserId: 1, action: 1, createdAt: -1 });
StoryLogSchema.index({ createdAt: -1 });

export const StoryLog: Model<IStoryLog> =
  mongoose.models.StoryLog || mongoose.model<IStoryLog>("StoryLog", StoryLogSchema);
