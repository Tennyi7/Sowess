import { z } from "zod";

export const paymentSettingsSchema = z.object({
  enabled: z.boolean(),
  bankName: z.string().trim().max(120).default(""),
  accountName: z.string().trim().max(160).default(""),
  accountNumber: z.string().trim().max(64).default(""),
  promptPayId: z.string().trim().max(64).default(""),
  instructionsTh: z.string().trim().max(1000).default(""),
  instructionsEn: z.string().trim().max(1000).default(""),
});

export const paymentReviewSchema = z.object({
  submissionId: z.string().trim().min(1),
  decision: z.enum(["approved", "needs_review", "rejected"]),
  reviewNote: z.string().trim().max(500).default(""),
});

export const FULFILMENT_STATUSES = [
  "unfulfilled",
  "processing",
  "partially_fulfilled",
  "shipped",
  "completed",
  "cancelled",
] as const;

export const fulfilmentUpdateSchema = z.object({
  orderId: z.string().trim().min(1),
  fulfilmentStatus: z.enum(FULFILMENT_STATUSES),
});

export const addShipmentSchema = z.object({
  orderId: z.string().trim().min(1),
  carrierName: z.string().trim().min(1, "Carrier name is required").max(80),
  trackingNumber: z
    .string()
    .trim()
    .min(3, "Tracking number is required")
    .max(80)
    .regex(/^[A-Za-z0-9\- ]+$/, "Tracking number may contain letters, numbers, spaces, and hyphens"),
  notes: z.string().trim().max(300).default(""),
  markAsShipped: z.boolean().default(true),
});
