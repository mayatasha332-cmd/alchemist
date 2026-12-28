import {
  atrSeries,
  bullishQMs,
  bullishShift,
  engulfing,
  killZone,
  mirror,
  pinkZone,
  sellsideSweep,
  supportLevels,
  swings,
  trendlines,
  zigzag,
  type PinkZone,
  type Pool,
  type Sweep,
  type TrendLine,
} from "./geometry";
import { market } from "./markets";
import type {
  Analysis,
  Candle,
  ClassicCheck,
  Dot,
  EngineId,
  EngineInput,
  KillZone,
  Level,
  Line,
  Mark,
  PoiType,
  Setup,
  Status,
} from "./types";

export const ENGINE_NAMES: Record<EngineId, string> = {
  ENGINE_1_CLASSIC_VA: "Classic V / Classic A",
  ENGINE_2_RBS_SBR: "RBS / SBR retest",
  ENGINE_3_CLASSIC_QM: "Quasimodo",
  ENGINE_4_QMX_CONFLUENCE: "QMX: Quasimodo at a trendline cross",
  ENGINE_5_TWO_TL_POI_CONFLUENCE: "Two trendlines at a level",
  MASTER_COMPOSITE_MODEL: "Master institutional model",
};

export const X_TOLERANCE = 0.15;
export const VERTEX_TOLERANCE = 0.2;
/** Candles after a trendline break during which its first retest still counts as a retest (assumed value). */
export const RETEST_WINDOW = 40;
/** A target closer than this to the entry is noise, not liquidity (assumed value). */
export const MIN_TARGET_ATR = 1;

interface Ctx {
  c: Candle[];
  atr: number[];
  now: number;
  A: number;
  price: number;
  macro: Candle[];
  entry: Candle[] | null;
  isBuy: boolean;
  lines: TrendLine[];
  sweep: Sweep | null;
  runaway: boolean;
  activeWick: boolean;
  rangeHigh: number;
  rangeLow: number;
  setupRangeHigh: number;
  targets: Pool[];
  zone: KillZone | null;
  friction: number;
}

interface Draft {
  engine: EngineId;
  poiType: PoiType;
  poi: number;
  stop: number;
  touchedAt: number | null;
  checks: ClassicCheck[];
  marks: Mark[];
  dots: Dot[];
  confirmation: string;
  needShift?: boolean;
  targetOverride?: { price: number; label: string };
}

