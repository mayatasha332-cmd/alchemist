import type { Market } from "./markets";
import type {
  AnchorPoint,
  Candle,
  Direction,
  LifecycleHistory,
  LifecycleState,
  RetestRecord,
  StructuralPoint,
  Timeframe,
} from "./types";

/**
 * Shared Market Structure & Primitives Engine (Pages 5–44, 108–139).
 *
 * Every primitive is causal: a swing point at index `i` is only marked confirmed at `i + pivotRight`.
 * Level & Zone lifecycles preserve complete touch, break, flip, and retest history (Section 12).
 */

export const mirrorCandles = (c: Candle[]): Candle[] =>
  c.map((k) => ({ o: -k.o, h: -k.l, l: -k.h, c: -k.c, t: k.t, v: k.v }));

export function atrSeries(c: Candle[], period = 14): number[] {
  const out: number[] = [];
  let a = 0;
  for (let i = 0; i < c.length; i++) {
    const tr = i
      ? Math.max(c[i].h - c[i].l, Math.abs(c[i].h - c[i - 1].c), Math.abs(c[i].l - c[i - 1].c))
      : c[i].h - c[i].l;
    a = i < period ? (a * i + tr) / (i + 1) : (a * (period - 1) + tr) / period;
    out.push(a);
  }
  return out;
}

/** Pages 5-7 & 108: Line chart representation isolates Open/Close vertices, stripping wicks. */
export function lineChartVertices(c: Candle[]): { index: number; time: number | null; price: number }[] {
  return c.map((k, i) => ({ index: i, time: k.t ?? null, price: k.c }));
}

export interface RawPivot {
  type: "H" | "L";
  index: number;
  time: number | null;
  price: number;
  confirmedAt: number;
}

/**
 * Causal swing detection (Section 5 & 14):
 * Only checks indices up to `upto`, where `i + right <= upto`.
 * Never uses candles past `upto`.
 */
export function detectCausalPivots(
  c: Candle[],
  left = 5,
  right = 5,
  anchor: "wick" | "close" = "wick",
  upto = c.length - 1,
): RawPivot[] {
  const hi = c.map((k) => (anchor === "wick" ? k.h : Math.max(k.o, k.c)));
  const lo = c.map((k) => (anchor === "wick" ? k.l : Math.min(k.o, k.c)));
  const out: RawPivot[] = [];
  const limit = Math.min(upto, c.length - 1);
  for (let i = left; i + right <= limit; i++) {
    let isH = true;
    let isL = true;
    for (let j = i - left; j <= i + right; j++) {
      if (j === i) continue;
      if (j < i) {
        if (hi[j] >= hi[i]) isH = false;
        if (lo[j] <= lo[i]) isL = false;
      } else {
        if (hi[j] > hi[i]) isH = false;
        if (lo[j] < lo[i]) isL = false;
      }
    }
    if (isH) out.push({ type: "H", index: i, time: c[i].t ?? null, price: hi[i], confirmedAt: i + right });
    if (isL) out.push({ type: "L", index: i, time: c[i].t ?? null, price: lo[i], confirmedAt: i + right });
  }
  return out;
}

/** Filters alternating meaningful swings using instrument-calibrated `minMovePct`. */
export function filterStructuralSwings(pivots: RawPivot[], minMovePct: number): RawPivot[] {
  const out: RawPivot[] = [];
  for (const p of pivots) {
    const last = out[out.length - 1];
    if (!last) {
      out.push(p);
    } else if (p.type === last.type) {
      if ((p.type === "H" && p.price > last.price) || (p.type === "L" && p.price < last.price)) {
        out[out.length - 1] = p;
      }
    } else if ((Math.abs(p.price - last.price) / Math.max(1e-9, last.price)) * 100 >= minMovePct) {
      out.push(p);
    }
  }
  return out;
}

