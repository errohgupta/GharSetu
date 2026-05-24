import { z } from 'zod';

export const listingSchema = z.object({
  title: z.string().min(1, "Title is required").max(200).trim(),
  description: z.string().min(1, "Description is required").max(5000).trim(),
  price: z.number().min(0).max(100_000_000_000),
  priceType: z.enum(["fixed", "negotiable", "monthly", "yearly"]).default("fixed"),
  listingType: z.enum(["sell", "rent", "hire", "free", "wanted"]).default("sell"),
  category: z.string().min(1, "Category is required"),
  categorySlug: z.string().min(1, "Category slug is required"),
  subcategory: z.string().optional(),
  images: z.array(z.string()).max(10).default([]),
  location: z.object({
    city: z.string().min(1, "City is required"),
    area: z.string().min(1, "Area is required"),
    pincode: z.string().min(1, "Pincode is required"),
  }),
  specs: z.record(z.string(), z.string()).optional(),
  isFeatured: z.boolean().optional(),
});

export const messageSchema = z.object({
  text: z.string().max(2000).trim().default(""),
  type: z.enum(["text", "image"]).default("text"),
  image: z.string().max(8 * 1024 * 1024).optional(),
});

export const supportTicketSchema = z.object({
  subject: z.string().min(1, "Subject is required").max(200).trim(),
  message: z.string().min(1, "Message is required").max(5000).trim(),
});

export const reportSchema = z.object({
  reason: z.string().min(1, "Reason is required").max(500).trim(),
  details: z.string().max(2000).trim().optional(),
});

export const userUpdateSchema = z.object({
  name: z.string().min(1).max(100).trim().optional(),
  phone: z.string().max(20).optional(),
  language: z.enum(["en", "hi"]).optional(),
  avatar: z.string().optional(),
});