function buildCtx(input: EngineInput, isBuy: boolean): Ctx {
  const f = (k: Candle[]) => (isBuy ? k : mirror(k));
  const c = f(input.setup);
  const atr = atrSeries(c);
  const now = c.length - 1;
  const hasMacro = !!input.macro && input.macro.length >= 30;
  const macro = hasMacro ? f(input.macro as Candle[]) : c;
  const price = (isBuy ? 1 : -1) * (input.price ?? input.setup[now].c);
  const mA = atrSeries(macro);
  const mSw = swings(macro, 5, 5);
  const sw = swings(c, 5, 5);
  const tag = (s: { p: number }, all: { p: number }[], one: string, many: string, aVal: number) =>
    all.filter((o) => Math.abs(o.p - s.p) <= 0.1 * aVal).length > 1 ? many : one;

  const lows = mSw.filter((s) => s.type === "L");
  const highs = mSw.filter((s) => s.type === "H");
  const poolsLow: Pool[] = lows.map((s) => ({
    price: s.p,
    from: s.confirmed + 1,
    label: tag(s, lows, isBuy ? "SSL" : "BSL", isBuy ? "EQL" : "EQH", mA[macro.length - 1]),
  }));
  const poolsHigh: Pool[] = highs.map((s) => ({
    price: s.p,
    from: s.confirmed + 1,
    label: tag(s, highs, isBuy ? "BSL" : "SSL", isBuy ? "EQH" : "EQL", mA[macro.length - 1]),
  }));

  // DEBUGGED INTRADAY: evaluate sweeps on macro AND setup timeframe pools so H1/H4 intraday sweeps aren't dropped
  const setupLows = sw.filter((s) => s.type === "L");
  const setupHighs = sw.filter((s) => s.type === "H");
  const setupPoolsLow: Pool[] = setupLows.map((s) => ({
    price: s.p,
    from: s.confirmed + 1,
    label: tag(s, setupLows, isBuy ? "SSL" : "BSL", isBuy ? "EQL" : "EQH", atr[now]),
  }));
  const setupPoolsHigh: Pool[] = setupHighs.map((s) => ({
    price: s.p,
    from: s.confirmed + 1,
    label: tag(s, setupHighs, isBuy ? "BSL" : "SSL", isBuy ? "EQH" : "EQL", atr[now]),
  }));

  const macroSweep = sellsideSweep(macro, poolsLow, hasMacro ? 12 : 30);
  const setupSweep = hasMacro ? sellsideSweep(c, setupPoolsLow, 24) : { sweep: null, runaway: false };
  let sweep = setupSweep.sweep ?? macroSweep.sweep;
  let runaway = setupSweep.sweep || macroSweep.sweep ? false : macroSweep.runaway || setupSweep.runaway;

  // Previous day and week extremes need real timestamps, so they exist only on the live feed.
  if (input.daily && input.daily.length > 8 && input.setup[0].t) {
    const d = f(input.daily);
    const t0 = (input.daily[input.daily.length - 1].t as number) + 86400;
    const start = input.setup.findIndex((k) => (k.t as number) >= t0);
    if (start >= 0) {
      const pd = d[d.length - 1];
      const week = (t: number) => Math.floor((t / 86400 + 4) / 7);
      const current = week(input.setup[input.setup.length - 1].t as number);
      const wk = d.filter((k) => week(k.t as number) === current - 1);
      const own: Pool[] = [{ price: pd.l, from: start, label: isBuy ? "PDL" : "PDH" }];
      if (wk.length) own.push({ price: Math.min(...wk.map((k) => k.l)), from: start, label: isBuy ? "PWL" : "PWH" });
      const r = sellsideSweep(c, own, c.length);
      if (r.sweep) {
        sweep = r.sweep;
        runaway = false;
      } else {
        runaway ||= r.runaway;
      }
    }
  }

  const view = macro.slice(-120);
  const rangeHigh = Math.max(...view.map((k) => k.h));
  const rangeLow = Math.min(...view.map((k) => k.l));
  const setupView = c.slice(-120);
  const setupRangeHigh = Math.max(...setupView.map((k) => k.h));

  // DEBUGGED INTRADAY TP: include untouched setup-timeframe pools alongside macro pools, sorted nearest-first
  const untouchedMacro = poolsHigh.filter((p) => macro.slice(p.from).every((k) => k.h <= p.price));
  const untouchedSetup = hasMacro ? setupPoolsHigh.filter((p) => c.slice(p.from).every((k) => k.h <= p.price)) : [];
  const targets = [...untouchedSetup, ...untouchedMacro];
  // ACCURACY FIX (TP): the latest extreme cannot be a confirmed 5/5 swing yet, but it is still the nearest
  // untaken liquidity (for a retest after a break it is the breakout leg's own extreme). Without it the
  // target jumped to a far older pool and flattered the reward-to-risk.
  // It only counts when it is the extreme of the current leg (also the 12-bar extreme), never a lower
  // high printed inside a pullback.
  const recentFrom = Math.max(0, c.length - 5);
  let recentIdx = recentFrom;
  for (let k = recentFrom; k < c.length; k++) if (c[k].h > c[recentIdx].h) recentIdx = k;
  const legHigh = Math.max(...c.slice(Math.max(0, c.length - 12)).map((k) => k.h));
  const recent: Pool = { price: c[recentIdx].h, from: recentIdx, label: isBuy ? "recent high" : "recent low" };
  if (recent.price >= legHigh && !targets.some((p) => Math.abs(p.price - recent.price) <= 0.1 * atr[now])) targets.push(recent);
  targets.sort((a, b) => a.price - b.price);

  const forming = input.forming ? f([input.forming])[0] : null;
  const activeWick =
    !!forming &&
    [...poolsLow, ...(hasMacro ? setupPoolsLow : [])].some(
      (p) => forming.l < p.price && c[now].l >= p.price && price < p.price,
    );

  return {
    c,
    atr,
    now,
    A: atr[now],
    price,
    macro,
    isBuy,
    entry: input.entry && input.entry.length > 40 ? f(input.entry) : null,
    lines: trendlines(c, sw, atr),
    sweep,
    runaway,
    activeWick,
    rangeHigh,
    rangeLow,
    setupRangeHigh,
    targets,
    zone: input.zone ?? (input.now ? killZone(input.now) : null),
    friction: market(input.symbol)?.cost ?? 0,
  };
}