export interface StructureEvent {
  kind: "BOS" | "CHOCH" | "MSS";
  direction: Direction;
  index: number;
  time: number | null;
  brokenPrice: number;
  brokenIndex: number;
  originIndex: number;
  originPrice: number;
  idmSwept: boolean;
  idmPrice: number | null;
  idmIndex: number | null;
}

export interface MarketStructureSummary {
  swings: RawPivot[];
  labeledPoints: StructuralPoint[];
  events: StructureEvent[];
  latestBias: Direction | null;
  lastShift: StructureEvent | null;
}

/** Classifies HH/HL/LH/LL and causal BOS / CHoCH / MSS + IDM check (pp. 36-44, 122-130). */
export function analyzeMarketStructure(
  c: Candle[],
  timeframe: Timeframe,
  pivots: RawPivot[],
  minMovePct: number,
): MarketStructureSummary {
  const swings = filterStructuralSwings(pivots, minMovePct);
  const labeledPoints: StructuralPoint[] = [];
  let prevH: RawPivot | null = null;
  let prevL: RawPivot | null = null;

  for (const s of swings) {
    let role: string = s.type === "H" ? "HIGH" : "LOW";
    if (s.type === "H") {
      if (prevH) role = s.price > prevH.price ? "HH" : "LH";
      prevH = s;
    } else {
      if (prevL) role = s.price > prevL.price ? "HL" : "LL";
      prevL = s;
    }
    labeledPoints.push({
      role,
      index: s.index,
      time: s.time,
      price: s.price,
      confirmedAt: s.confirmedAt,
      timeframe,
    });
  }

  const events: StructureEvent[] = [];
  let trend: Direction | null = null;
  for (let sIdx = 2; sIdx < swings.length; sIdx++) {
    const prevSame = swings[sIdx - 2];
    const opp = swings[sIdx - 1];
    const curr = swings[sIdx];
    // Find first completed body close beyond prevSame.price after opp
    let breakIdx = -1;
    for (let k = opp.index + 1; k < c.length; k++) {
      if (prevSame.type === "H" && c[k].c > prevSame.price) {
        breakIdx = k;
        break;
      }
      if (prevSame.type === "L" && c[k].c < prevSame.price) {
        breakIdx = k;
        break;
      }
    }
    if (breakIdx < 0) continue;
    const dir: Direction = prevSame.type === "H" ? "BUY" : "SELL";
    const isReversal = trend !== null && trend !== dir;
    const kind: "BOS" | "CHOCH" | "MSS" = isReversal ? "MSS" : "BOS";

    // Check inducement (IDM): did an internal pullback between prevSame and breakIdx get swept?
    let idmSwept = false;
    let idmPrice: number | null = null;
    let idmIndex: number | null = null;
    if (dir === "BUY") {
      // An internal minor low after prevSame swept before breaking high
      for (let k = prevSame.index + 2; k < breakIdx; k++) {
        if (c[k].l < c[k - 1].l && c[k].c > c[k - 1].l) {
          idmSwept = true;
          idmPrice = c[k - 1].l;
          idmIndex = k - 1;
          break;
        }
      }
    } else {
      for (let k = prevSame.index + 2; k < breakIdx; k++) {
        if (c[k].h > c[k - 1].h && c[k].c < c[k - 1].h) {
          idmSwept = true;
          idmPrice = c[k - 1].h;
          idmIndex = k - 1;
          break;
        }
      }
    }

    if (curr.index >= opp.index) {
      events.push({
        kind,
        direction: dir,
        index: breakIdx,
        time: c[breakIdx].t ?? null,
        brokenPrice: prevSame.price,
        brokenIndex: prevSame.index,
        originIndex: opp.index,
        originPrice: opp.price,
        idmSwept,
        idmPrice,
        idmIndex,
      });
    }
    trend = dir;
  }

  const lastShift = events.length ? events[events.length - 1] : null;
  return { swings, labeledPoints, events, latestBias: trend, lastShift };
}

