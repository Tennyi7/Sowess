/**
 * Exact integer minor-unit (satang) money utilities.
 * 1.00 THB = 100 satang. Never uses floating-point arithmetic for monetary math.
 */

export function formatThb(satang: number): string {
  if (!Number.isInteger(satang) || satang < 0) {
    throw new Error(`Invalid satang amount: ${satang}`);
  }
  const baht = Math.floor(satang / 100);
  const rem = satang % 100;
  const formattedBaht = baht.toLocaleString("en-US");
  if (rem === 0) {
    return `THB ${formattedBaht}`;
  }
  return `THB ${formattedBaht}.${String(rem).padStart(2, "0")}`;
}

export function satangToThbString(satang: number): string {
  if (!Number.isInteger(satang) || satang < 0) {
    throw new Error(`Invalid satang amount: ${satang}`);
  }
  const baht = Math.floor(satang / 100);
  const rem = satang % 100;
  return rem === 0 ? String(baht) : `${baht}.${String(rem).padStart(2, "0")}`;
}

/**
 * Parses a decimal THB string (e.g. "1290", "1290.5", "1290.50") into integer satang
 * using pure string/integer math (no float rounding errors).
 */
export function parseThbToSatang(input: string): number {
  const cleaned = input.trim().replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    throw new Error("Invalid THB price format. Use digits with up to 2 decimal places.");
  }
  const [bahtStr, satangStr = ""] = cleaned.split(".");
  const baht = Number.parseInt(bahtStr, 10);
  const satang = Number.parseInt(satangStr.padEnd(2, "0"), 10);
  const total = baht * 100 + satang;
  if (!Number.isSafeInteger(total) || total <= 0) {
    throw new Error("Price must be greater than 0 THB.");
  }
  return total;
}
