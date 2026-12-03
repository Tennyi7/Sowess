/**
 * Deterministic Asia/Bangkok (UTC+7, no DST) time helpers.
 * Safe and identical across Windows, Linux, and Cloudflare Workers.
 */
const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;

export type OverviewRangeMode = "all" | "year" | "month" | "day";

export function formatBangkokDateTime(isoUtc: string): string {
  const ms = Date.parse(isoUtc);
  if (!Number.isFinite(ms)) return isoUtc;
  const bkk = new Date(ms + BANGKOK_OFFSET_MS);
  const y = bkk.getUTCFullYear();
  const m = String(bkk.getUTCMonth() + 1).padStart(2, "0");
  const d = String(bkk.getUTCDate()).padStart(2, "0");
  const hh = String(bkk.getUTCHours()).padStart(2, "0");
  const mm = String(bkk.getUTCMinutes()).padStart(2, "0");
  const ss = String(bkk.getUTCSeconds()).padStart(2, "0");
  return `${y}-${m}-${d} ${hh}:${mm}:${ss} (ICT)`;
}

export function getBangkokTodayParts(now: Date = new Date()): {
  year: string;
  month: string; // YYYY-MM
  day: string; // YYYY-MM-DD
} {
  const bkk = new Date(now.getTime() + BANGKOK_OFFSET_MS);
  const y = String(bkk.getUTCFullYear());
  const m = String(bkk.getUTCMonth() + 1).padStart(2, "0");
  const d = String(bkk.getUTCDate()).padStart(2, "0");
  return {
    year: y,
    month: `${y}-${m}`,
    day: `${y}-${m}-${d}`,
  };
}

/**
 * Computes inclusive UTC ISO start (`startUtcIso`) and exclusive UTC ISO end (`endUtcIso`)
 * corresponding to a Thailand (UTC+7) day, month, or year selection.
 */
export function getBangkokRangeUtcBounds(input: {
  range: OverviewRangeMode;
  year?: string;
  month?: string;
  day?: string;
}): { startUtcIso: string | null; endUtcIso: string | null; labelTh: string; labelEn: string } {
  if (input.range === "all") {
    return {
      startUtcIso: null,
      endUtcIso: null,
      labelTh: "ทั้งหมด",
      labelEn: "All Time",
    };
  }

  if (input.range === "year" && input.year && /^\d{4}$/.test(input.year)) {
    const y = Number.parseInt(input.year, 10);
    const startMs = Date.UTC(y, 0, 1, 0, 0, 0) - BANGKOK_OFFSET_MS;
    const endMs = Date.UTC(y + 1, 0, 1, 0, 0, 0) - BANGKOK_OFFSET_MS;
    return {
      startUtcIso: new Date(startMs).toISOString(),
      endUtcIso: new Date(endMs).toISOString(),
      labelTh: `ปี ${y} (เวลาไทย)`,
      labelEn: `Year ${y} (UTC+7)`,
    };
  }

  if (input.range === "month" && input.month && /^\d{4}-\d{2}$/.test(input.month)) {
    const [yStr, mStr] = input.month.split("-");
    const y = Number.parseInt(yStr, 10);
    const m = Number.parseInt(mStr, 10); // 1..12
    if (m >= 1 && m <= 12) {
      const startMs = Date.UTC(y, m - 1, 1, 0, 0, 0) - BANGKOK_OFFSET_MS;
      const endMs = Date.UTC(y, m, 1, 0, 0, 0) - BANGKOK_OFFSET_MS;
      return {
        startUtcIso: new Date(startMs).toISOString(),
        endUtcIso: new Date(endMs).toISOString(),
        labelTh: `เดือน ${input.month} (เวลาไทย)`,
        labelEn: `Month ${input.month} (UTC+7)`,
      };
    }
  }

  if (input.range === "day" && input.day && /^\d{4}-\d{2}-\d{2}$/.test(input.day)) {
    const [yStr, mStr, dStr] = input.day.split("-");
    const y = Number.parseInt(yStr, 10);
    const m = Number.parseInt(mStr, 10);
    const d = Number.parseInt(dStr, 10);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      const startMs = Date.UTC(y, m - 1, d, 0, 0, 0) - BANGKOK_OFFSET_MS;
      const endMs = startMs + 24 * 60 * 60 * 1000;
      return {
        startUtcIso: new Date(startMs).toISOString(),
        endUtcIso: new Date(endMs).toISOString(),
        labelTh: `วันที่ ${input.day} (เวลาไทย)`,
        labelEn: `Day ${input.day} (UTC+7)`,
      };
    }
  }

  return {
    startUtcIso: null,
    endUtcIso: null,
    labelTh: "ทั้งหมด",
    labelEn: "All Time",
  };
}
