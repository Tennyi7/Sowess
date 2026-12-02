export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"] as const;
export type AllowedImageMime = (typeof ALLOWED_IMAGE_MIMES)[number];

export type ImageValidationResult =
  | { ok: true; mime: AllowedImageMime; extension: "jpg" | "png" | "webp"; sizeBytes: number }
  | { ok: false; code: "EMPTY_FILE" | "FILE_TOO_LARGE" | "DISALLOWED_MIME" | "MAGIC_BYTES_MISMATCH"; message: string };

/**
 * Validates raster image uploads using BOTH declared MIME allowlist and actual binary magic bytes.
 * Explicitly rejects SVG, HTML, scripts, PDFs, spoofed MIME headers, and oversized payloads.
 */
export function validateRasterImageUpload(
  bytes: Uint8Array,
  declaredMime: string
): ImageValidationResult {
  if (bytes.byteLength === 0) {
    return { ok: false, code: "EMPTY_FILE", message: "Uploaded file is empty." };
  }
  if (bytes.byteLength > MAX_IMAGE_UPLOAD_BYTES) {
    return {
      ok: false,
      code: "FILE_TOO_LARGE",
      message: "File exceeds the maximum allowed size of 5 MB.",
    };
  }

  const normalizedMime = declaredMime.trim().toLowerCase();
  if (!ALLOWED_IMAGE_MIMES.includes(normalizedMime as AllowedImageMime)) {
    return {
      ok: false,
      code: "DISALLOWED_MIME",
      message: "Only JPEG, PNG, and WebP images are permitted.",
    };
  }

  // JPEG: FF D8 FF
  const isJpeg = bytes.byteLength >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  const isPng =
    bytes.byteLength >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a;
  // WebP: RIFF....WEBP
  const isWebp =
    bytes.byteLength >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;

  if (normalizedMime === "image/jpeg" && isJpeg) {
    return { ok: true, mime: "image/jpeg", extension: "jpg", sizeBytes: bytes.byteLength };
  }
  if (normalizedMime === "image/png" && isPng) {
    return { ok: true, mime: "image/png", extension: "png", sizeBytes: bytes.byteLength };
  }
  if (normalizedMime === "image/webp" && isWebp) {
    return { ok: true, mime: "image/webp", extension: "webp", sizeBytes: bytes.byteLength };
  }

  return {
    ok: false,
    code: "MAGIC_BYTES_MISMATCH",
    message: "File content does not match a valid JPEG, PNG, or WebP image.",
  };
}
