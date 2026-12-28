/**
 * PDF drawing recogniser.
 *
 * Every record in patterns-a.json / patterns-b.json is one drawing from the Alchemist MSNR guide
 * (JSON extract v0.2). Each drawing keeps its own points, relationships, lines, zones and labels;
 * nothing is merged into a generic template. Two binders map a drawing's points onto real candles:
 *
 *   - "candles": consecutive candles (candlestick schematics such as the A / V formation, OCL runs,
 *     engulfing pairs, CRT candles). Point ids resolve to a candle field through the record's `fields`.
 *   - "pivots":  swing points (line / chart / schematic drawings). Point types (high / low) come only
 *     from the ORDER of the sketch's level estimates, never from their values (evaluation rule
 *     "estimated_levels: ordering hints only").
 *
 * Evaluation rules from the extract are applied literally:
 *   - required:false relationships are reported but never required;
 *   - equal_within_tolerance / on_line_within_tolerance need a tolerance; while the tolerance is unset
 *     the result is UNKNOWN, never a match;
 *   - line drawings are evaluated on closes, candle drawings on wicks / bodies.
 *
 * The recogniser never produces a trade: it draws structures and lists which drawn conditions hold.
 */
import { atrSeries } from "../geometry";
import type { Candle, DrawingAnnotation, Timeframe } from "../types";
import rawA from "./patterns-a.json";
import rawB from "./patterns-b.json";

export type PdfOp = "gt" | "lt" | "equal_within_tolerance" | "on_line_within_tolerance" | "candle_direction";
export type PdfDirection = "bullish" | "bearish" | "neutral";
export type PointType = "H" | "L" | "any";

export interface PdfPoint {
  id: string;
  /** sketch level estimate, 0–100, ordering hint only (null for candlestick schematics) */
  est: number | null;
  role?: string;
}
export interface PdfRel {
  id: string;
  left: string;
  op: PdfOp;
  right: string | [string, string];
  source: string;
  required: boolean;
}
export interface PdfLine {
  type: "horizontal" | "trendline" | "fibonacci" | "fib_circle" | "diagonal_45";
  anchors: string[];
  label?: string;
}
export interface PdfZone {
  type: "zone";
  anchors: string[];
  label?: string;
}
export interface PdfPattern {
  id: string;
  name: string;
  variant: string;
  page: number;
  dir: PdfDirection;
  binder: "candles" | "pivots";
  timeframe: string | null;
  points: PdfPoint[];
  /** candles binder: point id → [candle offset, field]; field "*" means the whole candle */
  fields?: Record<string, [number, string]>;
  /** pivots binder: optional explicit point types when the sketch order is ambiguous */
  types?: Record<string, "H" | "L">;
  rel: PdfRel[];
  lines: PdfLine[];
  zones: PdfZone[];
  /** every label written on the drawing, verbatim */
  labels: string[];
  /** which original label sits on which point / line anchor */
  place?: Record<string, string>;
  detect: string[];
  entry: string[];
  unresolved: string[];
  verification: string;
  dup: string | null;
  captionMismatch: boolean;
}

export interface CatalogueEntry {
  id: string;
  name: string;
  page: number;
  reason: string;
  dup?: string | null;
}

export interface RegistryFile {
  patterns: unknown[];
  catalogue?: unknown[];
}

/* ------------------------------------------------------------------ registry parsing */

type RawPoint = [string, number | null] | [string, number | null, string];
type RawRel = [string, string, PdfOp, string | [string, string], string, boolean];
interface RawPattern {
  id: string;
  name: string;
  variant: string;
  page: number;
  dir: PdfDirection;
  binder: "candles" | "pivots";
  tf?: string | null;
  points: RawPoint[];
  fields?: Record<string, [number, string]>;
  types?: Record<string, "H" | "L">;
  rel: RawRel[];
  lines?: PdfLine[];
  zones?: PdfZone[];
  labels?: string[];
  place?: Record<string, string>;
  detect?: string[];
  entry?: string[];
  unresolved?: string[];
  verification?: string;
  dup?: string | null;
  cm?: boolean;
}