export interface TrackedLevel {
  id: string;
  kind: "MSNR_A" | "MSNR_V" | "CLASSIC_A" | "CLASSIC_V" | "OCL_RUN" | "OCL_GAP" | "RBS" | "SBR";
  direction: Direction;
  price: number;
  extreme: number;
  breakBodyAtr: number | null;
  history: LifecycleHistory;
}

/**
 * Evaluates full lifecycle history for a horizontal level (Section 12):
 * FRESH_UNTOUCHED -> TESTED_UNFRESH -> FLIPPED_FRESH -> INVALIDATED_BROKEN.
 * Preserves all prior touch history even after polarity flip!
 */
export function buildLevelLifecycle(
  c: Candle[],
  atr: number[],
  creationIndex: number,
  confirmIndex: number,
  price: number,
  initialKind: "RESISTANCE" | "SUPPORT",
  flippedLabel: "RBS" | "SBR",
  touchAtr: number,
  breakBodyAtrMin: number,
): LifecycleHistory {
  const n = c.length;
  let lifecycle: LifecycleState = "FRESH_UNTOUCHED";
  let currentRole: string = initialKind;
  let touchCount = 0;
  let firstTouch: { index: number; time: number | null } | null = null;
  let lastTouch: { index: number; time: number | null } | null = null;
  let breakTime: number | null = null;
  let breakIndex: number | null = null;
  let flipTime: number | null = null;
  let flipIndex: number | null = null;
  const retestHistory: RetestRecord[] = [];
  let invalidationReason: string | null = null;

  for (let k = confirmIndex + 1; k < n; k++) {
    const tol = touchAtr * (atr[k] || atr[n - 1] || 1e-6);
    const bar = c[k];
    const barT = bar.t ?? null;

    if (currentRole === "RESISTANCE") {
      // Check break upward by completed candle close
      if (bar.c > price + tol * 0.35) {
        const bodyAtr = (bar.c - bar.o) / Math.max(1e-9, atr[k] || 1e-6);
        breakIndex = k;
        breakTime = barT;
        if (bodyAtr >= breakBodyAtrMin) {
          currentRole = flippedLabel;
          lifecycle = "FLIPPED_FRESH";
          flipIndex = k;
          flipTime = barT;
        } else {
          lifecycle = "INVALIDATED_BROKEN";
          invalidationReason = `Resistance closed through at bar ${k} without strong displacement (${bodyAtr.toFixed(2)} ATR).`;
          break;
        }
      } else if (bar.h >= price - tol) {
        touchCount++;
        if (!firstTouch) firstTouch = { index: k, time: barT };
        lastTouch = { index: k, time: barT };
        retestHistory.push({ index: k, time: barT, price: bar.h, role: currentRole });
        lifecycle = "TESTED_UNFRESH";
      }
    } else if (currentRole === "SUPPORT") {
      if (bar.c < price - tol * 0.35) {
        const bodyAtr = (bar.o - bar.c) / Math.max(1e-9, atr[k] || 1e-6);
        breakIndex = k;
        breakTime = barT;
        if (bodyAtr >= breakBodyAtrMin) {
          currentRole = flippedLabel;
          lifecycle = "FLIPPED_FRESH";
          flipIndex = k;
          flipTime = barT;
        } else {
          lifecycle = "INVALIDATED_BROKEN";
          invalidationReason = `Support closed through at bar ${k} without strong displacement (${bodyAtr.toFixed(2)} ATR).`;
          break;
        }
      } else if (bar.l <= price + tol) {
        touchCount++;
        if (!firstTouch) firstTouch = { index: k, time: barT };
        lastTouch = { index: k, time: barT };
        retestHistory.push({ index: k, time: barT, price: bar.l, role: currentRole });
        lifecycle = "TESTED_UNFRESH";
      }
    } else if (currentRole === "RBS") {
      if (bar.c < price - tol * 0.4) {
        lifecycle = "INVALIDATED_BROKEN";
        invalidationReason = `Flipped RBS broken downward at bar ${k}.`;
        break;
      } else if (bar.l <= price + tol) {
        touchCount++;
        if (!firstTouch) firstTouch = { index: k, time: barT };
        lastTouch = { index: k, time: barT };
        retestHistory.push({ index: k, time: barT, price: bar.l, role: "RBS" });
        lifecycle = "TESTED_UNFRESH";
      }
    } else if (currentRole === "SBR") {
      if (bar.c > price + tol * 0.4) {
        lifecycle = "INVALIDATED_BROKEN";
        invalidationReason = `Flipped SBR broken upward at bar ${k}.`;
        break;
      } else if (bar.h >= price - tol) {
        touchCount++;
        if (!firstTouch) firstTouch = { index: k, time: barT };
        lastTouch = { index: k, time: barT };
        retestHistory.push({ index: k, time: barT, price: bar.h, role: "SBR" });
        lifecycle = "TESTED_UNFRESH";
      }
    }
  }

  return {
    creationIndex,
    creationTime: c[creationIndex]?.t ?? null,
    originalRole: initialKind,
    currentRole,
    lifecycle,
    touchCount,
    firstTouch,
    lastTouch,
    breakTime,
    breakIndex,
    flipTime,
    flipIndex,
    retestHistory,
    invalidationReason,
  };
}

