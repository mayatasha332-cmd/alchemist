import type { Candle } from "./types";

export type SupportedTimezone = "UTC" | "Europe/London" | "America/New_York" | "Africa/Lagos";

export interface LocalTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  dayKey: string; // YYYY-MM-DD in target timezone
  minutesOfDay: number;
  isoFormatted: string;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function getFormatter(timeZone: SupportedTimezone): Intl.DateTimeFormat {
  let fmt = formatters.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    formatters.set(timeZone, fmt);
  }
  return fmt;
}

/** DST-aware conversion from UTC epoch seconds to local IANA timezone calendar & clock parts. */
export function getLocalParts(epochSec: number, timeZone: SupportedTimezone): LocalTimeParts {
  const parts = getFormatter(timeZone).formatToParts(new Date(epochSec * 1000));
  const v = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  const year = v("year");
  const month = v("month");
  const day = v("day");
  const hour = v("hour");
  const minute = v("minute");
  const second = v("second");
  const dayKey = `${year}-${pad(month)}-${pad(day)}`;
  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    dayKey,
    minutesOfDay: hour * 60 + minute,
    isoFormatted: `${dayKey} ${pad(hour)}:${pad(minute)}`,
  };
}

/** Strategy 4 (pp. 65, 86): London Killzone is 08:00-10:00 Europe/London (handles GMT/BST DST automatically). */
export function isLondonKillzone(epochSec: number): boolean {
  const { minutesOfDay } = getLocalParts(epochSec, "Europe/London");
  return minutesOfDay >= 8 * 60 && minutesOfDay < 10 * 60;
}

/** Strategy 4 (pp. 64-65): Asian session consolidation window (00:00-06:00 Europe/London) before London Killzone. */
export function isAsianSessionLondon(epochSec: number): boolean {
  const { minutesOfDay } = getLocalParts(epochSec, "Europe/London");
  return minutesOfDay >= 0 && minutesOfDay < 6 * 60;
}

export interface AsianRange {
  dayKey: string;
  high: number;
  low: number;
  startIndex: number;
  endIndex: number;
  candleCount: number;
}

/** Extracts the Asian session High/Low range for the London day of `evalEpochSec` (or latest complete Asian window). */
export function extractAsianRange(candles: Candle[], evalEpochSec: number): AsianRange | null {
  const targetDay = getLocalParts(evalEpochSec, "Europe/London").dayKey;
  let high = -Infinity;
  let low = Infinity;
  let startIndex = -1;
  let endIndex = -1;
  let count = 0;
  for (let i = 0; i < candles.length; i++) {
    const t = candles[i].t;
    if (t === undefined) continue;
    const lp = getLocalParts(t, "Europe/London");
    if (lp.dayKey === targetDay && lp.minutesOfDay >= 0 && lp.minutesOfDay < 6 * 60) {
      if (startIndex < 0) startIndex = i;
      endIndex = i;
      high = Math.max(high, candles[i].h);
      low = Math.min(low, candles[i].l);
      count++;
    }
  }
  if (count >= 3 && Number.isFinite(high) && Number.isFinite(low)) {
    return { dayKey: targetDay, high, low, startIndex, endIndex, candleCount: count };
  }
  return null;
}

/** ICT / New York wall-clock Killzones (America/New_York, DST-aware). */
export function nyKillzone(epochSec: number): "LONDON_OPEN" | "NY_AM_KILLZONE" | "NY_PM_KILLZONE" | "OUT_OF_SESSION" {
  const { minutesOfDay } = getLocalParts(epochSec, "America/New_York");
  if (minutesOfDay >= 120 && minutesOfDay < 300) return "LONDON_OPEN"; // 02:00-05:00 NY
  if (minutesOfDay >= 420 && minutesOfDay < 600) return "NY_AM_KILLZONE"; // 07:00-10:00 NY
  if (minutesOfDay >= 810 && minutesOfDay < 960) return "NY_PM_KILLZONE"; // 13:30-16:00 NY
  return "OUT_OF_SESSION";
}

/**
 * Quarterly Theory 90-minute cycles (pp. 69-70).
 * Note from registry: "reference timezone of the notes, not reliably stated".
 * We compute the 90-minute band label cleanly in the chosen reference timezone.
 */
export function quarterlyWindow(epochSec: number, tz: SupportedTimezone = "America/New_York"): {
  session: "ASIA" | "LONDON" | "NY_AM" | "NY_PM";
  quarter: "Q1 (A)" | "Q2 (M)" | "Q3 (D)" | "Q4 (X)";
  bandLabel: string;
} {
  const { minutesOfDay } = getLocalParts(epochSec, tz);
  const blockIdx = Math.floor(minutesOfDay / 90); // 0..15
  const quarters = ["Q1 (A)", "Q2 (M)", "Q3 (D)", "Q4 (X)"] as const;
  const quarter = quarters[blockIdx % 4];
  const session =
    blockIdx < 4 ? "ASIA" : blockIdx < 8 ? "LONDON" : blockIdx < 12 ? "NY_AM" : "NY_PM";
  const startM = blockIdx * 90;
  const endM = startM + 90;
  const fmt = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  return { session, quarter, bandLabel: `${session} ${quarter} (${fmt(startM)}-${fmt(endM)} ${tz})` };
}