const lineMark = (l: TrendLine, now: number): Mark => ({
  i1: l.i1,
  p1: l.p1,
  i2: Math.max(now, l.i2),
  p2: l.at(Math.max(now, l.i2)),
  kind: "trendline",
});
const fmtAtr = (d: number) => `${d.toFixed(2)} ATR`;

/** 4.3: is a trendline at the level now, or about to arrive there? */
function crossCheck(x: Ctx, poi: number, lines: TrendLine[]): { check: ClassicCheck; line: TrendLine | null } {
  let best: TrendLine | null = null;
  let gap = Infinity;
  for (const l of lines) {
    const d = Math.abs(l.at(x.now) - poi) / x.A;
    if (d < gap) {
      gap = d;
      best = l;
    }
  }
  const base = { id: "x", label: "Trendline crosses the level [X]", tag: "PDF" as const };
  if (!best) {
    return {
      line: null,
      check: { ...base, state: "wait", detail: `No valid ${x.isBuy ? "descending" : "ascending"} trendline near this level.` },
    };
  }
  if (gap <= X_TOLERANCE) {
    return {
      line: best,
      check: {
        ...base,
        state: "pass",
        detail: `Line is ${fmtAtr(gap)} from the level (limit ${X_TOLERANCE}), ${best.touches} touches.`,
      },
    };
  }
  const bars = (poi - best.at(x.now)) / best.slope;
  const soon = bars > 0 && bars < 25;
  return {
    line: soon || gap < 1 ? best : null,
    check: {
      ...base,
      state: "wait",
      detail: soon
        ? `Line reaches the level in about ${Math.ceil(bars)} candles.`
        : `Nearest line is ${fmtAtr(gap)} away; it must be within ${X_TOLERANCE}.`,
    },
  };
}

/**
 * DEBUGGED INTRADAY LTF SHIFT:
 * Searches up to 180 entry bars (or aligned from `touchedAt` timestamp when available),
 * and returns the LTF origin low so refined stops never cross above refined entry.
 */
function shiftAfterTouch(
  x: Ctx,
  poi: number,
  touchedAt: number | null,
): { zone: PinkZone | null; found: boolean; originLow: number | null } {
  if (!x.entry) return { zone: null, found: false, originLow: null };
  const e = x.entry;
  const eA = atrSeries(e);
  let from = Math.max(0, e.length - 180);
  if (touchedAt !== null && x.c[touchedAt]?.t !== undefined && e[0]?.t !== undefined) {
    const tTouch = x.c[touchedAt].t as number;
    const aligned = e.findIndex((b) => (b.t as number) >= tTouch);
    if (aligned >= 0) from = Math.max(0, aligned - 2);
  }
  let touch = -1;
  for (let i = from; i < e.length; i++) {
    if (e[i].l <= poi + 0.15 * x.A) {
      touch = i;
      break;
    }
  }
  if (touch < 0) return { zone: null, found: false, originLow: null };
  const s = bullishShift(e, swings(e, 3, 3), touch + 1);
  if (!s || e[s.origin].l > poi + 0.5 * x.A || e[s.origin].l < poi - 1.5 * x.A) {
    return { zone: null, found: false, originLow: null };
  }
  const z = pinkZone(e, s);
  const lastE = eA[e.length - 1] || x.A * 0.2;
  const originLow = e[s.origin].l - 0.5 * lastE;
  return {
    zone: z && z.price <= x.price + 0.25 * lastE ? z : null,
    found: true,
    originLow,
  };
}

