import { z } from "zod";
import { parseThbToSatang } from "@/lib/money";

export const cartItemInputSchema = z.object({
  variantId: z.string().trim().min(1).max(64),
  quantity: z.coerce.number().int().min(1).max(20),
});

export const cartQuoteSchema = z.object({
  items: z.array(cartItemInputSchema).min(1).max(30),
});

export const guestCheckoutSchema = z.object({
  idempotencyKey: z
    .string()
    .trim()
    .min(12, "Missing idempotency key")
    .max(128)
    .regex(/^[A-Za-z0-9_-]+$/),
  locale: z.enum(["th", "en"]),
  items: z.array(cartItemInputSchema).min(1, "Cart cannot be empty").max(30),
  customer_name: z.string().trim().min(2, "Full name is required").max(120),
  customer_phone: z
    .string()
    .trim()
    .min(8, "Valid phone number is required")
    .max(24)
    .regex(/^[0-9+\-\s()]+$/, "Invalid phone characters"),
  customer_email: z
    .union([z.literal(""), z.string().trim().email("Invalid email address").max(160)])
    .optional()
    .default(""),
  shipping_address_line: z.string().trim().min(4, "Shipping address is required").max(300),
  subdistrict: z.string().trim().min(1, "Subdistrict is required").max(100),
  district: z.string().trim().min(1, "District is required").max(100),
  province: z.string().trim().min(1, "Province is required").max(100),
  postal_code: z
    .string()
    .trim()
    .regex(/^[0-9]{5}$/, "Thai postal code must be 5 digits"),
  delivery_note: z.string().trim().max(400).optional().default(""),
  order_note: z.string().trim().max(400).optional().default(""),
  accepted_policies: z.literal(true, {
    error: "Please accept the store, pre-order, and privacy policies before confirming.",
  }),
});

export const orderLookupSchema = z.object({
  order_ref: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^SW-[A-F0-9]{8}$/, "Invalid order reference format (expected SW-XXXXXXXX)"),
  token: z
    .string()
    .trim()
    .min(32, "Invalid access token")
    .max(128)
    .regex(/^[a-f0-9]+$/i, "Invalid access token format"),
});

export const shippingSettingsSchema = z
  .object({
    shipping_flat_rate_thb: z.string().trim().min(1),
  })
  .superRefine((data, ctx) => {
    const cleaned = data.shipping_flat_rate_thb.replace(/,/g, "");
    if (cleaned === "0" || cleaned === "0.0" || cleaned === "0.00") return;
    try {
      parseThbToSatang(cleaned);
    } catch {
      ctx.addIssue({
        code: "custom",
        path: ["shipping_flat_rate_thb"],
        message: "Enter 0 or a valid THB amount (up to 2 decimals)",
      });
    }
  });

export function parseShippingThbToSatang(input: string): number {
  const cleaned = input.trim().replace(/,/g, "");
  if (cleaned === "0" || cleaned === "0.0" || cleaned === "0.00") return 0;
  return parseThbToSatang(cleaned);
}
