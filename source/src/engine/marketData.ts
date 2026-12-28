import type { Candle, DataIntegrityReport, Timeframe } from "./types";

export const TIMEFRAME_SECONDS: Record<Timeframe, number> = {
  M1: 60,
  M5: 300,
  M15: 900,
  M30: 1800,
  H1: 3600,
  H2: 7200,
  H4: 14400,
  H8: 28800,
  H12: 43200,
  D1: 86400,
  W1: 604800,
};

/**
 * Validates candle data integrity without inventing or filling missing candles.
 * Detects: non-finite prices, invalid OHLC relationships, duplicates, out-of-order rows,
 * missing gaps, and stale timestamps.
 */
export function validateCandles(
  candles: Candle[],
  timeframe: Timeframe,
  evalEpochSec?: number,
  weekendClosed = true,
): DataIntegrityReport {
  const frameSec = TIMEFRAME_SECONDS[timeframe];
  const fatalErrors: string[] = [];
  const warnings: string[] = [];
  let missingGaps = 0;
  let duplicateTimestamps = 0;
  let outOfOrderCount = 0;
  let invalidOhlcCount = 0;
  let prevT: number | null = null;

  for (let i = 0; i < candles.length; i++) {
    const k = candles[i];
    const okNums = Number.isFinite(k.o) && Number.isFinite(k.h) && Number.isFinite(k.l) && Number.isFinite(k.c);
    if (!okNums || k.l <= 0 || k.h < k.l || k.h < Math.max(k.o, k.c) || k.l > Math.min(k.o, k.c)) {
      invalidOhlcCount++;
      if (fatalErrors.length < 5) fatalErrors.push(`Candle ${i} has invalid OHLC values.`);
    }
    if (k.t !== undefined) {
      if (!Number.isFinite(k.t)) {
        if (fatalErrors.length < 5) fatalErrors.push(`Candle ${i} has non-numeric timestamp.`);
      } else if (prevT !== null) {
        if (k.t === prevT) {
          duplicateTimestamps++;
          if (fatalErrors.length < 5) fatalErrors.push(`Duplicate candle timestamp ${k.t} at index ${i}.`);
        } else if (k.t < prevT) {
          outOfOrderCount++;
          if (fatalErrors.length < 5) fatalErrors.push(`Out-of-order candle timestamp at index ${i}.`);
        } else if (k.t - prevT > frameSec * 1.5) {
          // Weekend market closures (~48h) are expected for FX/Metals/Indices, not gaps during active trading.
          const isWeekendGap = weekendClosed && timeframe !== "W1" && k.t - prevT <= 55 * 3600 && new Date(prevT * 1000).getUTCDay() >= 5;
          if (!isWeekendGap) missingGaps++;
        }
      }
      prevT = k.t;
    }
  }

  if (missingGaps > 0) {
    warnings.push(`${missingGaps} gap(s) larger than one ${timeframe} bar detected. Never filled synthetically.`);
  }

  let stale = false;
  let staleReason: string | null = null;
  if (evalEpochSec !== undefined && candles.length > 0 && candles[candles.length - 1].t !== undefined) {
    const lastClose = (candles[candles.length - 1].t as number) + frameSec;
    const lag = evalEpochSec - lastClose;
    const threshold = Math.max(3600, frameSec * 2);
    if (lag > threshold) {
      stale = true;
      staleReason = `Last closed ${timeframe} bar ended ${Math.round(lag / 60)}m ago (market closed or stale feed).`;
    }
  }

  return {
    clean: fatalErrors.length === 0,
    timeframeChecked: timeframe,
    candleCount: candles.length,
    fatalErrors,
    warnings,
    missingGaps,
    duplicateTimestamps,
    outOfOrderCount,
    invalidOhlcCount,
    stale,
    staleReason,
  };
}

/** Zero look-ahead: splits a candle array into closed bars and the currently forming bar (if any). */
export function splitClosed(c: Candle[], frame: Timeframe, nowEpochSec: number): { closed: Candle[]; forming?: Candle } {
  if (!c.length) return { closed: [] };
  const sec = TIMEFRAME_SECONDS[frame];
  const last = c[c.length - 1];
  if (last.t !== undefined && last.t + sec > nowEpochSec) {
    return { closed: c.slice(0, -1), forming: last };
  }
  return { closed: c };
}

/** Causal H1 -> H2 aggregation aligned to 2-hour UTC buckets (7200s). */
export function aggregateToH2(h1: Candle[], nowEpochSec?: number): { closed: Candle[]; forming?: Candle } {
  const out: Candle[] = [];
  let bucket = NaN;
  for (const k of h1) {
    if (k.t === undefined) continue;
    const b = Math.floor(k.t / 7200) * 7200;
    const last = out[out.length - 1];
    if (last && b === bucket) {
      last.h = Math.max(last.h, k.h);
      last.l = Math.min(last.l, k.l);
      last.c = k.c;
      if (k.v !== undefined) last.v = (last.v ?? 0) + k.v;
    } else {
      out.push({ o: k.o, h: k.h, l: k.l, c: k.c, t: b, v: k.v });
      bucket = b;
    }
  }
  if (nowEpochSec !== undefined && out.length) {
    const last = out[out.length - 1];
    if (last.t !== undefined && last.t + 7200 > nowEpochSec) {
      return { closed: out.slice(0, -1), forming: last };
    }
  }
  return { closed: out };
}

