import mongoose, { Schema, Document, Model } from "mongoose";

export interface ITicketReply {
  adminId: string;
  adminName: string;
  reply: string;
  repliedAt: Date;
}

export interface ISupportTicket extends Document {
  userId: string;
  userName: string;
  subject: string;
  message: string;
  status: "open" | "replied" | "closed";
  adminReply?: string;
  repliedAt?: Date;
  replies: ITicketReply[];
  createdAt: Date;
  updatedAt: Date;
}

const TicketReplySchema = new Schema<ITicketReply>(
  {
    adminId: { type: String, required: true },
    adminName: { type: String, required: true },
    reply: { type: String, required: true },
    repliedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const SupportTicketSchema = new Schema<ISupportTicket>(
  {
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    subject: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    status: { type: String, enum: ["open", "replied", "closed"], default: "open" },
    adminReply: { type: String },
    repliedAt: { type: Date },
    replies: { type: [TicketReplySchema], default: [] },
  },
  { timestamps: true }
);

SupportTicketSchema.index({ userId: 1 });
SupportTicketSchema.index({ status: 1 });

export const SupportTicket: Model<ISupportTicket> =
  mongoose.models.SupportTicket || mongoose.model<ISupportTicket>("SupportTicket", SupportTicketSchema);
