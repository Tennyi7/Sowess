import { getDb, type DbAdapter } from "@/lib/db/adapter";
import { recordAuditLog } from "@/lib/auth/admin-auth";
import { validateRasterImageUpload } from "@/lib/security/upload-validation";

export interface StorefrontSettingsConfig {
  heroEyebrowTh: string;
  heroEyebrowEn: string;
  heroTitleTh: string;
  heroTitleEn: string;
  heroSubtitleTh: string;
  heroSubtitleEn: string;
  heroPrimaryCtaLabelTh: string;
  heroPrimaryCtaLabelEn: string;
  heroPrimaryCtaHref: string;
  heroSecondaryCtaLabelTh: string;
  heroSecondaryCtaLabelEn: string;
  heroSecondaryCtaHref: string;
  heroImageUrl: string;
  heroOverlayOpacity: number;
  instagramHandle: string;
  instagramUrl: string;
  lineHandle: string;
  lineUrl: string;
  tiktokHandle: string;
  tiktokUrl: string;
  facebookHandle: string;
  facebookUrl: string;
  contactEmail: string;
}

export const MAX_HERO_IMAGE_DECODED_BYTES = 450 * 1024; // 450 KB fits cleanly inside D1 row limits at 0 THB

export const DEFAULT_STOREFRONT_SETTINGS: StorefrontSettingsConfig = {
  heroEyebrowTh: "",
  heroEyebrowEn: "",
  heroTitleTh: "",
  heroTitleEn: "",
  heroSubtitleTh: "",
  heroSubtitleEn: "",
  heroPrimaryCtaLabelTh: "",
  heroPrimaryCtaLabelEn: "",
  heroPrimaryCtaHref: "/collections/drop-01",
  heroSecondaryCtaLabelTh: "",
  heroSecondaryCtaLabelEn: "",
  heroSecondaryCtaHref: "/shop",
  heroImageUrl: "",
  heroOverlayOpacity: 55,
  instagramHandle: "@sowess.bkk",
  instagramUrl: "https://www.instagram.com/sowess.bkk/",
  lineHandle: "",
  lineUrl: "",
  tiktokHandle: "",
  tiktokUrl: "",
  facebookHandle: "",
  facebookUrl: "",
  contactEmail: "",
};

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

export function validateSafeHttpsUrl(raw: string, fieldLabel: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.length > 300) {
    throw new Error(`${fieldLabel} URL is too long (max 300 characters)`);
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`${fieldLabel} URL must start with https://`);
  }
  if (parsed.protocol !== "https:") {
    throw new Error(`${fieldLabel} URL must start with https://`);
  }
  return parsed.toString();
}

export function validateSafeInternalCtaPath(raw: string, fallback: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (
    trimmed.length > 160 ||
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    !/^\/[a-zA-Z0-9/_-]*$/.test(trimmed)
  ) {
    throw new Error("CTA link must start with a single / (e.g., /shop or /collections/drop-01)");
  }
  return trimmed;
}

function decodeBase64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function validateSafeHeroImageUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  if (trimmed.startsWith("/")) {
    if (
      trimmed.includes("..") ||
      trimmed.length > 200 ||
      !/^\/(brand|placeholders)\/[a-zA-Z0-9._/-]+$/.test(trimmed)
    ) {
      throw new Error("Hero image must be a valid JPG, PNG, or WebP image (max 450 KB)");
    }
    return trimmed;
  }

  const dataMatch = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(trimmed);
  if (!dataMatch) {
    throw new Error("Hero image must be a valid JPG, PNG, or WebP image (max 450 KB)");
  }

  const mime = dataMatch[1];
  const base64Body = dataMatch[2];
  // Quick upper bound check before decoding
  if (base64Body.length > Math.ceil((MAX_HERO_IMAGE_DECODED_BYTES * 4) / 3) + 16) {
    throw new Error("Hero image must be a valid JPG, PNG, or WebP image (max 450 KB)");
  }

  let bytes: Uint8Array;
  try {
    bytes = decodeBase64ToBytes(base64Body);
  } catch {
    throw new Error("Hero image must be a valid JPG, PNG, or WebP image (max 450 KB)");
  }

  if (bytes.byteLength === 0 || bytes.byteLength > MAX_HERO_IMAGE_DECODED_BYTES) {
    throw new Error("Hero image must be a valid JPG, PNG, or WebP image (max 450 KB)");
  }

  const raster = validateRasterImageUpload(bytes, mime);
  if (!raster.ok) {
    throw new Error("Hero image must be a valid JPG, PNG, or WebP image (max 450 KB)");
  }

  return `data:${raster.mime};base64,${base64Body}`;
}