/**
 * Extracts MSNR A / V (pp. 10-15, 108-113), RBS / SBR (pp. 12, 21-22, 114-117),
 * and OCL consecutive runs (p. 118) with full lifecycle tracking.
 */
export function detectMsnrAndOclLevels(c: Candle[], atr: number[], mkt: Market): TrackedLevel[] {
  const n = c.length;
  const out: TrackedLevel[] = [];
  const { touchAtr, breakBodyAtr } = mkt.calibration;

  for (let i = 3; i < n - 2; i++) {
    const near = c.slice(Math.max(0, i - 3), Math.min(n, i + 4));

    // MSNR V (Support): bearish candle[i] close -> bullish candle[i+1] open + close above high within 2 bars
    if (c[i].c < c[i].o && c[i + 1].c > c[i + 1].o && near.every((k) => k.c >= c[i].c)) {
      const confirmIdx = [i + 1, i + 2].find((k) => k < n && c[k].c > c[i].h);
      if (confirmIdx !== undefined) {
        const price = c[i].c;
        const history = buildLevelLifecycle(c, atr, i, confirmIdx, price, "SUPPORT", "SBR", touchAtr, breakBodyAtr);
        if (history.lifecycle !== "INVALIDATED_BROKEN") {
          const isFlipped = history.currentRole === "SBR";
          const extreme = Math.min(...c.slice(Math.max(0, i - 1), confirmIdx + 1).map((k) => k.l));
          out.push({
            id: `LVL_${isFlipped ? "SBR" : "V"}_${i}`,
            kind: isFlipped ? "SBR" : "MSNR_V",
            direction: isFlipped ? "SELL" : "BUY",
            price,
            extreme,
            breakBodyAtr:
              history.breakIndex !== null
                ? Math.abs(c[history.breakIndex].c - c[history.breakIndex].o) / Math.max(1e-9, atr[history.breakIndex])
                : null,
            history,
          });
        }
      }
    }

    // MSNR A (Resistance): bullish candle[i] close -> bearish candle[i+1] open + close below low within 2 bars
    if (c[i].c > c[i].o && c[i + 1].c < c[i + 1].o && near.every((k) => k.c <= c[i].c)) {
      const confirmIdx = [i + 1, i + 2].find((k) => k < n && c[k].c < c[i].l);
      if (confirmIdx !== undefined) {
        const price = c[i].c;
        const history = buildLevelLifecycle(c, atr, i, confirmIdx, price, "RESISTANCE", "RBS", touchAtr, breakBodyAtr);
        if (history.lifecycle !== "INVALIDATED_BROKEN") {
          const isFlipped = history.currentRole === "RBS";
          const extreme = Math.max(...c.slice(Math.max(0, i - 1), confirmIdx + 1).map((k) => k.h));
          out.push({
            id: `LVL_${isFlipped ? "RBS" : "A"}_${i}`,
            kind: isFlipped ? "RBS" : "MSNR_A",
            direction: isFlipped ? "BUY" : "SELL",
            price,
            extreme,
            breakBodyAtr:
              history.breakIndex !== null
                ? Math.abs(c[history.breakIndex].c - c[history.breakIndex].o) / Math.max(1e-9, atr[history.breakIndex])
                : null,
            history,
          });
        }
      }
    }

    // Page 118 OCL: shared Close/Open boundary of consecutive same-direction candles
    if (c[i].c > c[i].o && c[i + 1].c > c[i + 1].o) {
      const body1 = (c[i].c - c[i].o) / Math.max(1e-9, atr[i]);
      const body2 = (c[i + 1].c - c[i + 1].o) / Math.max(1e-9, atr[i + 1]);
      if (body1 >= 0.4 && body2 >= 0.4) {
        const price = c[i].c;
        const history = buildLevelLifecycle(c, atr, i, i + 1, price, "SUPPORT", "SBR", touchAtr, breakBodyAtr);
        if (history.lifecycle === "FRESH_UNTOUCHED" || history.lifecycle === "TESTED_UNFRESH") {
          out.push({
            id: `OCL_BULL_${i}`,
            kind: "OCL_RUN",
            direction: "BUY",
            price,
            extreme: Math.min(c[i].l, c[i + 1].l),
            breakBodyAtr: body1 + body2,
            history,
          });
        }
      }
    } else if (c[i].c < c[i].o && c[i + 1].c < c[i + 1].o) {
      const body1 = (c[i].o - c[i].c) / Math.max(1e-9, atr[i]);
      const body2 = (c[i + 1].o - c[i + 1].c) / Math.max(1e-9, atr[i + 1]);
      if (body1 >= 0.4 && body2 >= 0.4) {
        const price = c[i].c;
        const history = buildLevelLifecycle(c, atr, i, i + 1, price, "RESISTANCE", "RBS", touchAtr, breakBodyAtr);
        if (history.lifecycle === "FRESH_UNTOUCHED" || history.lifecycle === "TESTED_UNFRESH") {
          out.push({
            id: `OCL_BEAR_${i}`,
            kind: "OCL_RUN",
            direction: "SELL",
            price,
            extreme: Math.max(c[i].h, c[i + 1].h),
            breakBodyAtr: body1 + body2,
            history,
          });
        }
      }
    }
  }

  return out;
}

