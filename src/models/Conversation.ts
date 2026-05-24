import mongoose, { Schema, Document, Model } from "mongoose";

export interface IConversation extends Document {
  listingId: string;
  listingTitle: string;
  listingImage?: string;
  listingPrice?: number;
  listingContactPhone?: string;
  listingContactWhatsApp?: string;
  listingContactName?: string;
  showPhoneInChat: boolean;
  participants: string[];
  participantNames: { [userId: string]: string };
  lastMessage: {
    text: string;
    senderId: string;
    createdAt: Date;
    type: string;
  };
  unreadCount: Map<string, number>;
  deletedFor: string[];
  createdAt: Date;
  updatedAt: Date;
}

const ConversationSchema = new Schema<IConversation>(
  {
    listingId: { type: String, required: true },
    listingTitle: { type: String, required: true },
    listingImage: { type: String },
    listingPrice: { type: Number },
    listingContactPhone: { type: String },
    listingContactWhatsApp: { type: String },
    listingContactName: { type: String },
    showPhoneInChat: { type: Boolean, default: true },
    participants: [{ type: String, required: true }],
    participantNames: { type: Map, of: String, default: {} },
    lastMessage: {
      text: { type: String, default: "" },
      senderId: { type: String },
      createdAt: { type: Date },
      type: { type: String, enum: ["text", "image", "system"], default: "text" },
    },
    unreadCount: {
      type: Map,
      of: Number,
      default: new Map(),
    },
    deletedFor: [{ type: String }],
  },
  { timestamps: true }
);

ConversationSchema.index({ participants: 1, updatedAt: -1 });
ConversationSchema.index({ listingId: 1, participants: 1 }, { unique: true });

export const Conversation: Model<IConversation> =
  mongoose.models.Conversation ||
  mongoose.model<IConversation>("Conversation", ConversationSchema);
