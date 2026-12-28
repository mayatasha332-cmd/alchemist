import type { Candle } from "./types";

/**
 * STRAT_APA_BREAKOUT: APA Structural Breakout and Pullback.
 *
 * Deterministic, causal recognition. Every pivot is only used after its right-hand bars have
 * closed (pivot `index + pivotRight`), so nothing here can look ahead. Rules are tagged with a
 * governance kind so the UI never presents an assumption as a confirmed trading rule.
 */

export const APA_STRATEGY_ID = "STRAT_APA_BREAKOUT" as const;
export const APA_FRAME_SECONDS = 14400; // 4H, the structural timeframe

export type ApaDirection = "BUY" | "SELL";
export type ApaVariant = "APA_BUY" | "APA_SELL";
export type ApaStatus = "FORMING" | "AWAITING_CONFIRMATION" | "CONFIRMED" | "INVALIDATED" | "UNCLEAR" | "NO_SETUP";
export type ApaRole = "LOW" | "HIGH" | "HL" | "HH" | "LH" | "LL";
export type RuleKind = "CONFIRMED" | "ENGINEERING_ASSUMPTION" | "PROPOSED" | "UNRESOLVED";

export interface ApaConfig {
  /** bars to the left of a pivot that must be lower (highs) or higher (lows). ENGINEERING_ASSUMPTION */
  pivotLeft: number;
  /** bars to the right; the pivot is only known once these bars have closed. ENGINEERING_ASSUMPTION */
  pivotRight: number;
  /** minimum move between alternating swings, in percent. Calibration candidate, ENGINEERING_ASSUMPTION */
  minMovePct: number;
  /** "wick" anchors on high/low, "close" anchors on the candle body. UNRESOLVED in the source */
  anchor: "wick" | "close";
  atrPeriod: number;
}

export const APA_DEFAULTS: ApaConfig = { pivotLeft: 5, pivotRight: 5, minMovePct: 0.2, anchor: "wick", atrPeriod: 14 };

export interface ApaPoint {
  role: ApaRole;
  index: number;
  time: number | null;
  price: number;
  /** index of the closed candle after which this pivot became known */
  confirmedAt: number;
}

export interface ApaKey {
  from: ApaPoint;
  to: ApaPoint;
  /** price change per bar, used for bar-index projection: price = from.price + slope * (i - from.index) */
  slope: number;
}

export interface ApaCheck {
  id: string;
  label: string;
  state: "pass" | "wait" | "fail" | "unknown";
  detail: string;
}

export interface ApaRule {
  id: string;
  kind: RuleKind;
  text: string;
}

export interface ApaResult {
  strategyId: typeof APA_STRATEGY_ID;
  variant: ApaVariant | null;
  direction: ApaDirection | null;
  status: ApaStatus;
  reason: string;
  explanation: string;
  points: ApaPoint[];
  key: ApaKey | null;
  po1: { price: number; index: number; time: number | null } | null;
  confirmation: { index: number; time: number | null; close: number } | null;
  /** distance the latest close has travelled beyond PO1, in price and in ATR multiples */
  extension: { price: number; atr: number | null } | null;
  checks: ApaCheck[];
  /** Never fabricated. The source has no verified SL/TP rule for APA. */
  stopLoss: null;
  takeProfit: null;
  planning: "Manual input required";
  dataIssues: string[];
  lastIndex: number;
  rules: ApaRule[];
}

