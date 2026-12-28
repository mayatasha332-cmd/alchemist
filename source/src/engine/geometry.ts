import type { Candle, KillZone } from "./types";

/**
 * All geometry is written for the BUY side only. Sells are evaluated on a price-mirrored
 * copy of the chart, so both directions always obey exactly the same rules.
 */
export const mirror = (c: Candle[]): Candle[] => c.map((k) => ({ o: -k.o, h: -k.l, l: -k.h, c: -k.c, t: k.t, v: k.v }));

export function atrSeries(c: Candle[], n = 14): number[] {
  const out: number[] = [];
  let a = 0;
  for (let i = 0; i < c.length; i++) {
    const tr = i ? Math.max(c[i].h - c[i].l, Math.abs(c[i].h - c[i - 1].c), Math.abs(c[i].l - c[i - 1].c)) : c[i].h - c[i].l;
    a = i < n ? (a * i + tr) / (i + 1) : (a * (n - 1) + tr) / n;
    out.push(a);
  }
  return out;
}

export interface Swing {
  i: number;
  p: number;
  type: "H" | "L";
  confirmed: number;
}

/** 4.1: extremum over (L, R). A swing exists only from bar i+R, never earlier. */
export function swings(c: Candle[], L: number, R: number): Swing[] {
  const out: Swing[] = [];
  for (let i = L; i + R < c.length; i++) {
    let hi = true;
    let lo = true;
    for (let k = i - L; k <= i + R; k++) {
      if (k === i) continue;
      if (k < i ? c[k].h > c[i].h : c[k].h >= c[i].h) hi = false;
      if (k < i ? c[k].l < c[i].l : c[k].l <= c[i].l) lo = false;
    }
    if (hi) out.push({ i, p: c[i].h, type: "H", confirmed: i + R });
    if (lo) out.push({ i, p: c[i].l, type: "L", confirmed: i + R });
  }
  return out;
}

/** Alternating high/low sequence, keeping the more extreme of repeated types. */
export function zigzag(s: Swing[]): Swing[] {
  const out: Swing[] = [];
  for (const x of s) {
    const last = out[out.length - 1];
    if (last && last.type === x.type) {
      if (x.type === "H" ? x.p >= last.p : x.p <= last.p) out[out.length - 1] = x;
    } else out.push(x);
  }
  return out;
}

export interface TrendLine {
  i1: number;
  p1: number;
  i2: number;
  p2: number;
  slope: number;
  side: "L" | "H";
  touches: number;
  brokenAt: number | null;
  at: (i: number) => number;
}

/** 4.2: anchored rays with purity, touches, and one body break allowed (breakout / retest role). */
export function trendlines(c: Candle[], sw: Swing[], atr: number[]): TrendLine[] {
  const n = c.length;
  const now = n - 1;
  const out: (TrendLine & { score: number })[] = [];
  for (const side of ["L", "H"] as const) {
    const pts = sw.filter((s) => s.type === side).slice(-22);
    const sgn = side === "L" ? 1 : -1;
    for (let a = 0; a < pts.length; a++) {
      for (let b = a + 1; b < pts.length; b++) {
        const A = pts[a];
        const B = pts[b];
        if (B.i - A.i < 5) continue;
        const slope = (B.p - A.p) / (B.i - A.i);
        if (Math.abs(B.p - A.p) < 0.5 * atr[now]) continue;
        const at = (i: number) => A.p + slope * (i - A.i);
        let pure = true;
        for (let k = A.i + 1; k < B.i && pure; k++) {
          const wick = side === "L" ? c[k].l : c[k].h;
          if (sgn * (wick - at(k)) < -0.05 * atr[k]) pure = false;
        }
        if (!pure) continue;
        let brokenAt: number | null = null;
        let dead = false;
        let touches = 2;
        let lastTouch = B.i;
        for (let k = B.i + 1; k < n && !dead; k++) {
          const d = sgn * (c[k].c - at(k));
          if (brokenAt === null) {
            if (d < -0.05 * atr[k]) brokenAt = k;
            else {
              const wick = side === "L" ? c[k].l : c[k].h;
              if (Math.abs(wick - at(k)) <= 0.15 * atr[k] && k - lastTouch >= 3) {
                touches++;
                lastTouch = k;
              }
            }
          } else if (d > 0.25 * atr[k]) dead = true;
        }
        if (dead || Math.abs(at(now) - c[now].c) > 12 * atr[now]) continue;
        const score =
          touches * 3 + Math.min(4, (B.i - A.i) / 12) - (now - B.i) / 40 - (brokenAt === null ? 0 : (now - brokenAt) / 25);
        out.push({ i1: A.i, p1: A.p, i2: B.i, p2: B.p, slope, side, touches, brokenAt, at, score });
      }
    }
  }
  out.sort((a, b) => b.score - a.score);
  const kept: TrendLine[] = [];
  for (const l of out) {
    const dup = kept.some(
      (k) => Math.abs(k.at(now) - l.at(now)) < 0.3 * atr[now] && Math.abs(k.slope - l.slope) < 0.04 * atr[now],
    );
    if (!dup) kept.push(l);
    if (kept.length >= 10) break;
  }
  return kept;
}

