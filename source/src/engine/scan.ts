import { analyzeMultiFrame } from "./analyzer";
import { analyse } from "./engines";
import { aggregateToH2, aggregateToWeekly, splitClosed, TIMEFRAME_SECONDS } from "./marketData";
import { DEFAULT_TOLERANCE_ATR, scanPdfPatterns, type PdfScan } from "./pdf/scan";
import type { Analysis, Candle, DataSourceKind, EngineSettings, ScanAnalysis, Timeframe } from "./types";

export interface Profile {
  id: string;
  label: string;
  macro: Timeframe;
  setup: Timeframe;
  entry: Timeframe;
}

/** Exact original 4 profiles preserved in original order (intra2 is default), plus H4+2H/Master support. */
export const PROFILES: Profile[] = [
  { id: "scalp", label: "Scalping: H1, M15, M1", macro: "H1", setup: "M15", entry: "M1" },
  { id: "intra2", label: "Intraday: H4, H1, M5", macro: "H4", setup: "H1", entry: "M5" },
  { id: "intra1", label: "Intraday: D1, H4, M15", macro: "D1", setup: "H4", entry: "M15" },
  { id: "swing", label: "Swing: W1, D1, H1", macro: "W1", setup: "D1", entry: "H1" },
];

export const profile = (id: string): Profile => PROFILES.find((p) => p.id === id) ?? PROFILES[1];

export function framesFor(p: Profile): Timeframe[] {
  const base: Timeframe[] = [p.macro === "W1" ? "D1" : p.macro, p.setup, p.entry, "D1"];
  if (p.id === "intra2" || p.id === "intra1") {
    base.push("H4", "H1", "M15");
  }
  return [...new Set(base)];
}

export interface Scan {
  /** Preserved & debugged original 6-engine Analysis */
  a: Analysis;
  /** Updated Pages 1–154 Ground-Truth Registry Analysis (APA, TL 1-2-3, H4+2H, LKZ, CRT, Fibo, Master) */
  registry: ScanAnalysis;
  /** Drawings from the MSNR guide recognised on the viewed timeframe, with their chart annotations */
  pdf: PdfScan;
  closed: Candle[];
  forming?: Candle;
  price: number;
  stale: boolean;
}

/** The one place where raw candles become a decision. LiveScanner, Replay, API, and watch-only Robot call it. */
export function scanFrames(
  frames: Partial<Record<Timeframe, Candle[]>>,
  p: Profile,
  symbol: string,
  atMs: number,
  options?: {
    viewedTimeframe?: Timeframe;
    dataSource?: DataSourceKind;
    settings?: Partial<EngineSettings>;
    /** tolerance for the PDF drawings' ≈ / on-line checks, in ATR; null keeps them UNKNOWN */
    pdfToleranceAtr?: number | null;
  },
): Scan | null {
  const nowSec = atMs / 1000;
  const closedFrames: Partial<Record<Timeframe, Candle[]>> = {};
  const formingFrames: Partial<Record<Timeframe, Candle>> = {};

  for (const tf of Object.keys(frames) as Timeframe[]) {
    const arr = frames[tf];
    if (!arr || !arr.length) continue;
    const sp = splitClosed(arr, tf, nowSec);
    closedFrames[tf] = sp.closed;
    if (sp.forming) formingFrames[tf] = sp.forming;
  }

  const small = frames[p.entry] ?? frames[p.setup];
  const setupRaw = frames[p.setup];
  const dailyClosed = closedFrames.D1;
  if (!setupRaw?.length || !small?.length) return null;

  if (!closedFrames.W1 && dailyClosed?.length) {
    const wk = aggregateToWeekly(dailyClosed, nowSec);
    closedFrames.W1 = wk.closed;
    if (wk.forming) formingFrames.W1 = wk.forming;
  }
  if (!closedFrames.H2 && closedFrames.H1?.length) {
    const h2 = aggregateToH2(closedFrames.H1, nowSec);
    closedFrames.H2 = h2.closed;
    if (h2.forming) formingFrames.H2 = h2.forming;
  }

  const viewedTf = options?.viewedTimeframe ?? p.setup;
  const sClosed = closedFrames[viewedTf];
  if (!sClosed || sClosed.length < 40) return null;

  const macro =
    p.macro === "W1"
      ? (closedFrames.W1 ?? []).slice(0, -1).length >= 30
        ? (closedFrames.W1 as Candle[])
        : closedFrames[p.macro]
      : closedFrames[p.macro];

  const last = small[small.length - 1];
  const price = last.c;

  const a = analyse({
    setup: sClosed,
    forming: formingFrames[viewedTf],
    macro,
    entry: closedFrames[p.entry],
    daily: dailyClosed,
    price,
    now: new Date(atMs),
    symbol,
  });

  const registry = analyzeMultiFrame({
    symbol,
    frames: closedFrames,
    forming: formingFrames,
    viewedTimeframe: viewedTf,
    executionTimeframe: p.entry,
    now: new Date(atMs),
    dataSource: options?.dataSource ?? "LIVE_FEED",
    settings: options?.settings,
  });

  const pdf = scanPdfPatterns(sClosed, {
    timeframe: viewedTf,
    toleranceAtr: options?.pdfToleranceAtr === undefined ? DEFAULT_TOLERANCE_ATR : options.pdfToleranceAtr,
    forming: formingFrames[viewedTf],
  });

  const stale =
    last.t !== undefined
      ? nowSec - (last.t + TIMEFRAME_SECONDS[p.entry]) > Math.max(1800, TIMEFRAME_SECONDS[p.entry])
      : false;

  return {
    a,
    registry,
    pdf,
    closed: sClosed,
    forming: formingFrames[viewedTf],
    price,
    stale,
  };
}