export const APA_RULES: ApaRule[] = [
  { id: "structure", kind: "CONFIRMED", text: "Bullish: LOW, HIGH, HIGHER LOW, HIGHER HIGH. Bearish: HIGH, LOW, LOWER HIGH, LOWER LOW." },
  { id: "key", kind: "CONFIRMED", text: "KEY is a diagonal from the LOW to the HIGHER LOW (bullish), or the HIGH to the LOWER HIGH (bearish), projected forward by bar index." },
  { id: "po1", kind: "CONFIRMED", text: "PO1 is a horizontal level at the previous opposing structural pivot: the HIGH for BUY, the LOW for SELL." },
  { id: "confirm", kind: "CONFIRMED", text: "Confirmation needs a completed 4H candle closing beyond PO1. Wicks and unfinished candles do not count." },
  { id: "pivot", kind: "ENGINEERING_ASSUMPTION", text: "Pivot = extreme over 5 bars to the left and 5 to the right. It is only used after the 5th bar has closed." },
  { id: "move", kind: "ENGINEERING_ASSUMPTION", text: "Alternating swings must move at least 0.20% to count as structure. Minor fluctuations are ignored." },
  { id: "anchor", kind: "ENGINEERING_ASSUMPTION", text: "Structural points use wick highs and lows. Close anchoring is available as a setting." },
  { id: "breakout", kind: "ENGINEERING_ASSUMPTION", text: "The breakout is the first completed 4H close beyond PO1 after PO1 formed." },
  { id: "invalid", kind: "ENGINEERING_ASSUMPTION", text: "A confirmed pivot beyond the structural LOW (or HIGH) before the breakout invalidates the structure." },
  { id: "pivot-rule", kind: "UNRESOLVED", text: "Exact pivot confirmation requirement and minimum structural movement are not verified against the source." },
  { id: "key-break", kind: "UNRESOLVED", text: "Whether a KEY break invalidates the setup is not defined. The engine does not invalidate on a KEY break." },
  { id: "planning", kind: "UNRESOLVED", text: "Entry, stop-loss and take-profit rules are not verified. Manual input required." },
];

export interface DataReport {
  fatal: string[];
  warnings: string[];
}

/** Data quality (16.3): duplicates, out-of-order rows and invalid OHLC stop classification. Gaps are reported, never filled. */
export function checkCandles(candles: Candle[], frameSeconds: number): DataReport {
  const fatal: string[] = [];
  const warnings: string[] = [];
  let prev: number | null = null;
  let gaps = 0;
  candles.forEach((k, i) => {
    const nums = [k.o, k.h, k.l, k.c];
    if (!nums.every((v) => Number.isFinite(v))) fatal.push(`Candle ${i} has a non-numeric price.`);
    else if (k.l <= 0 || k.h < k.l || k.h < Math.max(k.o, k.c) || k.l > Math.min(k.o, k.c)) fatal.push(`Candle ${i} has invalid OHLC values.`);
    if (k.t !== undefined) {
      if (prev !== null) {
        if (k.t === prev) fatal.push(`Duplicate candle time ${k.t}.`);
        else if (k.t < prev) fatal.push(`Candles are out of order at index ${i}.`);
        else if (k.t - prev > frameSeconds * 1.5) gaps++;
      }
      prev = k.t;
    }
  });
  if (gaps) warnings.push(`${gaps} gap(s) longer than one bar. These may be market closures or missing candles. Bar indexes are not adjusted.`);
  return { fatal: fatal.slice(0, 5), warnings };
}

interface Pivot {
  type: "H" | "L";
  index: number;
  price: number;
  confirmedAt: number;
}

/** Strict extreme over `left` bars before and `right` bars after. Uses only bars up to `upto`. */
export function pivots(hi: number[], lo: number[], left: number, right: number, upto: number): Pivot[] {
  const out: Pivot[] = [];
  for (let i = left; i + right <= upto; i++) {
    let isHigh = true;
    let isLow = true;
    for (let j = i - left; j <= i + right; j++) {
      if (j === i) continue;
      if (j < i) {
        if (hi[j] >= hi[i]) isHigh = false;
        if (lo[j] <= lo[i]) isLow = false;
      } else {
        if (hi[j] > hi[i]) isHigh = false;
        if (lo[j] < lo[i]) isLow = false;
      }
    }
    if (isHigh) out.push({ type: "H", index: i, price: hi[i], confirmedAt: i + right });
    if (isLow) out.push({ type: "L", index: i, price: lo[i], confirmedAt: i + right });
  }
  return out;
}

/** Keeps only meaningful, alternating swings. A same-type pivot replaces the last one only if more extreme. */
export function structuralSwings(piv: Pivot[], minMovePct: number): Pivot[] {
  const out: Pivot[] = [];
  for (const p of piv) {
    const last = out[out.length - 1];
    if (!last) {
      out.push(p);
    } else if (p.type === last.type) {
      if ((p.type === "H" && p.price > last.price) || (p.type === "L" && p.price < last.price)) out[out.length - 1] = p;
    } else if ((Math.abs(p.price - last.price) / last.price) * 100 >= minMovePct) {
      out.push(p);
    }
  }
  return out;
}