export function validateStorefrontSettingsInput(
  input: Partial<StorefrontSettingsConfig>
): StorefrontSettingsConfig {
  const email = sanitizeString(input.contactEmail, 120);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Valid email address required");
  }

  const rawOpacity = Number(input.heroOverlayOpacity ?? DEFAULT_STOREFRONT_SETTINGS.heroOverlayOpacity);
  const heroOverlayOpacity = Number.isFinite(rawOpacity)
    ? Math.min(85, Math.max(20, Math.round(rawOpacity)))
    : DEFAULT_STOREFRONT_SETTINGS.heroOverlayOpacity;

  return {
    heroEyebrowTh: sanitizeString(input.heroEyebrowTh, 120),
    heroEyebrowEn: sanitizeString(input.heroEyebrowEn, 120),
    heroTitleTh: sanitizeString(input.heroTitleTh, 120),
    heroTitleEn: sanitizeString(input.heroTitleEn, 120),
    heroSubtitleTh: sanitizeString(input.heroSubtitleTh, 260),
    heroSubtitleEn: sanitizeString(input.heroSubtitleEn, 260),
    heroPrimaryCtaLabelTh: sanitizeString(input.heroPrimaryCtaLabelTh, 60),
    heroPrimaryCtaLabelEn: sanitizeString(input.heroPrimaryCtaLabelEn, 60),
    heroPrimaryCtaHref: validateSafeInternalCtaPath(
      sanitizeString(input.heroPrimaryCtaHref, 160),
      DEFAULT_STOREFRONT_SETTINGS.heroPrimaryCtaHref
    ),
    heroSecondaryCtaLabelTh: sanitizeString(input.heroSecondaryCtaLabelTh, 60),
    heroSecondaryCtaLabelEn: sanitizeString(input.heroSecondaryCtaLabelEn, 60),
    heroSecondaryCtaHref: validateSafeInternalCtaPath(
      sanitizeString(input.heroSecondaryCtaHref, 160),
      DEFAULT_STOREFRONT_SETTINGS.heroSecondaryCtaHref
    ),
    heroImageUrl: validateSafeHeroImageUrl(typeof input.heroImageUrl === "string" ? input.heroImageUrl : ""),
    heroOverlayOpacity,
    instagramHandle: sanitizeString(input.instagramHandle, 80),
    instagramUrl: validateSafeHttpsUrl(sanitizeString(input.instagramUrl, 300), "Instagram"),
    lineHandle: sanitizeString(input.lineHandle, 80),
    lineUrl: validateSafeHttpsUrl(sanitizeString(input.lineUrl, 300), "LINE"),
    tiktokHandle: sanitizeString(input.tiktokHandle, 80),
    tiktokUrl: validateSafeHttpsUrl(sanitizeString(input.tiktokUrl, 300), "TikTok"),
    facebookHandle: sanitizeString(input.facebookHandle, 80),
    facebookUrl: validateSafeHttpsUrl(sanitizeString(input.facebookUrl, 300), "Facebook"),
    contactEmail: email,
  };
}

export async function getStorefrontSettingsConfig(
  dbArg?: DbAdapter
): Promise<StorefrontSettingsConfig> {
  const db = dbArg ?? (await getDb());
  const row = await db.get<{ value_json: string }>(
    "SELECT value_json FROM store_settings WHERE key = 'storefront_content'"
  );
  if (!row) return { ...DEFAULT_STOREFRONT_SETTINGS };
  try {
    const parsed = JSON.parse(row.value_json) as Partial<StorefrontSettingsConfig>;
    return validateStorefrontSettingsInput({
      ...DEFAULT_STOREFRONT_SETTINGS,
      ...parsed,
    });
  } catch {
    return { ...DEFAULT_STOREFRONT_SETTINGS };
  }
}

export async function saveStorefrontSettingsAdmin(
  adminId: string,
  input: Partial<StorefrontSettingsConfig>,
  dbArg?: DbAdapter
): Promise<StorefrontSettingsConfig> {
  const db = dbArg ?? (await getDb());
  const before = await getStorefrontSettingsConfig(db);
  const next = validateStorefrontSettingsInput(input);
  const now = new Date().toISOString();

  await db.run(
    `INSERT INTO store_settings (key, value_json, updated_by_admin_id, updated_at)
     VALUES ('storefront_content', ?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET
       value_json = excluded.value_json,
       updated_by_admin_id = excluded.updated_by_admin_id,
       updated_at = excluded.updated_at`,
    [JSON.stringify(next), adminId, now]
  );

  // Strip base64 image payload from audit logs so audit_logs stays lightweight
  const summarize = (cfg: StorefrontSettingsConfig) => ({
    heroEyebrowTh: cfg.heroEyebrowTh,
    heroTitleTh: cfg.heroTitleTh,
    heroTitleEn: cfg.heroTitleEn,
    heroPrimaryCtaHref: cfg.heroPrimaryCtaHref,
    heroSecondaryCtaHref: cfg.heroSecondaryCtaHref,
    hasHeroImage: Boolean(cfg.heroImageUrl),
    heroOverlayOpacity: cfg.heroOverlayOpacity,
    instagramHandle: cfg.instagramHandle,
    instagramUrl: cfg.instagramUrl,
    lineHandle: cfg.lineHandle,
    lineUrl: cfg.lineUrl,
    tiktokHandle: cfg.tiktokHandle,
    tiktokUrl: cfg.tiktokUrl,
    facebookHandle: cfg.facebookHandle,
    facebookUrl: cfg.facebookUrl,
    contactEmail: cfg.contactEmail,
  });

  await recordAuditLog(
    {
      actorType: "admin",
      actorId: adminId,
      action: "STOREFRONT_SETTINGS_UPDATED",
      entityType: "store_settings",
      entityId: "storefront_content",
      beforeJson: JSON.stringify(summarize(before)),
      afterJson: JSON.stringify(summarize(next)),
    },
    db
  );

  return next;
}