function parsePattern(r: RawPattern): PdfPattern {
  return {
    id: r.id,
    name: r.name,
    variant: r.variant,
    page: r.page,
    dir: r.dir,
    binder: r.binder,
    timeframe: r.tf ?? null,
    points: r.points.map((p) => ({ id: p[0], est: p[1], role: p[2] })),
    fields: r.fields,
    types: r.types,
    rel: r.rel.map((x) => ({ id: x[0], left: x[1], op: x[2], right: x[3], source: x[4], required: x[5] })),
    lines: r.lines ?? [],
    zones: r.zones ?? [],
    labels: r.labels ?? [],
    place: r.place,
    detect: r.detect ?? [],
    entry: r.entry ?? [],
    unresolved: r.unresolved ?? [],
    verification: r.verification ?? "estimated_by_eye",
    dup: r.dup ?? null,
    captionMismatch: !!r.cm,
  };
}

const A = rawA as RegistryFile;
const B = rawB as RegistryFile;
export const PDF_PATTERNS: PdfPattern[] = [...(A.patterns as RawPattern[]), ...(B.patterns as RawPattern[])].map(parsePattern);
export const PDF_CATALOGUE: CatalogueEntry[] = [...((A.catalogue ?? []) as CatalogueEntry[]), ...((B.catalogue ?? []) as CatalogueEntry[])];
export const PDF_SOURCE = "Alchemist_MSNR_Guide_reconstructed.pdf · JSON extract v0.2 (parts 1–16) + pages 10–15 extract v0.1";

/** Registry self-check: every operand must be a known point (or a dotted candle field of one). */
export function validateRegistry(): { id: string; problem: string }[] {
  const out: { id: string; problem: string }[] = [];
  const seen = new Set<string>();
  for (const p of PDF_PATTERNS) {
    if (seen.has(p.id)) out.push({ id: p.id, problem: "duplicate id" });
    seen.add(p.id);
    const ids = new Set(p.points.map((x) => x.id));
    const known = (o: string) => ids.has(o) || ids.has(o.split(".")[0]);
    for (const r of p.rel) {
      if (r.op === "candle_direction") {
        if (!known(r.left)) out.push({ id: p.id, problem: `${r.id}: unknown point ${r.left}` });
        continue;
      }
      const ops = Array.isArray(r.right) ? [r.left, ...r.right] : [r.left, r.right];
      for (const o of ops) if (!known(o)) out.push({ id: p.id, problem: `${r.id}: unknown point ${o}` });
    }
    for (const l of [...p.lines, ...p.zones]) for (const a of l.anchors) if (!known(a)) out.push({ id: p.id, problem: `${l.type} anchor ${a} is not a point` });
    if (p.binder === "candles") {
      for (const pt of p.points) if (!p.fields?.[pt.id]) out.push({ id: p.id, problem: `no candle field for ${pt.id}` });
    }
    for (const d of p.detect) if (!p.rel.some((r) => r.id === d)) out.push({ id: p.id, problem: `detect references missing ${d}` });
  }
  return out;
}

/* ------------------------------------------------------------------ geometry helpers */

interface Pivot {
  i: number;
  price: number;
  type: "H" | "L";
  live: boolean;
}

const isLineVariant = (variant: string) => /line/.test(variant) && !/candle/.test(variant);

/** Swing pivots with `w` bars either side. Line drawings use closes (evaluation rule "price_field"). */
function findPivots(c: Candle[], useClose: boolean, w = SWING_WINDOW): Pivot[] {
  const out: Pivot[] = [];
  const n = c.length;
  const hi = (k: number) => (useClose ? c[k].c : c[k].h);
  const lo = (k: number) => (useClose ? c[k].c : c[k].l);
  for (let i = w; i < n; i++) {
    // the newest bars cannot have a full right-hand window yet: they are provisional (live) pivots
    const right = Math.min(w, n - 1 - i);
    let isH = true;
    let isL = true;
    for (let k = i - w; k <= i + right && (isH || isL); k++) {
      if (k === i) continue;
      if (k < i ? hi(k) > hi(i) : hi(k) >= hi(i)) isH = false;
      if (k < i ? lo(k) < lo(i) : lo(k) <= lo(i)) isL = false;
    }
    const live = right < w;
    if (isH) out.push({ i, price: hi(i), type: "H", live });
    if (isL) out.push({ i, price: lo(i), type: "L", live });
  }
  return out;
}

