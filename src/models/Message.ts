import mongoose, { Schema, Document, Model } from "mongoose";

export interface IMessage extends Document {
  conversationId: mongoose.Types.ObjectId;
  senderId: string;
  senderName: string;
  type: "text" | "image" | "system";
  text?: string;
  image?: string;
  imageThumbnail?: string;
  status: "sent" | "delivered" | "read";
  readAt?: Date;
  deletedFor: string[];
  createdAt: Date;
}

const MessageSchema = new Schema<IMessage>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },
    senderId: { type: String, required: true },
    senderName: { type: String, required: true },
    type: {
      type: String,
      enum: ["text", "image", "system"],
      default: "text",
    },
    text: { type: String, maxlength: 2000 },
    image: { type: String },
    imageThumbnail: { type: String },
    status: {
      type: String,
      enum: ["sent", "delivered", "read"],
      default: "sent",
    },
    readAt: { type: Date },
    deletedFor: [{ type: String }],
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

MessageSchema.index({ conversationId: 1, createdAt: 1 });
MessageSchema.index({ conversationId: 1, deletedFor: 1 });

export const Message: Model<IMessage> =
  mongoose.models.Message || mongoose.model<IMessage>("Message", MessageSchema);