export function atrAt(c: Candle[], i: number, period: number): number | null {
  if (i < 1 || i >= c.length) return null;
  const from = Math.max(1, i - period + 1);
  let sum = 0;
  let count = 0;
  for (let k = from; k <= i; k++) {
    sum += Math.max(c[k].h - c[k].l, Math.abs(c[k].h - c[k - 1].c), Math.abs(c[k].l - c[k - 1].c));
    count++;
  }
  return count ? sum / count : null;
}

/** KEY trendline value at bar index `index`, from its two anchors (bar-index mathematics, 13.3). */
export function projectKey(key: ApaKey, index: number): number {
  return key.from.price + key.slope * (index - key.from.index);
}

const ROLES: Record<ApaDirection, [ApaRole, ApaRole, ApaRole, ApaRole]> = {
  BUY: ["LOW", "HIGH", "HL", "HH"],
  SELL: ["HIGH", "LOW", "LH", "LL"],
};

function matchFull(w: Pivot[]): ApaDirection | null {
  if (w[0].type === "L" && w[1].type === "H" && w[2].type === "L" && w[3].type === "H" && w[2].price > w[0].price && w[3].price > w[1].price) return "BUY";
  if (w[0].type === "H" && w[1].type === "L" && w[2].type === "H" && w[3].type === "L" && w[2].price < w[0].price && w[3].price < w[1].price) return "SELL";
  return null;
}

interface Found {
  direction: ApaDirection;
  forming: boolean;
  w: Pivot[];
}

function findStructure(s: Pivot[]): Found | null {
  // A complete four-point structure ending on the latest swing, or on the one before it (a pullback may already exist).
  for (const e of [s.length - 1, s.length - 2]) {
    if (e < 3) continue;
    const w = s.slice(e - 3, e + 1);
    const d = matchFull(w);
    if (d) return { direction: d, forming: false, w };
  }
  if (s.length >= 3) {
    const w = s.slice(-3);
    if (w[0].type === "L" && w[1].type === "H" && w[2].type === "L" && w[2].price > w[0].price) return { direction: "BUY", forming: true, w };
    if (w[0].type === "H" && w[1].type === "L" && w[2].type === "H" && w[2].price < w[0].price) return { direction: "SELL", forming: true, w };
  }
  return null;
}