/** Point types from the ORDER of the sketch estimates only (local maxima = highs, local minima = lows). */
function pointTypes(p: PdfPattern): PointType[] {
  const n = p.points.length;
  return p.points.map((pt, j) => {
    if (p.types?.[pt.id]) return p.types[pt.id];
    const e = pt.est;
    if (e === null) return "any";
    const prev = j > 0 ? p.points[j - 1].est : null;
    const next = j + 1 < n ? p.points[j + 1].est : null;
    if (prev === null && next === null) return "any";
    if (prev === null) return next !== null && e > next ? "H" : "L";
    if (next === null) return e > prev ? "H" : "L";
    if (e > prev && e > next) return "H";
    if (e < prev && e < next) return "L";
    return "any";
  });
}

/* ------------------------------------------------------------------ evaluation */

export interface BoundPoint {
  id: string;
  index: number;
  price: number;
  live: boolean;
}

interface Ctx {
  tol: number;
  candles: Candle[];
}

const opText: Record<PdfOp, string> = {
  gt: ">",
  lt: "<",
  equal_within_tolerance: "≈",
  on_line_within_tolerance: "on line",
  candle_direction: "is",
};

function relText(r: PdfRel): string {
  if (r.op === "on_line_within_tolerance" && Array.isArray(r.right)) return `${r.left} on line ${r.right[0]}–${r.right[1]}`;
  if (r.op === "candle_direction") return `${r.left} is ${r.right}`;
  return `${r.left} ${opText[r.op]} ${r.right}`;
}

type Resolver = (operand: string) => { index: number; price: number } | null;

function evalRel(r: PdfRel, res: Resolver, ctx: Ctx): boolean | null {
  if (r.op === "candle_direction") {
    const a = res(r.left);
    if (!a) return null;
    const k = ctx.candles[a.index];
    if (!k) return null;
    return r.right === "bullish" ? k.c > k.o : r.right === "bearish" ? k.c < k.o : null;
  }
  if (r.op === "on_line_within_tolerance") {
    if (!Array.isArray(r.right)) return null;
    const P = res(r.left);
    const A0 = res(r.right[0]);
    const B0 = res(r.right[1]);
    if (!P || !A0 || !B0 || B0.index === A0.index) return null;
    const slope = (B0.price - A0.price) / (B0.index - A0.index);
    const at = A0.price + slope * (P.index - A0.index);
    return Math.abs(P.price - at) <= ctx.tol;
  }
  const a = res(r.left);
  const b = res(r.right as string);
  if (!a || !b) return null;
  if (r.op === "gt") return a.price > b.price;
  if (r.op === "lt") return a.price < b.price;
  return Math.abs(a.price - b.price) <= ctx.tol;
}

/* ------------------------------------------------------------------ binders */

interface Binding {
  points: BoundPoint[];
  complete: boolean;
}

const NODE_BUDGET = 3000;
const MAX_SPAN = 260;
const LOOKBACK_PIVOTS = 70;
/** A drawing whose newest point is older than this many candles is history, not a live structure. */
const RECENT_BARS = 80;
/** Swing window (bars each side) — the sketches show major swings, not every wiggle. */
const SWING_WINDOW = 3;

/** Clean alternating zigzag: consecutive pivots of one type collapse to the more extreme one. */
function zigzagOf(piv: Pivot[]): Pivot[] {
  const z: Pivot[] = [];
  for (const q of piv) {
    const last = z[z.length - 1];
    if (last && last.type === q.type) {
      if (q.type === "H" ? q.price >= last.price : q.price <= last.price) z[z.length - 1] = q;
    } else z.push(q);
  }
  return z;
}