export interface LiquidityPool {
  price: number;
  fromIndex: number;
  label: string;
  side: "SSL" | "BSL";
}

export interface LiquiditySweep {
  pool: LiquidityPool;
  sweepIndex: number;
  sweepTime: number | null;
  extreme: number;
  direction: Direction; // BUY if sell-side swept; SELL if buy-side swept
  label: string;
}

export function detectLiquiditySweeps(
  c: Candle[],
  pivots: RawPivot[],
  daily: Candle[] | undefined,
  atr: number[],
  lookbackBars = 24,
): { sweeps: LiquiditySweep[]; runawaySides: Set<"SSL" | "BSL"> } {
  const n = c.length;
  const lastA = atr[n - 1] || 1e-6;
  const lows = pivots.filter((p) => p.type === "L");
  const highs = pivots.filter((p) => p.type === "H");

  const pools: LiquidityPool[] = [];
  for (const l of lows) {
    const eq = lows.some((o) => o !== l && Math.abs(o.price - l.price) <= 0.1 * lastA);
    pools.push({ price: l.price, fromIndex: l.confirmedAt + 1, label: eq ? "EQL" : "SSL", side: "SSL" });
  }
  for (const h of highs) {
    const eq = highs.some((o) => o !== h && Math.abs(o.price - h.price) <= 0.1 * lastA);
    pools.push({ price: h.price, fromIndex: h.confirmedAt + 1, label: eq ? "EQH" : "BSL", side: "BSL" });
  }

  if (daily && daily.length >= 2 && c[0]?.t !== undefined) {
    const prevD = daily[daily.length - 1];
    const startT = (prevD.t ?? 0) + 86400;
    const fromIdx = c.findIndex((k) => (k.t ?? 0) >= startT);
    if (fromIdx >= 0) {
      pools.push({ price: prevD.l, fromIndex: fromIdx, label: "PDL", side: "SSL" });
      pools.push({ price: prevD.h, fromIndex: fromIdx, label: "PDH", side: "BSL" });
    }
  }

  const sweeps: LiquiditySweep[] = [];
  const runawaySides = new Set<"SSL" | "BSL">();

  for (const pool of pools) {
    let hit = -1;
    for (let k = Math.max(0, pool.fromIndex); k < n; k++) {
      if (pool.side === "SSL" ? c[k].l < pool.price : c[k].h > pool.price) {
        hit = k;
        break;
      }
    }
    if (hit < 0 || hit < n - lookbackBars) continue;

    let outside = 0;
    let back = -1;
    let extreme = pool.side === "SSL" ? c[hit].l : c[hit].h;
    for (let k = hit; k < n; k++) {
      extreme = pool.side === "SSL" ? Math.min(extreme, c[k].l) : Math.max(extreme, c[k].h);
      const closedInside = pool.side === "SSL" ? c[k].c >= pool.price : c[k].c <= pool.price;
      if (closedInside) {
        back = k;
        break;
      }
      if (++outside >= 2) break;
    }
    if (outside >= 2) {
      runawaySides.add(pool.side);
      continue;
    }
    if (back < 0) continue;
    // Still unbroken beyond sweep extreme
    const stillValid = c.slice(back + 1).every((k) => (pool.side === "SSL" ? k.c >= extreme : k.c <= extreme));
    if (!stillValid) continue;

    sweeps.push({
      pool,
      sweepIndex: back,
      sweepTime: c[back].t ?? null,
      extreme,
      direction: pool.side === "SSL" ? "BUY" : "SELL",
      label: pool.label,
    });
  }

  sweeps.sort((a, b) => b.sweepIndex - a.sweepIndex);
  return { sweeps, runawaySides };
}