export interface SupportLevel {
  kind: "V" | "RBS";
  price: number;
  from: number;
  /** wick extreme that protects the level */
  extreme: number;
  /** RBS only: bar whose body broke the old resistance, and how strong that body was in ATR */
  breakAt?: number;
  breakBody?: number;
  touchedAt: number | null;
}

/** Classic V supports and Classic A resistances flipped to RBS. Levels sit on closes, not wicks. */
export function supportLevels(c: Candle[], atr: number[]): SupportLevel[] {
  const n = c.length;
  const out: SupportLevel[] = [];
  for (let i = 3; i < n - 2; i++) {
    const near = c.slice(Math.max(0, i - 3), Math.min(n, i + 4));
    // Classic V: bearish candle, then a bullish one, closing over its high within two bars (4.7)
    if (c[i].c < c[i].o && c[i + 1].c > c[i + 1].o && near.every((k) => k.c >= c[i].c)) {
      const j = [i + 1, i + 2].find((k) => k < n && c[k].c > c[i].h);
      if (j !== undefined) {
        const price = c[i].c;
        let touchedAt: number | null = null;
        let alive = true;
        for (let k = j + 1; k < n && alive; k++) {
          if (c[k].c < price - 0.05 * atr[k]) alive = false;
          else if (touchedAt === null && c[k].l <= price + 0.1 * atr[k]) touchedAt = k;
        }
        if (alive) {
          const extreme = Math.min(
            ...c.slice(Math.max(0, i - 1), j + 1).map((k) => k.l),
            ...(touchedAt !== null ? c.slice(touchedAt).map((k) => k.l) : []),
          );
          out.push({ kind: "V", price, from: i, extreme, touchedAt });
        }
      }
    }
    // Classic A: bullish candle, then a bearish one, closing under its low within two bars
    if (c[i].c > c[i].o && c[i + 1].c < c[i + 1].o && near.every((k) => k.c <= c[i].c)) {
      const j = [i + 1, i + 2].find((k) => k < n && c[k].c < c[i].l);
      if (j === undefined) continue;
      const price = c[i].c;
      let breakAt = -1;
      for (let k = j + 1; k < n; k++)
        if (c[k].c > price + 0.05 * atr[k]) {
          breakAt = k;
          break;
        }
      if (breakAt < 0) continue;
      let touchedAt: number | null = null;
      let alive = true;
      for (let k = breakAt + 1; k < n && alive; k++) {
        if (c[k].c < price - 0.05 * atr[k]) alive = false;
        else if (touchedAt === null && c[k].l <= price + 0.1 * atr[k]) touchedAt = k;
      }
      if (!alive) continue;
      const lows = c.slice(Math.max(j, breakAt - 8), breakAt + 1).map((k) => k.l);
      const extreme = Math.min(...lows, ...(touchedAt !== null ? c.slice(touchedAt).map((k) => k.l) : []));
      out.push({
        kind: "RBS",
        price,
        from: i,
        extreme,
        breakAt,
        breakBody: (c[breakAt].c - c[breakAt].o) / atr[breakAt],
        touchedAt,
      });
    }
  }
  return out;
}

export interface QM {
  L1: Swing;
  H1: Swing;
  L2: Swing;
  bms: number;
  H2: { i: number; p: number };
  displacement: number;
  touchedAt: number | null;
}

/** Page 5 / Engine 3: left shoulder, lower head, then a body close above the high between them. */
export function bullishQMs(c: Candle[], z: Swing[], atr: number[]): QM[] {
  const out: QM[] = [];
  const n = c.length;
  for (let k = 0; k + 2 < z.length; k++) {
    const [L1, H1, L2] = [z[k], z[k + 1], z[k + 2]];
    if (L1.type !== "L" || L2.p >= L1.p) continue;
    let bms = -1;
    for (let i = L2.i + 1; i < n; i++) {
      if (c[i].c < L2.p) break;
      if (c[i].c > H1.p) {
        bms = i;
        break;
      }
    }
    if (bms < 0) continue;
    let alive = true;
    let touchedAt: number | null = null;
    let H2 = { i: bms, p: c[bms].h };
    for (let i = bms + 1; i < n; i++) {
      if (c[i].c < L2.p) {
        alive = false;
        break;
      }
      if (touchedAt === null && c[i].h > H2.p) H2 = { i, p: c[i].h };
      if (touchedAt === null && c[i].l <= L1.p + 0.1 * atr[i]) touchedAt = i;
    }
    if (!alive) continue;
    const body = Math.max(...c.slice(L2.i, bms + 1).map((b, q) => (b.c - b.o) / atr[L2.i + q]));
    out.push({ L1, H1, L2, bms, H2, displacement: body, touchedAt });
  }
  return out;
}

export interface Shift {
  i: number;
  level: number;
  origin: number;
}