function bindPivots(p: PdfPattern, piv: Pivot[], ctx: Ctx): Binding | null {
  const z = zigzagOf(piv);
  const types = pointTypes(p);
  const n = p.points.length;
  const required = p.rel.filter((r) => r.required);
  let best: Binding | null = null;
  let bestPartial: Binding | null = null;
  let nodes = 0;

  const resolverFor = (bound: BoundPoint[]): Resolver => {
    const map = new Map(bound.map((b) => [b.id, b]));
    return (o) => {
      const b = map.get(o) ?? map.get(o.split(".")[0]);
      return b ? { index: b.index, price: b.price } : null;
    };
  };

  const consistent = (bound: BoundPoint[]): boolean => {
    const res = resolverFor(bound);
    for (const r of required) if (evalRel(r, res, ctx) === false) return false;
    return true;
  };

  /**
   * The next drawn point is the next zigzag vertex. Where the drawing has two points of the same type in a
   * row (for example a high followed by a higher high), the opposite vertex between them is skipped once.
   * Points whose type the sketch leaves open may take either of the next two vertices.
   */
  const candidates = (from: number, type: PointType): number[] => {
    const out: number[] = [];
    const v1 = from + 1;
    const v2 = from + 2;
    if (v1 < z.length && z[v1].i - z[from].i <= MAX_SPAN && (type === "any" || z[v1].type === type)) out.push(v1);
    if (v2 < z.length && z[v2].i - z[from].i <= MAX_SPAN && (type === "any" || (z[v2].type === type && z[v1].type !== type))) out.push(v2);
    return out;
  };

  const better = (a: Binding, b: Binding | null) => {
    if (!b) return true;
    const la = a.points[a.points.length - 1].index;
    const lb = b.points[b.points.length - 1].index;
    if (la !== lb) return la > lb;
    return a.points[0].index > b.points[0].index;
  };

  const dfs = (j: number, prevK: number, bound: BoundPoint[]) => {
    if (nodes++ > NODE_BUDGET) return;
    if (j === n) {
      const b = { points: [...bound], complete: true };
      if (better(b, best)) best = b;
      return;
    }
    if (j === n - 1) {
      const partial = { points: [...bound], complete: false };
      if (better(partial, bestPartial)) bestPartial = partial;
    }
    for (const k of candidates(prevK, types[j])) {
      const q = z[k];
      bound.push({ id: p.points[j].id, index: q.i, price: q.price, live: q.live });
      if (consistent(bound)) dfs(j + 1, k, bound);
      bound.pop();
      if (nodes > NODE_BUDGET) return;
    }
  };

  const start = Math.max(0, z.length - LOOKBACK_PIVOTS);
  for (let k0 = z.length - 1; k0 >= start; k0--) {
    const q = z[k0];
    if (types[0] !== "any" && q.type !== types[0]) continue;
    const bound: BoundPoint[] = [{ id: p.points[0].id, index: q.i, price: q.price, live: q.live }];
    if (!consistent(bound)) continue;
    dfs(1, k0, bound);
    if (nodes > NODE_BUDGET) break;
  }
  return best ?? bestPartial;
}

const FIELD: Record<string, keyof Candle> = { o: "o", h: "h", l: "l", c: "c", open: "o", high: "h", low: "l", close: "c" };

