import { z } from "zod";
import { parseThbToSatang } from "@/lib/money";

export const PRODUCT_STATUSES = ["draft", "active", "archived", "sold_out"] as const;
export const CATEGORY_SLUGS = ["tops", "outerwear", "bottoms", "accessories"] as const;

export const productFormSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(96)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens only"),
  title_th: z.string().trim().min(1, "Thai title is required").max(160),
  title_en: z.string().trim().min(1, "English title is required").max(160),
  description_th: z.string().trim().min(1, "Thai description is required").max(4000),
  description_en: z.string().trim().min(1, "English description is required").max(4000),
  category_slug: z.enum(CATEGORY_SLUGS),
  collection_slug: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9-]+$/),
  size_guide_th: z.string().trim().max(2000).default(""),
  size_guide_en: z.string().trim().max(2000).default(""),
  seo_title_th: z.string().trim().max(120).default(""),
  seo_title_en: z.string().trim().max(120).default(""),
  seo_desc_th: z.string().trim().max(260).default(""),
  seo_desc_en: z.string().trim().max(260).default(""),
  status: z.enum(PRODUCT_STATUSES),
});

export const variantFormSchema = z
  .object({
    sku: z
      .string()
      .trim()
      .toUpperCase()
      .min(2)
      .max(64)
      .regex(/^[A-Z0-9-]+$/, "SKU must use uppercase letters, numbers, and hyphens"),
    color_th: z.string().trim().min(1).max(64),
    color_en: z.string().trim().min(1).max(64),
    size: z.string().trim().min(1).max(24),
    price_thb: z.string().trim().min(1),
    compare_at_thb: z.string().trim().optional().default(""),
    ready_stock_qty: z.coerce.number().int().min(0).max(100000),
    preorder_enabled: z.boolean(),
    preorder_cap_qty: z
      .union([z.literal(""), z.coerce.number().int().min(0).max(100000)])
      .transform((v) => (v === "" ? null : v)),
    preorder_eta_th: z.string().trim().max(160).default(""),
    preorder_eta_en: z.string().trim().max(160).default(""),
    preorder_terms_th: z.string().trim().max(1000).default(""),
    preorder_terms_en: z.string().trim().max(1000).default(""),
    is_active: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    let priceSatang: number;
    try {
      priceSatang = parseThbToSatang(data.price_thb);
    } catch (err) {
      ctx.addIssue({
        code: "custom",
        path: ["price_thb"],
        message: err instanceof Error ? err.message : "Invalid price",
      });
      return;
    }

    if (data.compare_at_thb) {
      try {
        const compareSatang = parseThbToSatang(data.compare_at_thb);
        if (compareSatang < priceSatang) {
          ctx.addIssue({
            code: "custom",
            path: ["compare_at_thb"],
            message: "Compare-at price must be greater than or equal to selling price",
          });
        }
      } catch {
        ctx.addIssue({
          code: "custom",
          path: ["compare_at_thb"],
          message: "Invalid compare-at price",
        });
      }
    }

    if (data.preorder_enabled && (!data.preorder_eta_th || !data.preorder_eta_en)) {
      ctx.addIssue({
        code: "custom",
        path: ["preorder_eta_en"],
        message: "Pre-order items must specify an estimated dispatch window in both TH and EN",
      });
    }
  });

export const variantQuickUpdateSchema = z
  .object({
    variant_id: z.string().trim().min(1),
    product_id: z.string().trim().min(1),
    price_thb: z.string().trim().min(1),
    ready_stock_qty: z.coerce.number().int().min(0).max(100000),
    preorder_enabled: z.boolean(),
    preorder_cap_qty: z
      .union([z.literal(""), z.coerce.number().int().min(0).max(100000)])
      .transform((v) => (v === "" ? null : v)),
    preorder_eta_th: z.string().trim().max(160).default(""),
    preorder_eta_en: z.string().trim().max(160).default(""),
    is_active: z.boolean(),
  })
  .superRefine((data, ctx) => {
    try {
      parseThbToSatang(data.price_thb);
    } catch (err) {
      ctx.addIssue({
        code: "custom",
        path: ["price_thb"],
        message: err instanceof Error ? err.message : "Invalid THB price",
      });
    }
    if (data.preorder_enabled && (!data.preorder_eta_th || !data.preorder_eta_en)) {
      ctx.addIssue({
        code: "custom",
        path: ["preorder_eta_en"],
        message: "Pre-order requires estimated dispatch window in both TH and EN",
      });
    }
  });

export const adminSetupSchema = z.object({
  email: z.string().trim().toLowerCase().email("Valid email address required"),
  display_name: z.string().trim().min(2).max(100),
  password: z
    .string()
    .min(12, "Password must be at least 12 characters")
    .max(128)
    .regex(/[A-Z]/, "Must include an uppercase letter")
    .regex(/[a-z]/, "Must include a lowercase letter")
    .regex(/[0-9]/, "Must include a number"),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(128),
});