/** Causal D1 -> W1 aggregation aligned to Monday UTC weeks. */
export function aggregateToWeekly(d1: Candle[], nowEpochSec?: number): { closed: Candle[]; forming?: Candle } {
  const out: Candle[] = [];
  let key = NaN;
  for (const k of d1) {
    if (k.t === undefined) continue;
    const w = Math.floor((k.t / 86400 + 4) / 7);
    const weekStart = (w * 7 - 4) * 86400;
    const last = out[out.length - 1];
    if (last && w === key) {
      last.h = Math.max(last.h, k.h);
      last.l = Math.min(last.l, k.l);
      last.c = k.c;
      if (k.v !== undefined) last.v = (last.v ?? 0) + k.v;
    } else {
      out.push({ o: k.o, h: k.h, l: k.l, c: k.c, t: weekStart, v: k.v });
      key = w;
    }
  }
  if (nowEpochSec !== undefined && out.length) {
    const last = out[out.length - 1];
    if (last.t !== undefined && last.t + 604800 > nowEpochSec) {
      return { closed: out.slice(0, -1), forming: last };
    }
  }
  return { closed: out };
}

/** Parses uploaded CSV or JSON candle histories (TradingView / MetaTrader / ISO or Unix timestamps). */
export function parseCandleUpload(rawText: string): Candle[] {
  const trimmed = rawText.trim();
  if (!trimmed) throw new Error("Uploaded data is empty.");
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    const parsed = JSON.parse(trimmed) as unknown;
    const rows = Array.isArray(parsed)
      ? parsed
      : (parsed as { candles?: unknown[] }).candles ?? [];
    if (!Array.isArray(rows) || !rows.length) throw new Error("JSON must be an array of candles or { candles: [...] }.");
    return rows.map((r: unknown, idx: number) => {
      const x = r as Record<string, unknown>;
      const tRaw = x.t ?? x.time ?? x.timestamp ?? x.epoch;
      const t =
        typeof tRaw === "number"
          ? tRaw > 1e12
            ? Math.floor(tRaw / 1000)
            : tRaw
          : typeof tRaw === "string"
            ? Math.floor(Date.parse(tRaw) / 1000)
            : undefined;
      const o = Number(x.o ?? x.open);
      const h = Number(x.h ?? x.high);
      const l = Number(x.l ?? x.low);
      const c = Number(x.c ?? x.close);
      if (![o, h, l, c].every(Number.isFinite)) throw new Error(`Invalid OHLC at JSON row ${idx}.`);
      return { o, h, l, c, ...(t !== undefined && Number.isFinite(t) ? { t } : {}) };
    });
  }
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) throw new Error("CSV needs a header or at least two OHLC rows.");
  const firstCols = lines[0].split(/[,;\t]/).map((s) => s.trim().toLowerCase());
  const hasHeader = firstCols.some((c) => ["open", "high", "low", "close", "time", "date", "timestamp"].includes(c));
  const start = hasHeader ? 1 : 0;
  const col = (name: string[], fallback: number) => {
    if (!hasHeader) return fallback;
    const idx = firstCols.findIndex((c) => name.includes(c));
    return idx >= 0 ? idx : fallback;
  };
  const iT = col(["time", "timestamp", "date", "epoch", "t"], 0);
  const iO = col(["open", "o"], 1);
  const iH = col(["high", "h"], 2);
  const iL = col(["low", "l"], 3);
  const iC = col(["close", "c"], 4);
  const out: Candle[] = [];
  for (let r = start; r < lines.length; r++) {
    const parts = lines[r].split(/[,;\t]/).map((s) => s.trim());
    if (parts.length < 5) continue;
    const tStr = parts[iT];
    const tNum = Number(tStr);
    const t = Number.isFinite(tNum)
      ? tNum > 1e12
        ? Math.floor(tNum / 1000)
        : tNum
      : Math.floor(Date.parse(tStr) / 1000);
    const o = Number(parts[iO]);
    const h = Number(parts[iH]);
    const l = Number(parts[iL]);
    const c = Number(parts[iC]);
    if (![o, h, l, c].every(Number.isFinite)) throw new Error(`Invalid OHLC on CSV line ${r + 1}.`);
    out.push({ o, h, l, c, ...(Number.isFinite(t) ? { t } : {}) });
  }
  if (!out.length) throw new Error("No valid OHLC rows found in CSV.");
  return out;
}