function finish(x: Ctx, d: Draft): Setup {
  const shift =
    d.needShift || d.engine === "ENGINE_1_CLASSIC_VA"
      ? shiftAfterTouch(x, d.poi, d.touchedAt)
      : { zone: null, found: false, originLow: null };
  const checks = [...d.checks];
  const pz = shift.zone;
  const crossed = d.checks.some((k) => k.id === "x" && k.state === "pass");
  const refined = !!pz && (d.needShift || !crossed);
  const entry = refined ? (pz as PinkZone).price : d.poi;

  // SL INVARIANT: the stop must sit on the protective side of the entry (stop < entry in BUY space).
  // ACCURACY FIX: when the structure cannot provide that, the setup is reported as broken instead of
  // silently inventing a stop a fixed distance from the entry (which produced tiny risks and fantasy R multiples).
  let stop = d.stop;
  if (refined && shift.originLow !== null) stop = Math.min(stop, shift.originLow);
  const stopBroken = stop >= entry - 0.1 * x.A;
  if (stopBroken) stop = entry - Math.max(0.5 * x.A, Math.abs(entry - d.poi) + 0.5 * x.A);

  if (d.needShift || (d.engine === "ENGINE_1_CLASSIC_VA" && !crossed)) {
    checks.push({
      id: "shift",
      label: "Lower-timeframe shift (SHIF) after the touch",
      tag: "PDF",
      state: pz ? "pass" : x.entry ? "wait" : "unknown",
      detail: pz
        ? `Body close through structure; entry refined to ${{ CE_FVG: "the middle of the fair value gap", WICK_05: "half of the rejection wick", ORDER_BLOCK: "the middle of the order block" }[pz.from]}.`
        : !x.entry
          ? "Needs a lower-timeframe chart."
          : shift.found
            ? "Shift printed, but price has already left the refined entry. No chasing."
            : "No body close through structure since price touched the level.",
    });
  }
  // Engine 1 accepts either route (4.x modality 1 or 2), so a missing cross is optional once refined.
  if (d.engine === "ENGINE_1_CLASSIC_VA") {
    const cx = checks.find((k) => k.id === "x");
    const sh = checks.find((k) => k.id === "shift");
    if (cx && sh?.state === "pass" && cx.state !== "pass") {
      cx.state = "pass";
      cx.detail = "Not needed: the refined-retest route is confirmed instead.";
    }
    if (cx && sh && sh.state !== "pass") {
      cx.label += " or the shift below";
    }
  }

  checks.push(
    x.sweep
      ? {
          id: "sweep",
          label: `${x.isBuy ? "Sell-side" : "Buy-side"} liquidity swept`,
          state: "pass",
          tag: "PDF",
          detail: `${x.sweep.label} was taken by a wick and price closed back inside.`,
        }
      : x.runaway
        ? {
            id: "sweep",
            label: `${x.isBuy ? "Sell-side" : "Buy-side"} liquidity swept`,
            state: "fail",
            tag: "PDF",
            detail: "Two closes beyond the pool. That is momentum, not a sweep.",
          }
        : {
            id: "sweep",
            label: `${x.isBuy ? "Sell-side" : "Buy-side"} liquidity swept`,
            state: "wait",
            tag: "PDF",
            detail: "No recent sweep. Without one a break counts as an inducement trap.",
          },
  );
  const pos = (x.rangeHigh - entry) / Math.max(1e-9, x.rangeHigh - x.rangeLow);
  checks.push({
    id: "zone",
    label: x.isBuy ? "Entry in the discount half" : "Entry in the premium half",
    tag: "PDF",
    state: pos >= 0.5 ? "pass" : "fail",
    detail: x.isBuy
      ? `Entry sits at ${pos.toFixed(2)} of the range (0 = high, 1 = low). Buys need 0.50 or more.`
      : `Entry sits at ${(1 - pos).toFixed(2)} of the range (0 = high, 1 = low). Sells need 0.50 or less.`,
  });
  checks.push({
    id: "session",
    label: "Inside a kill zone",
    tag: "PDF",
    state: x.zone === null ? "unknown" : x.zone === "OUT_OF_SESSION" ? "wait" : "pass",
    detail:
      x.zone === null
        ? "A photo does not carry a reliable time. Confirm it yourself."
        : x.zone === "OUT_OF_SESSION"
          ? "New York time is outside London 2–5, AM 7–10 and PM 13:30–16."
          : `${{ LONDON_OPEN: "London open", NY_AM_KILLZONE: "New York AM", NY_PM_KILLZONE: "New York PM" }[x.zone]} session is open.`,
  });
  if (x.activeWick && !refined) {
    checks.push({
      id: "wick",
      label: "Not inside a live sweep wick",
      state: "wait",
      tag: "PDF",
      detail: "Price is under the pool right now. The source marks this SL IN SWPT / HIGH RISK.",
    });
  }

  if (stopBroken) {
    checks.push({
      id: "stopside",
      label: "Stop is protected by structure",
      state: "fail",
      tag: "Correction",
      detail:
        "The swing that should protect this entry sits on the profit side of it, so there is no structural stop. The stop shown is only a placeholder half an ATR away. Do not trade it.",
    });
  }

  // TP INVARIANT: the nearest untouched pool beyond the entry (including the most recent, not yet
  // confirmed extreme), or a valid range extreme strictly past the entry. Pools closer than
  // MIN_TARGET_ATR are treated as noise. Targets are never cherry-picked further away to flatter the R multiple.
  const pool = x.targets.find((p) => p.price > entry + MIN_TARGET_ATR * x.A);
  const fallbackTarget =
    x.setupRangeHigh > entry + 0.5 * x.A
      ? { price: x.setupRangeHigh, label: x.isBuy ? "setup range high" : "setup range low" }
      : { price: x.rangeHigh, label: x.isBuy ? "range high (DRH)" : "range low (DRL)" };
  const override = d.targetOverride && d.targetOverride.price > entry + 0.5 * x.A ? d.targetOverride : null;
  // An override (QM high, range extreme) must not skip over nearer untaken liquidity: price reacts there first.
  const candidate = override && pool && pool.price < override.price - 0.25 * x.A ? { price: pool.price, label: pool.label } : override;
  const raw = candidate ?? (pool ? { price: pool.price, label: pool.label } : fallbackTarget);

  const risk = entry - stop;
  const reward = raw.price - entry;
  const rr = risk > 0 ? reward / risk : 0;
  const netRr = risk > 0 ? (reward - x.friction) / (risk + x.friction) : 0;
  checks.push({
    id: "rr",
    label: "Reward outweighs risk after costs",
    tag: "Assumption",
    state: netRr >= 1 ? "pass" : "fail",
    detail: `${Math.max(0, netRr).toFixed(2)} to 1 after spread and slippage to the ${raw.label} (${fmtAtr(reward / x.A)} away, risk ${fmtAtr(risk / x.A)}). Minimum is 1. The blueprint sets no minimum, so this one is added.`,
  });

  const distanceAtr = (x.price - entry) / x.A;
  const atPoi = d.touchedAt !== null && x.now - d.touchedAt <= 3;
  const arrived = atPoi || Math.abs(distanceAtr) <= 0.15 || refined;
  checks.push({
    id: "retest",
    label: "Price is at the entry",
    tag: "PDF",
    state: arrived ? "pass" : "wait",
    detail: arrived ? "The level is being retested now." : `${fmtAtr(Math.abs(distanceAtr))} away. Wait for the retest, do not chase.`,
  });

  let status: Status;
  if (x.price < stop || checks.some((k) => k.state === "fail")) status = "INVALIDATED";
  else if (checks.every((k) => k.state === "pass")) status = "QUALIFIED";
  else if (Math.abs(distanceAtr) <= 1.5 || atPoi) status = "WAITING";
  else status = "FORMING";

  return {
    engine: d.engine,
    direction: x.isBuy ? "BUY" : "SELL",
    status,
    modality: refined ? "LTF_REFINED_RETEST" : "DIRECT_CONFLUENCE_LIMIT",
    poiType: d.poiType,
    refinedFrom: refined ? (pz as PinkZone).from : undefined,
    poi: d.poi,
    entry,
    stop,
    target: raw.price,
    targetLabel: raw.label,
    rr,
    netRr,
    distanceAtr,
    confirmation: d.confirmation,
    checks,
    marks: d.marks,
    dots: d.dots,
  };
}