export interface EngulfingOrderBlock {
  direction: Direction;
  obCandleIndex: number;
  engulfIndex: number;
  top: number;
  bottom: number;
  mid: number;
  hasPriorSweep: boolean;
  /** Conflict note from registry: Page 34 uses engulfing structure; Page 125 marks preceding opposing candle */
  definitionVariant: "PRECEDING_CANDLE_P125";
}

/** Pages 34, 35, 125: Engulfing Order Block / Strong OB after liquidity sweep. */
export function detectEngulfingOBs(c: Candle[], atr: number[]): EngulfingOrderBlock[] {
  const out: EngulfingOrderBlock[] = [];
  for (let i = 2; i < c.length; i++) {
    const prev = c[i - 1];
    const curr = c[i];
    const a = atr[i] || 1e-6;
    // Bullish engulfing
    if (prev.c < prev.o && curr.c > curr.o && curr.c >= prev.h && curr.o <= prev.c + 0.05 * a) {
      const hasPriorSweep = c.slice(Math.max(0, i - 6), i - 1).some((k) => prev.l < k.l || curr.l < k.l);
      out.push({
        direction: "BUY",
        obCandleIndex: i - 1,
        engulfIndex: i,
        top: Math.max(prev.o, prev.c),
        bottom: prev.l,
        mid: (prev.o + prev.c) / 2,
        hasPriorSweep,
        definitionVariant: "PRECEDING_CANDLE_P125",
      });
    }
    // Bearish engulfing
    if (prev.c > prev.o && curr.c < curr.o && curr.c <= prev.l && curr.o >= prev.c - 0.05 * a) {
      const hasPriorSweep = c.slice(Math.max(0, i - 6), i - 1).some((k) => prev.h > k.h || curr.h > k.h);
      out.push({
        direction: "SELL",
        obCandleIndex: i - 1,
        engulfIndex: i,
        top: prev.h,
        bottom: Math.min(prev.o, prev.c),
        mid: (prev.o + prev.c) / 2,
        hasPriorSweep,
        definitionVariant: "PRECEDING_CANDLE_P125",
      });
    }
  }
  return out;
}

