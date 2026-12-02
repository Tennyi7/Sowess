import { z } from "zod";

const strongPasswordSchema = z
  .string()
  .min(12, "Password must be at least 12 characters.")
  .max(128, "Password is too long.")
  .regex(/[A-Z]/, "Password must include at least one uppercase letter.")
  .regex(/[a-z]/, "Password must include at least one lowercase letter.")
  .regex(/[0-9]/, "Password must include at least one number.");

export const customerRegisterSchema = z
  .object({
    email: z.string().trim().email("Please enter a valid email address.").max(160),
    full_name: z.string().trim().min(2, "Please enter your full name.").max(120),
    phone: z
      .string()
      .trim()
      .max(25)
      .refine((v) => v === "" || /^[0-9+\-\s]{8,20}$/.test(v), {
        message: "Please enter a valid phone number.",
      })
      .default(""),
    password: strongPasswordSchema,
    confirm_password: z.string(),
    accept_pdpa: z.literal(true, {
      error: "Please confirm you have read the Privacy Policy (PDPA).",
    }),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirm_password) {
      ctx.addIssue({
        code: "custom",
        path: ["confirm_password"],
        message: "Passwords do not match.",
      });
    }
  });

export const customerLoginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").max(160),
  password: z.string().min(1, "Please enter your password.").max(128),
});

export const customerProfileSchema = z.object({
  full_name: z.string().trim().min(2, "Please enter your full name.").max(120),
  phone: z
    .string()
    .trim()
    .max(25)
    .refine((v) => v === "" || /^[0-9+\-\s]{8,20}$/.test(v), {
      message: "Please enter a valid phone number.",
    })
    .default(""),
});

export const customerAddressSchema = z.object({
  label: z.string().trim().min(1, "Address label is required.").max(40).default("Home"),
  recipient_name: z.string().trim().min(2, "Recipient name is required.").max(120),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{8,20}$/, "Please enter a valid phone number."),
  address_line: z.string().trim().min(4, "Street address is required.").max(240),
  subdistrict: z.string().trim().min(1, "Subdistrict is required.").max(100),
  district: z.string().trim().min(1, "District is required.").max(100),
  province: z.string().trim().min(1, "Province is required.").max(100),
  postal_code: z
    .string()
    .trim()
    .regex(/^\d{5}$/, "Postal code must be 5 digits."),
  is_default: z.boolean().default(false),
});

export const customerChangePasswordSchema = z
  .object({
    current_password: z.string().min(1, "Current password is required.").max(128),
    new_password: strongPasswordSchema,
    confirm_password: z.string(),
  })
  .superRefine((data, ctx) => {
    if (data.new_password !== data.confirm_password) {
      ctx.addIssue({
        code: "custom",
        path: ["confirm_password"],
        message: "New passwords do not match.",
      });
    }
  });

export const customerResetPasswordSchema = z
  .object({
    token: z
      .string()
      .trim()
      .regex(/^[a-f0-9]{64}$/i, "Invalid password reset link."),
    new_password: strongPasswordSchema,
    confirm_password: z.string(),
  })
  .superRefine((data, ctx) => {
    if (data.new_password !== data.confirm_password) {
      ctx.addIssue({
        code: "custom",
        path: ["confirm_password"],
        message: "New passwords do not match.",
      });
    }
  });

export const customerDeleteAccountSchema = z.object({
  current_password: z.string().min(1, "Please enter your current password to confirm.").max(128),
  confirm_phrase: z.literal("DELETE", {
    error: "Please type DELETE to confirm permanent account removal.",
  }),
});