/** Runs APA recognition on closed 4H candles, oldest first. Pure: the same input always gives the same output. */
export function detectApa(candles: Candle[], frameSeconds = APA_FRAME_SECONDS, overrides: Partial<ApaConfig> = {}): ApaResult {
  const cfg: ApaConfig = { ...APA_DEFAULTS, ...overrides };
  const n = candles.length;
  const last = n - 1;
  const report = checkCandles(candles, frameSeconds);
  const timeOf = (i: number) => (candles[i]?.t ?? null) as number | null;
  const base = (status: ApaStatus, reason: string, extra: Partial<ApaResult> = {}): ApaResult => ({
    strategyId: APA_STRATEGY_ID,
    variant: null,
    direction: null,
    status,
    reason,
    explanation: reason,
    points: [],
    key: null,
    po1: null,
    confirmation: null,
    extension: null,
    checks: [],
    stopLoss: null,
    takeProfit: null,
    planning: "Manual input required",
    dataIssues: [...report.fatal, ...report.warnings],
    lastIndex: last,
    rules: APA_RULES,
    ...extra,
  });

  if (report.fatal.length) return base("UNCLEAR", `Data problem: ${report.fatal[0]} Classification is withheld until the feed is clean.`);
  const minBars = cfg.pivotLeft + cfg.pivotRight + 4;
  if (n < minBars) return base("UNCLEAR", `Only ${n} closed candles. At least ${minBars} are needed before a swing can be confirmed.`);

  const hi = candles.map((k) => (cfg.anchor === "wick" ? k.h : Math.max(k.o, k.c)));
  const lo = candles.map((k) => (cfg.anchor === "wick" ? k.l : Math.min(k.o, k.c)));
  const piv = pivots(hi, lo, cfg.pivotLeft, cfg.pivotRight, last);
  const swings = structuralSwings(piv, cfg.minMovePct);
  const found = findStructure(swings);
  if (!found) return base("NO_SETUP", "No LOW-HIGH-HIGHER LOW (or HIGH-LOW-LOWER HIGH) sequence of structural swings is present on the closed 4H candles.");

  const dir = found.direction;
  const roles = ROLES[dir];
  const points: ApaPoint[] = found.w.map((p, i) => ({ role: roles[i], index: p.index, time: timeOf(p.index), price: p.price, confirmedAt: p.confirmedAt }));
  const key: ApaKey = {
    from: points[0],
    to: points[2],
    slope: (points[2].price - points[0].price) / (points[2].index - points[0].index),
  };
  const po1Point = points[1];
  const po1 = { price: po1Point.price, index: po1Point.index, time: po1Point.time };
  const variant: ApaVariant = dir === "BUY" ? "APA_BUY" : "APA_SELL";
  const V = dir === "BUY" ? "BUY" : "SELL";
  const frameName = frameSeconds === APA_FRAME_SECONDS ? "4H" : `${frameSeconds}s`;
  const roleList = points.map((p) => p.role).join(" \u2192 ");

  if (found.forming) {
    const reason = `${V} structure forming on ${frameName}: ${roleList} identified. HIGHER HIGH (or LOWER LOW) not yet formed.`;
    return base("FORMING", reason, {
      variant,
      direction: dir,
      points,
      key,
      po1,
      explanation: `APA ${V} forming on ${frameName}. ${roleList} is in place. The KEY connects ${points[0].role} and ${points[2].role}. PO1 is the ${po1Point.role} at ${po1.price}. The structure is incomplete until the ${dir === "BUY" ? "HIGHER HIGH" : "LOWER LOW"} forms.`,
      checks: [
        { id: "data", label: "Clean closed 4H candles", state: "pass", detail: "No duplicates, gaps are reported only." },
        { id: "structure", label: "Structure points", state: "wait", detail: `${roleList} identified. Waiting for ${dir === "BUY" ? "HH" : "LL"}.` },
        { id: "key", label: "KEY trendline drawn", state: "pass", detail: `Diagonal from ${points[0].role} to ${points[2].role}.` },
        { id: "po1", label: "PO1 level drawn", state: "pass", detail: `Horizontal at ${po1.price} (${po1Point.role}).` },
        { id: "breakout", label: "4H candle closes beyond PO1", state: "unknown", detail: "Cannot be checked until the structure is complete." },
        { id: "invalid", label: "Structural extreme intact", state: "pass", detail: "No break of the structural extreme." },
        { id: "planning", label: "Entry, SL and TP", state: "unknown", detail: "Manual input required." },
      ],
    });
  }

  // Complete structure: find the first completed 4H close beyond PO1 after PO1 formed.
  let confirmIdx = -1;
  for (let k = po1.index + 1; k <= last; k++) {
    const beyond = dir === "BUY" ? candles[k].c > po1.price : candles[k].c < po1.price;
    if (beyond) {
      confirmIdx = k;
      break;
    }
  }
  // A pivot that breaks the structural extreme, known before the breakout, invalidates the structure.
  const breaker = piv.find(
    (p) =>
      p.index > po1.index &&
      p.confirmedAt <= last &&
      (confirmIdx < 0 || p.confirmedAt < confirmIdx) &&
      (dir === "BUY" ? p.type === "L" && p.price < points[0].price : p.type === "H" && p.price > points[0].price),
  );
  const closeNow = candles[last].c;
  const ext = (dir === "BUY" ? closeNow - po1.price : po1.price - closeNow);
  const atr = atrAt(candles, last, cfg.atrPeriod);
  const extension = { price: ext, atr: atr && atr > 0 ? ext / atr : null };
  const structuralName = dir === "BUY" ? "LOW" : "HIGH";
  const common = {
    variant,
    direction: dir,
    points,
    key,
    po1,
    extension,
    checks: [] as ApaCheck[],
  };
  const structureCheck: ApaCheck = {
    id: "structure",
    label: "LOW-HIGH-HL-HH (or mirror) identified",
    state: "pass",
    detail: `${roleList}. ${dir === "BUY" ? "HL is above LOW and HH is above HIGH." : "LH is below HIGH and LL is below LOW."}`,
  };
  const keyCheck: ApaCheck = { id: "key", label: "KEY trendline drawn", state: "pass", detail: `Diagonal from ${points[0].role} (bar ${points[0].index}) to ${points[2].role} (bar ${points[2].index}).` };
  const po1Check: ApaCheck = { id: "po1", label: "PO1 level drawn", state: "pass", detail: `Horizontal at ${po1.price}, the ${po1Point.role} (bar ${po1.index}).` };
  const planning: ApaCheck = { id: "planning", label: "Entry, SL and TP", state: "unknown", detail: "Manual input required. No verified rule for APA." };
  const killCheck: ApaCheck = { id: "key-break", label: "KEY break invalidation", state: "unknown", detail: "Unresolved in the source. Not applied." };
  const dataCheck: ApaCheck = { id: "data", label: "Clean closed 4H candles", state: "pass", detail: report.warnings.length ? report.warnings[0] : "No duplicates, out-of-order rows or invalid OHLC." };

  if (breaker) {
    const reason = `${V} structure invalidated: a pivot low at ${breaker.price} (bar ${breaker.index}) broke the structural ${structuralName} before any 4H close beyond PO1.`;
    return base("INVALIDATED", reason, {
      ...common,
      explanation: `APA ${V} on ${frameName} is invalidated. The structural ${structuralName} at ${points[0].price} was broken before a completed 4H candle closed beyond PO1 (${po1.price}).`,
      confirmation: null,
      checks: [
        dataCheck,
        structureCheck,
        keyCheck,
        po1Check,
        { id: "breakout", label: "4H candle closes beyond PO1", state: "fail", detail: "Structure was broken before a qualifying close." },
        { id: "invalid", label: "Structural extreme intact", state: "fail", detail: `Broken at ${breaker.price} (bar ${breaker.index}).` },
        planning,
        killCheck,
      ],
    });
  }

  if (confirmIdx >= 0) {
    const cl = candles[confirmIdx].c;
    const reason = `${V} breakout CONFIRMED: a completed 4H candle closed at ${cl} beyond PO1 ${po1.price}. Confirms the breakout only; entry is manual.`;
    return base("CONFIRMED", reason, {
      ...common,
      variant,
      confirmation: { index: confirmIdx, time: timeOf(confirmIdx), close: cl },
      explanation: `APA ${V} on ${frameName}. ${roleList} formed. The KEY connects ${points[0].role} and ${points[2].role}. PO1 is the ${po1Point.role} at ${po1.price}. A completed 4H candle closed at ${cl} beyond PO1. Price is ${extension.atr !== null ? extension.atr.toFixed(2) + " ATR" : extension.price} beyond PO1 now. Whether this entry is late is the trader's decision.`,
      checks: [
        dataCheck,
        structureCheck,
        keyCheck,
        po1Check,
        { id: "breakout", label: "4H candle closes beyond PO1", state: "pass", detail: `Bar ${confirmIdx} closed at ${cl}.` },
        { id: "invalid", label: "Structural extreme intact", state: "pass", detail: "No break of the structural extreme before the breakout." },
        planning,
        killCheck,
      ],
    });
  }

  const reason = `${V} structure formed. Awaiting confirmation: no completed 4H candle has closed beyond PO1 ${po1.price}.`;
  return base("AWAITING_CONFIRMATION", reason, {
    ...common,
    explanation: `APA ${V} on ${frameName}. ${roleList} formed. The KEY connects ${points[0].role} and ${points[2].role}. PO1 is the ${po1Point.role} at ${po1.price}. No completed 4H candle has closed beyond PO1 yet. Wicks past PO1 do not count.`,
    checks: [
      dataCheck,
      structureCheck,
      keyCheck,
      po1Check,
      { id: "breakout", label: "4H candle closes beyond PO1", state: "wait", detail: `Latest close ${closeNow} is ${dir === "BUY" ? "not above" : "not below"} PO1 ${po1.price}.` },
      { id: "invalid", label: "Structural extreme intact", state: "pass", detail: "No break of the structural extreme." },
      planning,
      killCheck,
    ],
  });
}