export interface ProjectedTrendline {
  side: "SUPPORT_LINE" | "RESISTANCE_LINE";
  p1: AnchorPoint;
  p2: AnchorPoint;
  slope: number;
  touches: { index: number; time: number | null; price: number }[];
  brokenAt: number | null;
  priceAt: (index: number) => number;
}

/**
 * Bar-index trendline projector (Section 13.3 & Pages 45-57, 131-135).
 * Projects m = (p2 - p1) / (i2 - i1) from causal line-chart or structural anchors.
 */
export function projectLineChartTrendlines(
  c: Candle[],
  pivots: RawPivot[],
  atr: number[],
  touchAtr: number,
  useLineChartClose = true,
): ProjectedTrendline[] {
  const n = c.length;
  const now = n - 1;
  const lastAtr = atr[now] || 1e-6;
  const out: (ProjectedTrendline & { score: number })[] = [];

  for (const type of ["L", "H"] as const) {
    const pts = pivots.filter((p) => p.type === type).slice(-18);
    const sgn = type === "L" ? 1 : -1;
    for (let a = 0; a < pts.length; a++) {
      for (let b = a + 1; b < pts.length; b++) {
        const A = pts[a];
        const B = pts[b];
        if (B.index - A.index < 5) continue;
        const p1Price = useLineChartClose ? c[A.index].c : A.price;
        const p2Price = useLineChartClose ? c[B.index].c : B.price;
        // Require ascending support or descending resistance for 1-2-3 keys
        if (type === "L" && p2Price <= p1Price) continue;
        if (type === "H" && p2Price >= p1Price) continue;
        if (Math.abs(p2Price - p1Price) < 0.4 * lastAtr) continue;

        const slope = (p2Price - p1Price) / (B.index - A.index);
        const priceAt = (idx: number) => p1Price + slope * (idx - A.index);

        // Purity between Anchor 1 and Anchor 2 (no body closes violating line)
        let pure = true;
        for (let k = A.index + 1; k < B.index; k++) {
          const val = useLineChartClose ? c[k].c : type === "L" ? c[k].l : c[k].h;
          if (sgn * (val - priceAt(k)) < -0.1 * (atr[k] || lastAtr)) {
            pure = false;
            break;
          }
        }
        if (!pure) continue;

        const touches: { index: number; time: number | null; price: number }[] = [
          { index: A.index, time: A.time, price: p1Price },
          { index: B.index, time: B.time, price: p2Price },
        ];
        let brokenAt: number | null = null;
        let lastTouch = B.index;
        for (let k = B.index + 1; k < n; k++) {
          const barAtr = atr[k] || lastAtr;
          const proj = priceAt(k);
          const closeDist = sgn * (c[k].c - proj);
          if (closeDist < -0.25 * barAtr) {
            if (brokenAt === null) brokenAt = k;
            break;
          }
          const testVal = useLineChartClose ? c[k].c : type === "L" ? c[k].l : c[k].h;
          if (Math.abs(testVal - proj) <= touchAtr * barAtr && k - lastTouch >= 3) {
            touches.push({ index: k, time: c[k].t ?? null, price: testVal });
            lastTouch = k;
          }
        }

        const score = touches.length * 4 - (now - B.index) * 0.05 - (brokenAt !== null ? 10 : 0);
        out.push({
          side: type === "L" ? "SUPPORT_LINE" : "RESISTANCE_LINE",
          p1: { index: A.index, time: A.time, price: p1Price },
          p2: { index: B.index, time: B.time, price: p2Price },
          slope,
          touches,
          brokenAt,
          priceAt,
          score,
        });
      }
    }
  }

  out.sort((a, b) => b.score - a.score);
  return out.slice(0, 10);
}