/** 4.4: latest body close above the last confirmed swing high, still standing. */
export function bullishShift(c: Candle[], sw: Swing[], from = 0): Shift | null {
  for (let k = c.length - 1; k >= Math.max(from, 1); k--) {
    let ref: Swing | null = null;
    for (const s of sw) if (s.type === "H" && s.confirmed < k) ref = s;
    if (!ref || !(c[k].c > ref.p && c[k - 1].c <= ref.p)) continue;
    let origin = ref.i;
    for (let i = ref.i; i <= k; i++) if (c[i].l < c[origin].l) origin = i;
    const held = c.slice(k + 1).every((b) => b.c >= c[origin].l);
    if (held) return { i: k, level: ref.p, origin };
    return null;
  }
  return null;
}

export interface PinkZone {
  price: number;
  top: number;
  bottom: number;
  from: "CE_FVG" | "WICK_05" | "ORDER_BLOCK";
  i: number;
}

/**
 * 4.6 refinement. The blueprint's FVG inequality is written the wrong way round: a bullish gap
 * is low[t] > high[t-2]. That standard definition is used here.
 */
export function pinkZone(c: Candle[], s: Shift): PinkZone | null {
  for (let i = Math.min(c.length - 1, s.i + 1); i >= Math.max(2, s.origin + 1); i--) {
    const gapLow = c[i - 2].h;
    const gapHigh = c[i].l;
    if (gapHigh > gapLow && c.slice(i + 1).every((b) => b.c >= gapLow))
      return { price: (gapLow + gapHigh) / 2, top: gapHigh, bottom: gapLow, from: "CE_FVG", i: i - 1 };
  }
  const o = c[s.origin];
  const bodyLow = Math.min(o.o, o.c);
  if (bodyLow - o.l > 0.3 * (o.h - o.l))
    return { price: (bodyLow + o.l) / 2, top: bodyLow, bottom: o.l, from: "WICK_05", i: s.origin };
  for (let i = s.i; i >= Math.max(0, s.origin - 3); i--)
    if (c[i].c < c[i].o) return { price: (c[i].o + c[i].c) / 2, top: c[i].o, bottom: c[i].c, from: "ORDER_BLOCK", i };
  return null;
}

/** 4.7 bullish engulfing: takes out the whole previous candle, wick included. */
export function engulfing(c: Candle[], i: number, tol: number): boolean {
  if (i < 1) return false;
  const p = c[i - 1];
  const k = c[i];
  return p.c < p.o && k.c > k.o && k.c >= p.h && k.o <= p.c + tol;
}

export interface Pool {
  price: number;
  from: number;
  label: string;
}
export interface Sweep {
  pool: Pool;
  at: number;
  extreme: number;
  label: string;
  runaway: boolean;
}

/**
 * 4.5 plus failure filter 1: wick through the pool and a close back; two closes outside = runaway.
 *
 * DEBUGGED: Previously `runaway = true` persisted across ALL older broken pools in the lookback
 * window, falsely invalidating valid QM / Classic V / RBS setups that formed AFTER a downward
 * expansion. Now `runaway` is only reported when NO valid recent sweep exists AND the most recent
 * breakdown occurred within the last 6 bars without reclaiming the pool.
 */
export function sellsideSweep(c: Candle[], pools: Pool[], lookback: number): { sweep: Sweep | null; runaway: boolean } {
  const n = c.length;
  let best: Sweep | null = null;
  let latestBreakAt = -1;

  for (const pool of pools) {
    let hit = -1;
    for (let k = Math.max(0, pool.from); k < n; k++) {
      if (c[k].l < pool.price) {
        hit = k;
        break;
      }
    }
    if (hit < 0 || hit < n - lookback) continue;
    let outside = 0;
    let back = -1;
    let extreme = c[hit].l;
    for (let k = hit; k < n; k++) {
      extreme = Math.min(extreme, c[k].l);
      if (c[k].c >= pool.price) {
        back = k;
        break;
      }
      if (++outside >= 2) break;
    }
    if (outside >= 2) {
      if (hit > latestBreakAt) latestBreakAt = hit;
      continue;
    }
    if (back < 0) continue;
    if (c.slice(back + 1).some((k) => k.c < extreme)) continue;
    if (!best || back > best.at) best = { pool, at: back, extreme, label: pool.label, runaway: false };
  }

  const recentUnrecoveredBreak = best === null && latestBreakAt >= Math.max(0, n - 6);
  return { sweep: best, runaway: recentUnrecoveredBreak };
}

/** New York wall-clock kill zones, daylight saving handled by the time zone database. */
export function killZone(now: Date): KillZone {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const v = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const m = v("hour") * 60 + v("minute");
  if (m >= 120 && m < 300) return "LONDON_OPEN";
  if (m >= 420 && m < 600) return "NY_AM_KILLZONE";
  if (m >= 810 && m < 960) return "NY_PM_KILLZONE";
  return "OUT_OF_SESSION";
}