function buySide(x: Ctx): { setups: Setup[]; levels: Level[] } {
  const drafts: Draft[] = [];
  const V: PoiType = x.isBuy ? "CLASSIC_V" : "CLASSIC_A";
  const R: PoiType = x.isBuy ? "RBS_LEVEL" : "SBR_LEVEL";
  const vName = x.isBuy ? "Classic V" : "Classic A";
  const rName = x.isBuy ? "RBS" : "SBR";
  const usable = (touchedAt: number | null) => touchedAt === null || x.now - touchedAt <= 3;
  const reach = (p: number) => p <= x.price + 0.6 * x.A && p >= x.price - 8 * x.A;
  const levels = supportLevels(x.c, x.atr).filter((l) => reach(l.price));
  const live = levels.filter((l) => usable(l.touchedAt));
  const descending = x.lines.filter((l) => l.slope < 0);
  const fresh = (l: { touchedAt: number | null }): ClassicCheck => ({
    id: "fresh",
    label: "Level is fresh",
    state: "pass",
    tag: "Research",
    detail: l.touchedAt === null ? "No wick has touched it since it formed." : "This is its first touch.",
  });

  // Engine 1
  for (const l of live.filter((k) => k.kind === "V")) {
    const cross = crossCheck(x, l.price, descending);
    drafts.push({
      engine: "ENGINE_1_CLASSIC_VA",
      poiType: V,
      poi: l.price,
      stop: l.extreme - 0.5 * x.A,
      touchedAt: l.touchedAt,
      confirmation: x.isBuy ? "CLASSIC_V_REJECTION" : "CLASSIC_A_REJECTION",
      checks: [
        {
          id: "poi",
          label: `${vName} with a fast rejection`,
          state: "pass",
          tag: "PDF",
          detail: "Next candles closed beyond the rejecting candle within two bars.",
        },
        fresh(l),
        cross.check,
      ],
      marks: cross.line ? [lineMark(cross.line, x.now)] : [],
      dots: [{ i: l.from, p: l.price, label: vName }],
    });
    // Master composite: same level, but the lower-timeframe shift is compulsory
    drafts.push({
      engine: "MASTER_COMPOSITE_MODEL",
      poiType: V,
      poi: l.price,
      stop: l.extreme - 0.5 * x.A,
      touchedAt: l.touchedAt,
      needShift: true,
      confirmation: x.isBuy ? "CLASSIC_V_REJECTION" : "CLASSIC_A_REJECTION",
      targetOverride: { price: x.rangeHigh, label: x.isBuy ? "range high (DRH)" : "range low (DRL)" },
      checks: [
        {
          id: "poi",
          label: `Unmitigated ${vName}`,
          state: "pass",
          tag: "PDF",
          detail: x.isBuy ? "Macro support for the full buy lifecycle." : "Mirror of the buy lifecycle; the blueprint only coded the buy side.",
        },
      ],
      marks: [],
      dots: [{ i: l.from, p: l.price, label: vName }],
    });
  }

  // Engine 2, horizontal
  for (const l of live.filter((k) => k.kind === "RBS")) {
    drafts.push({
      engine: "ENGINE_2_RBS_SBR",
      poiType: R,
      poi: l.price,
      stop: l.extreme - 0.5 * x.A,
      touchedAt: l.touchedAt,
      confirmation: "NONE",
      checks: [
        {
          id: "break",
          label: "Broken by a strong candle body",
          state: (l.breakBody ?? 0) >= 0.6 ? "pass" : "fail",
          tag: "PDF",
          detail: `Breakout body was ${fmtAtr(l.breakBody ?? 0)}; at least 0.60 counts as displacement (assumed value).`,
        },
        fresh(l),
      ],
      marks: [],
      dots: [
        { i: l.from, p: l.price, label: x.isBuy ? "Old resistance" : "Old support" },
        { i: l.breakAt as number, p: x.c[l.breakAt as number].c, label: "Break" },
      ],
    });
  }
  // Engine 2, diagonal: a resistance line broken by a body, retested from the other side.
  //
  // ACCURACY FIX (SL / TP): the old code took the line wherever it had drifted to on the current bar and
  // put the stop a fixed 0.5 ATR away from that number. A steep line keeps running away from the breakout
  // after a few candles, so the "retest" ended up far beyond the breakout swing with a tiny stop and an
  // inflated reward-to-risk. A retest is only a retest while the line still sits inside the breakout leg:
  //   * the break must be recent (RETEST_WINDOW candles),
  //   * the line must still be above the breakout swing (otherwise touching it means the break has failed),
  //   * price must not already be back under the line,
  //   * the stop goes half an ATR beyond the breakout swing, never a fixed distance from the entry.
  for (const l of x.lines.filter((k) => k.side === "H" && k.slope < 0 && k.brokenAt !== null)) {
    const b = l.brokenAt as number;
    const age = x.now - b;
    if (age > RETEST_WINDOW) continue;
    const legStart = Math.max(0, b - 8);
    let legLowIdx = legStart;
    for (let k = legStart; k <= b; k++) if (x.c[k].l < x.c[legLowIdx].l) legLowIdx = k;
    const legLow = x.c[legLowIdx].l;
    const p = l.at(x.now);
    // The ray has already fallen below the swing that produced the break: price can only reach it by
    // taking that swing out, which is a failed breakout, not a retest.
    if (p <= legLow + 0.1 * x.A) continue;
    if (!reach(p)) continue;
    // Already closed back under the line (beyond the retest wick allowance): the flip has failed.
    if (x.price < p - 0.35 * x.A) continue;
    let touched: number | null = null;
    let postLow = Infinity;
    for (let k = b + 1; k <= x.now; k++) {
      postLow = Math.min(postLow, x.c[k].l);
      if (touched === null && x.c[k].l <= l.at(k) + 0.1 * x.atr[k]) touched = k;
    }
    // A wick through the breakout swing after the break means the structure no longer protects the stop.
    if (postLow < legLow - 0.05 * x.A) continue;
    if (!usable(touched)) continue;
    const body = (x.c[b].c - x.c[b].o) / x.atr[b];
    const protect = Math.min(legLow, postLow);
    drafts.push({
      engine: "ENGINE_2_RBS_SBR",
      poiType: R,
      poi: p,
      stop: protect - 0.5 * x.A,
      touchedAt: touched,
      confirmation: "NONE",
      checks: [
        {
          id: "break",
          label: "Trendline broken by a strong candle body",
          state: body >= 0.6 ? "pass" : "fail",
          tag: "PDF",
          detail: `Breakout body was ${fmtAtr(body)}; at least 0.60 counts as displacement (assumed value). Break was ${age} candle${age === 1 ? "" : "s"} ago (retest window ${RETEST_WINDOW}).`,
        },
        {
          id: "structure",
          label: "Retest level still inside the breakout leg",
          state: "pass",
          tag: "Correction",
          detail: `Line sits ${fmtAtr((p - legLow) / x.A)} beyond the breakout swing; stop is half an ATR past that swing, not a fixed distance from the entry.`,
        },
      ],
      marks: [lineMark(l, x.now)],
      dots: [
        { i: b, p: x.c[b].c, label: "Break" },
        { i: legLowIdx, p: legLow, label: "Breakout swing" },
      ],
    });
  }

  // Engines 3 and 4
  const z = zigzag(swings(x.c, 3, 3));
  for (const q of bullishQMs(x.c, z, x.atr)) {
    if (!usable(q.touchedAt) || !reach(q.L1.p)) continue;
    const marks: Mark[] = [
      [q.L1.i, q.L1.p, q.H1.i, q.H1.p],
      [q.H1.i, q.H1.p, q.L2.i, q.L2.p],
      [q.L2.i, q.L2.p, q.H2.i, q.H2.p],
    ].map(([i1, p1, i2, p2]) => ({ i1, p1, i2, p2, kind: "leg" as const }));
    const dots: Dot[] = [
      { i: q.L1.i, p: q.L1.p, label: "Shoulder" },
      { i: q.L2.i, p: q.L2.p, label: "Head" },
      { i: q.bms, p: x.c[q.bms].c, label: "BMS" },
    ];
    const shape: ClassicCheck[] = [
      {
        id: "qm",
        label: "Shoulder, head and structure break",
        state: "pass",
        tag: "PDF",
        detail: "The head took the shoulder's liquidity, then a body closed through the swing between them.",
      },
      {
        id: "disp",
        label: "Break shows displacement",
        state: q.displacement >= 0.8 ? "pass" : "fail",
        tag: "PDF",
        detail: `Largest body in the break leg was ${fmtAtr(q.displacement)}; at least 0.80 is needed (assumed value).`,
      },
    ];
    const base = {
      poiType: "QM_LEVEL" as const,
      poi: q.L1.p,
      stop: q.L2.p - 0.5 * x.A,
      touchedAt: q.touchedAt,
      dots,
      targetOverride: { price: q.H2.p, label: x.isBuy ? "high of the QM" : "low of the QM" },
    };
    drafts.push({ ...base, engine: "ENGINE_3_CLASSIC_QM", confirmation: "NONE", checks: shape, marks });
    const cross = crossCheck(x, q.L1.p, descending);
    let eng = false;
    for (let k = Math.max(1, x.now - 2); k <= x.now; k++) {
      if (engulfing(x.c, k, 0.05 * x.A) && Math.min(x.c[k].l, x.c[k - 1].l) <= q.L1.p + 0.15 * x.A) eng = true;
    }
    if (cross.line) {
      drafts.push({
        ...base,
        engine: "ENGINE_4_QMX_CONFLUENCE",
        confirmation: eng ? (x.isBuy ? "BULLISH_ENGULFING" : "BEARISH_ENGULFING") : "NONE",
        checks: [
          ...shape,
          cross.check,
          {
            id: "engulf",
            label: "Engulfing candle at the cross",
            state: eng ? "pass" : "wait",
            tag: "PDF",
            detail: eng ? "Body closed beyond the whole previous candle at the level." : "No engulfing candle at the level yet.",
          },
        ],
        marks: [...marks, lineMark(cross.line, x.now)],
      });
    }
  }

  // Engine 5
  for (const l of live) {
    const close = x.lines
      .map((t) => ({ t, d: Math.abs(t.at(x.now) - l.price) / x.A }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 5);
    let pick: { a: TrendLine; b: TrendLine; d: number } | null = null;
    for (let i = 0; i < close.length; i++) {
      for (let j = i + 1; j < close.length; j++) {
        const [a, b] = [close[i].t, close[j].t];
        const d = Math.max(close[i].d, close[j].d);
        if (a.slope * b.slope > 0 && Math.abs(a.slope - b.slope) < 0.05 * x.A) continue;
        if (d <= 1 && (!pick || d < pick.d)) pick = { a, b, d };
      }
    }
    if (!pick) continue;
    const ok = pick.d <= VERTEX_TOLERANCE;
    const recentLow = Math.min(...x.c.slice(-3).map((k) => k.l));
    drafts.push({
      engine: "ENGINE_5_TWO_TL_POI_CONFLUENCE",
      poiType: l.kind === "V" ? V : R,
      poi: l.price,
      stop: Math.min(recentLow, l.price) - x.A,
      touchedAt: l.touchedAt,
      confirmation: "NONE",
      checks: [
        {
          id: "poi",
          label: `Fresh ${l.kind === "V" ? vName : rName} level`,
          state: "pass",
          tag: "PDF",
          detail: "Horizontal leg of the three-way cross.",
        },
        {
          id: "vertex",
          label: "Both trendlines meet the level",
          state: ok ? "pass" : "wait",
          tag: "Diagram",
          detail: `Farther line is ${fmtAtr(pick.d)} from the level (limit ${VERTEX_TOLERANCE}).`,
        },
      ],
      marks: [lineMark(pick.a, x.now), lineMark(pick.b, x.now)],
      dots: [{ i: l.from, p: l.price, label: l.kind === "V" ? vName : rName }],
    });
  }

  return {
    setups: drafts.map((d) => finish(x, d)),
    levels: levels.map((l) => ({ kind: l.kind === "V" ? V : R, price: l.price, from: l.from, fresh: l.touchedAt === null })),
  };
}

const RANK: Record<Status, number> = { QUALIFIED: 0, WAITING: 1, FORMING: 2, UNCERTAIN: 3, INVALIDATED: 4, NO_SETUP: 5 };
const passed = (s: Setup) => s.checks.filter((k) => k.state === "pass").length / s.checks.length;

function negate(s: Setup): Setup {
  return {
    ...s,
    poi: -s.poi,
    entry: -s.entry,
    stop: -s.stop,
    target: -s.target,
    distanceAtr: -s.distanceAtr,
    marks: s.marks.map((m) => ({ ...m, p1: -m.p1, p2: -m.p2 })),
    dots: s.dots.map((d) => ({ ...d, p: -d.p })),
  };
}

export function analyse(input: EngineInput): Analysis {
  const b = buildCtx(input, true);
  const s = buildCtx(input, false);
  const buys = buySide(b);
  const sells = buySide(s);
  const all = [...buys.setups, ...sells.setups.map(negate)];
  all.sort((p, q) => RANK[p.status] - RANK[q.status] || passed(q) - passed(p) || Math.abs(p.distanceAtr) - Math.abs(q.distanceAtr));
  const seen = new Set<string>();
  const setups: Setup[] = [];
  for (const k of all) {
    const key = k.engine + k.direction;
    if (seen.has(key)) continue;
    seen.add(key);
    setups.push(k);
  }
  const position = (b.rangeHigh - b.price) / Math.max(1e-9, b.rangeHigh - b.rangeLow);
  const line = (l: TrendLine, sg: number): Line => ({
    i1: l.i1,
    p1: sg * l.p1,
    i2: b.now,
    p2: sg * l.at(b.now),
    touches: l.touches,
    broken: l.brokenAt !== null,
  });
  const sw = swings(b.c, 5, 5);
  const swS = swings(s.c, 5, 5);
  const up = bullishShift(b.c, sw);
  const dn = bullishShift(s.c, swS);
  const lastShift =
    up && (!dn || up.i > dn.i)
      ? { direction: "BUY" as const, i: up.i, price: up.level }
      : dn
        ? { direction: "SELL" as const, i: dn.i, price: -dn.level }
        : null;
  return {
    setups,
    range: { high: b.rangeHigh, low: b.rangeLow, position, zone: position >= 0.5 ? "DISCOUNT" : "PREMIUM" },
    sweeps: { buy: b.sweep?.label ?? null, sell: s.sweep?.label ?? null },
    killZone: b.zone,
    atr: b.A,
    price: b.price,
    levels: [...buys.levels, ...sells.levels.map((l) => ({ ...l, price: -l.price }))],
    lines: b.lines.slice(0, 6).map((l) => line(l, 1)),
    lastShift,
  };
}