function bindCandles(p: PdfPattern, c: Candle[], ctx: Ctx): Binding | null {
  const fields = p.fields ?? {};
  const width = Math.max(...Object.values(fields).map((f) => f[0])) + 1;
  const required = p.rel.filter((r) => r.required);
  const resolverAt = (s: number): Resolver => (o) => {
    const [base, dotted] = o.split(".");
    const f = fields[o] ?? fields[base];
    if (!f) return null;
    const k = c[s + f[0]];
    if (!k) return null;
    const fieldName = dotted ? FIELD[dotted] : f[1] === "*" ? "c" : FIELD[f[1]];
    if (!fieldName) return null;
    const v = k[fieldName];
    return typeof v === "number" ? { index: s + f[0], price: v } : null;
  };
  for (let s = c.length - width; s >= Math.max(0, c.length - 400); s--) {
    const res = resolverAt(s);
    let ok = true;
    for (const r of required) {
      if (evalRel(r, res, ctx) !== true) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    const points: BoundPoint[] = p.points.map((pt) => {
      const r = res(pt.id) ?? { index: s + (fields[pt.id]?.[0] ?? 0), price: c[s + (fields[pt.id]?.[0] ?? 0)].c };
      return { id: pt.id, index: r.index, price: r.price, live: false };
    });
    return { points, complete: true };
  }
  return null;
}

/* ------------------------------------------------------------------ output */

export type PdfStatus = "MATCHED" | "FORMING" | "UNKNOWN";

export interface PdfCheck {
  id: string;
  text: string;
  required: boolean;
  source: string;
  state: "pass" | "fail" | "pending";
}

export interface PdfMatch {
  id: string;
  name: string;
  page: number;
  variant: string;
  direction: PdfDirection;
  status: PdfStatus;
  /** why the status is what it is, in plain words */
  statusNote: string;
  timeframe: string | null;
  points: (BoundPoint & { label: string; time: number | null })[];
  checks: PdfCheck[];
  annotations: DrawingAnnotation[];
  unresolved: string[];
  dup: string | null;
  verification: string;
  captionMismatch: boolean;
  lastIndex: number;
}

export interface PdfScan {
  matches: PdfMatch[];
  /** tolerance used for ≈ / on-line checks, in ATR; null = unset (results stay UNKNOWN) */
  toleranceAtr: number | null;
  atr: number;
  candles: number;
  patternsEvaluated: number;
}

export interface PdfScanOptions {
  timeframe: Timeframe;
  /** tolerance for equal / on-line checks in ATR units; null leaves tolerance-dependent results UNKNOWN */
  toleranceAtr: number | null;
  /** unfinished candle, so the last point can bind to the live bar */
  forming?: Candle;
  /** restrict to some pattern ids (tests) */
  only?: string[];
}

/** Default tolerance offered by the scanner UI. It is an assumption, which is why it is editable and shown. */
export const DEFAULT_TOLERANCE_ATR = 0.1;
/** Provisional width used only to look for candidates while the tolerance is unset; such results stay UNKNOWN. */
const PROVISIONAL_TOLERANCE_ATR = 0.25;

const needsTolerance = (p: PdfPattern) => p.rel.some((r) => r.required && (r.op === "equal_within_tolerance" || r.op === "on_line_within_tolerance"));

function labelFor(p: PdfPattern, id: string): string {
  if (p.place?.[id] !== undefined) return p.place[id];
  return p.labels.includes(id) ? id : "";
}

function buildAnnotations(p: PdfPattern, b: Binding, candles: Candle[], tf: Timeframe, status: PdfStatus, notes: string[]): DrawingAnnotation[] {
  const out: DrawingAnnotation[] = [];
  const color: DrawingAnnotation["colorRole"] = p.dir === "bullish" ? "buy" : p.dir === "bearish" ? "sell" : "ink";
  const map = new Map(b.points.map((x) => [x.id, x]));
  const anchorOf = (id: string) => {
    const [base, dotted] = id.split(".");
    const bp = map.get(id) ?? map.get(base);
    if (!bp) return null;
    let price = bp.price;
    if (dotted && FIELD[dotted]) {
      const k = candles[bp.index];
      const v = k?.[FIELD[dotted]];
      if (typeof v === "number") price = v;
    }
    return { index: bp.index, time: candles[bp.index]?.t ?? null, price };
  };
  const base = {
    strategyId: "DISCRETIONARY_VISUAL_OVERLAY" as const,
    setupId: `pdf:${p.id}`,
    timeframe: tf,
    lifecycle: "ACTIVE" as const,
    confirmed: status === "MATCHED",
    colorRole: color,
    purpose: `${p.name} (p. ${p.page})`,
  };
  const title = p.labels[0] ?? p.name;

  for (const l of p.lines) {
    const anchors = l.anchors.map(anchorOf);
    if (l.type === "horizontal") {
      const a0 = anchors[0];
      if (!a0) continue;
      out.push({ ...base, id: `pdf:${p.id}:line:${l.anchors[0]}`, type: "HORIZONTAL_LINE", category: "levels", label: l.label ?? title, anchors: [a0], style: status === "MATCHED" ? "solid" : "dashed" });
    } else if (l.type === "trendline") {
      const a0 = anchors[0];
      const a1 = anchors[1];
      if (!a0 || !a1 || a1.index === a0.index) {
        notes.push(`Trendline ${l.anchors.join("-")}: second anchor is not marked on the drawing, so no line is drawn.`);
        continue;
      }
      out.push({ ...base, id: `pdf:${p.id}:tl:${l.anchors.join("-")}`, type: "EXTENDED_TRENDLINE", category: "trendlines", label: l.label ?? "TL", anchors: [a0, a1], slope: (a1.price - a0.price) / (a1.index - a0.index), style: status === "MATCHED" ? "solid" : "dashed" });
    } else {
      notes.push(`${l.type.replace("_", " ")} through ${l.anchors.join("-")} is a discretionary tool with no stated geometry; not drawn.`);
    }
  }
  for (const z of p.zones) {
    const anchors = z.anchors.map(anchorOf).filter((a): a is NonNullable<typeof a> => !!a);
    if (anchors.length < 2) {
      notes.push(`Zone at ${z.anchors.join("-")} has no second edge on the drawing, so its width is unresolved; not drawn.`);
      continue;
    }
    const prices = anchors.map((a) => a.price);
    out.push({ ...base, id: `pdf:${p.id}:zone:${z.anchors.join("-")}`, type: "ZONE", category: "zones", label: z.label ?? title, anchors: [anchors.reduce((m, a) => (a.index < m.index ? a : m))], top: Math.max(...prices), bottom: Math.min(...prices) });
  }
  // the traced path: every structural point in the drawing's own order, joined like the sketch
  if (p.binder === "pivots") {
    for (let k = 1; k < b.points.length; k++) {
      const a0 = anchorOf(b.points[k - 1].id);
      const a1 = anchorOf(b.points[k].id);
      if (!a0 || !a1 || a1.index === a0.index) continue;
      out.push({ ...base, id: `pdf:${p.id}:path:${k}`, type: "DIAGONAL_LINE", category: "structure", label: "", anchors: [a0, a1], style: status === "MATCHED" ? "solid" : "dashed" });
    }
  }
  for (const bp of b.points) {
    const a = anchorOf(bp.id);
    if (!a) continue;
    const original = labelFor(p, bp.id);
    // point id as on the traced sheets, plus the drawing's own label when it has one
    const label = original && original !== bp.id ? `${bp.id} · ${original}` : bp.id;
    out.push({ ...base, id: `pdf:${p.id}:pt:${bp.id}`, type: p.binder === "candles" ? "CANDLE_HIGHLIGHT" : "STRUCTURAL_POINT", category: "structure", label, anchors: [a] });
  }
  return out;
}

/**
 * The drawing the scanner paints when the user has not picked one: the matched drawing with the most
 * required conditions (the most specific reading of the chart), newest first; else the newest forming one.
 */
export function pickDefaultMatch(matches: PdfMatch[]): PdfMatch | null {
  const score = (m: PdfMatch) => (m.status === "MATCHED" ? 1_000_000 : m.status === "FORMING" ? 500_000 : 0) + m.checks.filter((c) => c.required).length * 1000 + Math.min(999, m.lastIndex);
  let best: PdfMatch | null = null;
  for (const m of matches) if (m.status !== "UNKNOWN" && (!best || score(m) > score(best))) best = m;
  return best;
}

/** Runs every implemented drawing against the candles of one timeframe. */
export function scanPdfPatterns(candles: Candle[], opts: PdfScanOptions): PdfScan {
  const n = candles.length;
  const atrArr = n ? atrSeries(candles) : [0];
  const atr = atrArr[atrArr.length - 1] || 0;
  const tolSet = opts.toleranceAtr !== null && Number.isFinite(opts.toleranceAtr);
  const tolAtr = tolSet ? (opts.toleranceAtr as number) : PROVISIONAL_TOLERANCE_ATR;
  const result: PdfScan = { matches: [], toleranceAtr: tolSet ? (opts.toleranceAtr as number) : null, atr, candles: n, patternsEvaluated: 0 };
  if (n < 30 || !(atr > 0)) return result;
  const ctx: Ctx = { tol: tolAtr * atr, candles };

  const live = opts.forming ?? candles[n - 1];
  const liveIndex = opts.forming ? n : n - 1;
  const series = opts.forming ? [...candles, opts.forming] : candles;
  const pivotCache = new Map<string, Pivot[]>();
  const pivotsFor = (useClose: boolean) => {
    const key = useClose ? "c" : "hl";
    let piv = pivotCache.get(key);
    if (!piv) {
      piv = findPivots(candles, useClose);
      if (opts.forming) {
        // the unfinished candle can be the newest point of a drawing
        piv.push({ i: liveIndex, price: useClose ? live.c : live.h, type: "H", live: true });
        piv.push({ i: liveIndex, price: useClose ? live.c : live.l, type: "L", live: true });
      }
      pivotCache.set(key, piv);
    }
    return piv;
  };

  for (const p of PDF_PATTERNS) {
    if (opts.only && !opts.only.includes(p.id)) continue;
    result.patternsEvaluated++;
    const binding = p.binder === "candles" ? bindCandles(p, candles, ctx) : bindPivots(p, pivotsFor(isLineVariant(p.variant)), ctx);
    if (!binding) continue;
    if (n - 1 - binding.points[binding.points.length - 1].index > RECENT_BARS) continue;

    const map = new Map(binding.points.map((x) => [x.id, x]));
    const res: Resolver = (o) => {
      const [baseId, dotted] = o.split(".");
      const bp = map.get(o) ?? map.get(baseId);
      if (!bp) return null;
      if (dotted && FIELD[dotted]) {
        const v = series[bp.index]?.[FIELD[dotted]];
        if (typeof v === "number") return { index: bp.index, price: v };
      }
      return { index: bp.index, price: bp.price };
    };
    const checks: PdfCheck[] = p.rel.map((r) => {
      const v = evalRel(r, res, ctx);
      return { id: r.id, text: relText(r), required: r.required, source: r.source, state: v === null ? "pending" : v ? "pass" : "fail" };
    });
    const tolNeeded = needsTolerance(p);
    let status: PdfStatus;
    let statusNote: string;
    const lastId = p.points[p.points.length - 1].id;
    if (!binding.complete) {
      status = "FORMING";
      statusNote = `Every point except ${lastId} is on the chart; ${lastId} has not printed yet.`;
    } else if (tolNeeded && !tolSet) {
      status = "UNKNOWN";
      statusNote = "This drawing needs a tolerance for its ≈ / on-line checks and none is set (the PDF gives none). Set one in the scanner to evaluate it.";
    } else {
      status = "MATCHED";
      statusNote = binding.points.some((x) => x.live)
        ? "All drawn conditions hold, with the last point on the live candle. Structure only, not a trade."
        : "All drawn conditions hold on closed candles. Structure only, not a trade.";
    }
    const notes: string[] = [];
    const annotations = buildAnnotations(p, binding, series, opts.timeframe, status, notes);
    const unresolved = [...p.unresolved, ...notes];
    if (p.entry.length) unresolved.push(`Entry text on the drawing: "${p.entry.join("; ")}" — shown for reference, not evaluated.`);
    result.matches.push({
      id: p.id,
      name: p.name,
      page: p.page,
      variant: p.variant,
      direction: p.dir,
      status,
      statusNote,
      timeframe: p.timeframe,
      points: binding.points.map((x) => ({ ...x, label: labelFor(p, x.id), time: series[x.index]?.t ?? null })),
      checks,
      annotations,
      unresolved,
      dup: p.dup,
      verification: p.verification,
      captionMismatch: p.captionMismatch,
      lastIndex: binding.points[binding.points.length - 1].index,
    });
  }
  const rank: Record<PdfStatus, number> = { MATCHED: 0, FORMING: 1, UNKNOWN: 2 };
  result.matches.sort((a, b) => rank[a.status] - rank[b.status] || b.lastIndex - a.lastIndex || a.page - b.page);
  return result;
}
