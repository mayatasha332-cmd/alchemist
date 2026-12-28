import type { Market } from "../markets";
import { atrSeries, detectEngulfingOBs, detectMsnrAndOclLevels } from "../primitives";
import { getLocalParts } from "../timezone";
import type {
  Candle,
  ConditionCheck,
  DrawingAnnotation,
  EngineSettings,
  LifecycleHistory,
  SetupResult,
  SetupStatus,
  Timeframe,
} from "../types";
import { buildSetupResult } from "./shared";

/**
 * Strategy 5: STRAT_CRT_MODEL (Candle Range Theory)
 * Two strictly separate pipelines (Section 8 & Pages 66–67, 88–96, 114, 148–151):
 * 1) CRT_4H_30M_BUY / CRT_4H_30M_SELL: 4H reference candle CRT H / CRT L at MSNR zone + sweep-reclaim + 30M refinement
 * 2) CRT_NY_1H_15M_BUY / CRT_NY_1H_15M_SELL: 13:00 1H range -> 14:00 breakout -> 15:00 tap (or ~20:00 US30 news delay) -> 15M OB/SBR/RBS/QM
 */
export function evaluateCrtStrategy(
  symbol: string,
  mkt: Market,
  frames: { h4?: Candle[]; m30?: Candle[]; h1?: Candle[]; m15?: Candle[] },
  viewedTf: Timeframe,
  settings: EngineSettings,
): SetupResult[] {
  const results: SetupResult[] = [];
  results.push(...evaluateCrt4h30m(symbol, mkt, frames.h4, frames.m30, viewedTf));
  results.push(...evaluateCrtNy1h15m(symbol, mkt, frames.h1, frames.m15, viewedTf, settings));
  return results;
}

function evaluateCrt4h30m(
  symbol: string,
  mkt: Market,
  h4: Candle[] | undefined,
  m30: Candle[] | undefined,
  viewedTf: Timeframe,
): SetupResult[] {
  if (!h4 || h4.length < 15) return [];
  const h4Atr = atrSeries(h4);
  const h4Levels = detectMsnrAndOclLevels(h4, h4Atr, mkt);
  const lastIdx = h4.length - 1;
  // Reference CRT candle is the preceding closed 4H bar (lastIdx - 1), tested by the latest closed 4H bar (lastIdx)
  const refIdx = lastIdx - 1;
  const ref = h4[refIdx];
  const test = h4[lastIdx];
  const crtH = ref.h;
  const crtL = ref.l;

  const bullSweepReclaim = test.l < crtL && test.c >= crtL;
  const bearSweepReclaim = test.h > crtH && test.c <= crtH;
  if (!bullSweepReclaim && !bearSweepReclaim) return [];

  const dir = bullSweepReclaim ? "BUY" : "SELL";
  const msnrHit = h4Levels.find(
    (l) => l.direction === dir && l.price >= crtL - 0.5 * (h4Atr[refIdx] || 1e-6) && l.price <= crtH + 0.5 * (h4Atr[refIdx] || 1e-6),
  );

  // 30M lower-timeframe confirmation / OB inside CRT range
  let m30ConfirmIdx = -1;
  let keyEntry = (crtH + crtL) / 2;
  if (m30 && m30.length >= 16) {
    const m30Atr = atrSeries(m30);
    const obs = detectEngulfingOBs(m30.slice(-24), m30Atr.slice(-24));
    const ob = obs.find((o) => o.direction === dir);
    if (ob) keyEntry = ob.mid;
    const recent30 = m30.slice(-12);
    for (let k = 1; k < recent30.length; k++) {
      const ok = dir === "BUY" ? recent30[k].c > recent30[k - 1].h : recent30[k].c < recent30[k - 1].l;
      if (ok) {
        m30ConfirmIdx = m30.length - 12 + k;
        break;
      }
    }
  }

  const status: SetupStatus = msnrHit && m30ConfirmIdx >= 0 ? "CONFIRMED" : "AWAITING_CONFIRMATION";
  const statusReason =
    status === "CONFIRMED"
      ? `4H CRT ${dir === "BUY" ? "CRT L" : "CRT H"} swept and reclaimed at MSNR zone with 30M shift.`
      : !msnrHit
        ? `4H CRT sweep-and-reclaim detected, but no aligned MSNR zone at range.`
        : `4H CRT sweep-and-reclaim detected; awaiting 30M entry confirmation.`;

  const sl = dir === "BUY" ? Math.min(crtL, test.l) : Math.max(crtH, test.h);
  const tp1 = dir === "BUY" ? crtH : crtL;
  const rangeSpan = crtH - crtL;
  const tpMax = dir === "BUY" ? crtH + rangeSpan : crtL - rangeSpan;

  const same4h = viewedTf === "H4";
  const rangeLifecycle: LifecycleHistory = {
    creationIndex: refIdx,
    creationTime: ref.t ?? null,
    originalRole: "CRT_4H_RANGE",
    currentRole: `${dir}_RECLAIMED`,
    lifecycle: "TESTED_UNFRESH",
    touchCount: 1,
    firstTouch: { index: lastIdx, time: test.t ?? null },
    lastTouch: { index: lastIdx, time: test.t ?? null },
    breakTime: null,
    breakIndex: null,
    flipTime: null,
    flipIndex: null,
    retestHistory: [{ index: lastIdx, time: test.t ?? null, price: dir === "BUY" ? test.l : test.h, role: "CRT_SWEEP" }],
    invalidationReason: null,
  };

  const drawings: Omit<DrawingAnnotation, "setupId">[] = [
    {
      id: `crt4h-h-${refIdx}`,
      strategyId: "STRAT_CRT_MODEL",
      type: "HORIZONTAL_LINE",
      category: "levels",
      label: "CRT H",
      purpose: "4H CRT reference candle high",
      timeframe: viewedTf,
      lifecycle: "ACTIVE",
      confirmed: true,
      anchors: [{ index: same4h ? refIdx : 0, time: ref.t ?? null, price: crtH }],
      colorRole: "sell",
    },
    {
      id: `crt4h-l-${refIdx}`,
      strategyId: "STRAT_CRT_MODEL",
      type: "HORIZONTAL_LINE",
      category: "levels",
      label: "CRT L",
      purpose: "4H CRT reference candle low",
      timeframe: viewedTf,
      lifecycle: "ACTIVE",
      confirmed: true,
      anchors: [{ index: same4h ? refIdx : 0, time: ref.t ?? null, price: crtL }],
      colorRole: "buy",
    },
    {
      id: `crt4h-key-${refIdx}`,
      strategyId: "STRAT_CRT_MODEL",
      type: "HORIZONTAL_LINE",
      category: "levels",
      label: "KEY LEVEL (CRT)",
      purpose: "Immediate CRT entry/confluence level inside range",
      timeframe: viewedTf,
      lifecycle: "ACTIVE",
      confirmed: status === "CONFIRMED",
      anchors: [{ index: same4h ? refIdx : 0, time: ref.t ?? null, price: keyEntry }],
      colorRole: "pink",
      style: "double",
    },
  ];
  if (same4h) {
    drawings.push({
      id: `crt4h-sweep-${lastIdx}`,
      strategyId: "STRAT_CRT_MODEL",
      type: "CANDLE_HIGHLIGHT",
      category: "confirmation",
      label: "CRT SWEEP RECLAIM",
      purpose: "4H candle swept CRT boundary and closed back inside range",
      timeframe: "H4",
      lifecycle: "ACTIVE",
      confirmed: true,
      anchors: [{ index: lastIdx, time: test.t ?? null, price: test.c }],
      colorRole: dir === "BUY" ? "buy" : "sell",
    });
  }

  const checks: ConditionCheck[] = [
    {
      id: "crt4-range",
      label: "4H CRT H / CRT L reference candle",
      state: "pass",
      detail: `Reference bar ${refIdx}: CRT L ${crtL.toFixed(mkt.decimals)}, CRT H ${crtH.toFixed(mkt.decimals)}.`,
      governance: "CONFIRMED",
      pages: [148, 149],
    },
    {
      id: "crt4-msnr",
      label: "4H MSNR zone alignment",
      state: msnrHit ? "pass" : "pending",
      detail: msnrHit ? `Aligned with ${msnrHit.kind} at ${msnrHit.price.toFixed(mkt.decimals)}.` : "No aligned 4H MSNR zone found.",
      governance: "CONFIRMED",
      pages: [66, 67, 89, 90],
    },
    {
      id: "crt4-sweep",
      label: "Sweep & close back inside CRT range",
      state: "pass",
      detail: `Bar ${lastIdx} swept ${dir === "BUY" ? "CRT L" : "CRT H"} and closed inside at ${test.c.toFixed(mkt.decimals)}.`,
      governance: "CONFIRMED",
      pages: [148, 150],
    },
    {
      id: "crt4-30m",
      label: "30M entry confirmation",
      state: m30ConfirmIdx >= 0 ? "pass" : m30 ? "pending" : "unclear",
      detail: m30ConfirmIdx >= 0 ? `30M confirmation at bar ${m30ConfirmIdx}.` : m30 ? "Awaiting 30M shift." : "30M timeframe not loaded.",
      governance: "UNRESOLVED",
      pages: [66, 67, 88, 91],
    },
  ];

  const risk = Math.abs(keyEntry - sl);
  const reward = Math.abs(tp1 - keyEntry);

  return [
    buildSetupResult({
      symbol,
      strategyId: "STRAT_CRT_MODEL",
      variant: dir === "BUY" ? "CRT_4H_30M_BUY" : "CRT_4H_30M_SELL",
      direction: dir,
      primaryTimeframe: "H4",
      executionTimeframe: "M30",
      status,
      statusReason,
      explanation: `CRT 4H-30M (${dir}) on ${symbol}. 4H reference bar ${refIdx} marked CRT L ${crtL.toFixed(mkt.decimals)} and CRT H ${crtH.toFixed(mkt.decimals)}; bar ${lastIdx} swept and closed back inside. Page 91 lower detail missing in PDF.`,
      anchorKey: `4H30M-${refIdx}-${dir}`,
      structuralPoints: [
        { role: "Reference Candle", index: refIdx, time: ref.t ?? null, price: dir === "BUY" ? crtL : crtH, confirmedAt: refIdx, timeframe: "H4" },
        { role: "Sweep Reclaim", index: lastIdx, time: test.t ?? null, price: test.c, confirmedAt: lastIdx, timeframe: "H4" },
      ],
      trendlines: [],
      horizontalLevels: [
        { label: "CRT H", price: crtH, originIndex: refIdx, originTime: ref.t ?? null, lifecycle: rangeLifecycle },
        { label: "CRT L", price: crtL, originIndex: refIdx, originTime: ref.t ?? null, lifecycle: rangeLifecycle },
        { label: "KEY LEVEL", price: keyEntry, originIndex: refIdx, originTime: ref.t ?? null, lifecycle: rangeLifecycle },
      ],
      zones: [
        { label: "4H CRT Range", top: crtH, bottom: crtL, startIndex: refIdx, endIndex: lastIdx, lifecycle: rangeLifecycle },
      ],
      confirmation: {
        confirmed: status === "CONFIRMED",
        index: lastIdx,
        time: test.t ?? null,
        price: test.c,
        rule: "4H sweep & close back inside CRT range + MSNR + 30M entry.",
      },
      extension: null,
      planning: {
        planningStatus: "PARTIAL_MANUAL_REQUIRED",
        entry: keyEntry,
        entryBasis: "30M OB / midpoint inside reclaimed CRT range (schematic pp. 150-151).",
        stopLoss: sl,
        stopBasis: "Beyond CRT sweep invalidation extreme (pp. 150-151).",
        takeProfits: [
          { label: "TP1", price: tp1, basis: "Opposite CRT range boundary (pp. 150-151)." },
          { label: "TP MAX", price: tpMax, basis: "1.0x CRT range projection (engineering assumption)." },
        ],
        invalidationLevel: sl,
        invalidationRule: `Close beyond CRT sweep extreme (${sl.toFixed(mkt.decimals)}).`,
        riskReward: risk > 0 ? reward / risk : null,
        note: "CRT schematic provides range extreme SL & opposite boundary TP1; verify manually (p. 91 partial missing).",
      },
      checks,
      invalidationConditions: [`4H candle close beyond ${sl.toFixed(mkt.decimals)} invalidates the CRT reclaim.`],
      drawings,
    }),
  ];
}

function evaluateCrtNy1h15m(
  symbol: string,
  mkt: Market,
  h1: Candle[] | undefined,
  m15: Candle[] | undefined,
  viewedTf: Timeframe,
  settings: EngineSettings,
): SetupResult[] {
  if (!h1 || h1.length < 10 || !m15 || m15.length < 20) return [];
  const hasTimes = h1.some((c) => c.t !== undefined);
  if (!hasTimes) return [];

  const tz = settings.nyCrtTimezone;
  // Find latest 13:00 reference candle in the configured reference timezone (Page 93 conflict flagged!)
  let idx13 = -1;
  let day13 = "";
  for (let i = h1.length - 1; i >= 0; i--) {
    const t = h1[i].t;
    if (t === undefined) continue;
    const lp = getLocalParts(t, tz);
    if (lp.hour === 13) {
      idx13 = i;
      day13 = lp.dayKey;
      break;
    }
  }
  if (idx13 < 0 || idx13 + 1 >= h1.length) return [];

  const c13 = h1[idx13];
  const c14 = h1[idx13 + 1];
  const rangeHigh = c13.h;
  const rangeLow = c13.l;

  const bullBo = c14.c > rangeHigh;
  const bearBo = c14.c < rangeLow;
  if (!bullBo && !bearBo) return [];
  const dir = bullBo ? "BUY" : "SELL";

  // Check for 15:00 tap (or ~20:00 news-delayed tap on US30/Indices per p. 94) into a 15M OB/SNR inside 13:00 range
  const t14End = (c14.t ?? 0) + 3600;
  const tapBars = m15.filter((b) => (b.t ?? 0) >= t14End);
  const m15Atr = atrSeries(m15);
  const obs = detectEngulfingOBs(m15, m15Atr).filter(
    (o) => o.direction === dir && o.bottom >= rangeLow - 0.3 * (m15Atr[m15Atr.length - 1] || 1e-6) && o.top <= rangeHigh + 0.3 * (m15Atr[m15Atr.length - 1] || 1e-6),
  );
  const entryZone = obs.length ? obs[obs.length - 1] : null;
  const targetMin = entryZone ? entryZone.bottom : rangeLow;
  const targetMax = entryZone ? entryZone.top : rangeHigh;

  let tapBar: Candle | null = null;
  let tapHour: number | null = null;
  for (const b of tapBars) {
    if (b.l <= targetMax && b.h >= targetMin) {
      tapBar = b;
      tapHour = b.t !== undefined ? getLocalParts(b.t, tz).hour : null;
      break;
    }
  }

  const isNewsDelayed = tapHour !== null && tapHour >= 19 && mkt.assetClass === "INDICES";
  const status: SetupStatus = tapBar && entryZone ? "CONFIRMED" : "AWAITING_CONFIRMATION";
  const statusReason =
    status === "CONFIRMED"
      ? `NY CRT ${dir}: 13:00 range broken at 14:00 and tapped into 15M OB at ${tapHour ?? "?"}:00 (${tz})${isNewsDelayed ? " (news-delayed US30 tap, p. 94)" : ""}.`
      : `13:00 range broken by 14:00 close; awaiting tap into 15M OB/SNR inside 13:00 range.`;

  const sameH1 = viewedTf === "H1";
  const rangeLifecycle: LifecycleHistory = {
    creationIndex: idx13,
    creationTime: c13.t ?? null,
    originalRole: "CRT_1300_RANGE",
    currentRole: `${dir}_1400_BREAKOUT`,
    lifecycle: tapBar ? "TESTED_UNFRESH" : "FRESH_UNTOUCHED",
    touchCount: tapBar ? 1 : 0,
    firstTouch: tapBar ? { index: m15.indexOf(tapBar), time: tapBar.t ?? null } : null,
    lastTouch: tapBar ? { index: m15.indexOf(tapBar), time: tapBar.t ?? null } : null,
    breakTime: c14.t ?? null,
    breakIndex: idx13 + 1,
    flipTime: null,
    flipIndex: null,
    retestHistory: [],
    invalidationReason: null,
  };

  const drawings: Omit<DrawingAnnotation, "setupId">[] = [
    {
      id: `crtny-range-${day13}`,
      strategyId: "STRAT_CRT_MODEL",
      type: "SESSION_RANGE",
      category: "zones",
      label: "13:00 CRT RANGE",
      purpose: `13:00 1H Reference Range (${tz})`,
      timeframe: viewedTf,
      lifecycle: rangeLifecycle.lifecycle,
      confirmed: true,
      top: rangeHigh,
      bottom: rangeLow,
      anchors: [
        { index: sameH1 ? idx13 : 0, time: c13.t ?? null, price: rangeHigh },
        { index: sameH1 ? idx13 + 1 : 1, time: c14.t ?? null, price: rangeLow },
      ],
      colorRole: "gold",
    },
  ];
  if (entryZone) {
    drawings.push({
      id: `crtny-ob-${day13}`,
      strategyId: "STRAT_CRT_MODEL",
      type: "ZONE",
      category: "zones",
      label: "15M OB / ENTRY ZONE",
      purpose: "15M Order Block inside 13:00 CRT range",
      timeframe: viewedTf,
      lifecycle: "FRESH_UNTOUCHED",
      confirmed: !!tapBar,
      top: entryZone.top,
      bottom: entryZone.bottom,
      anchors: [
        { index: 0, time: m15[entryZone.obCandleIndex]?.t ?? null, price: entryZone.top },
        { index: m15.length - 1, time: m15[m15.length - 1]?.t ?? null, price: entryZone.bottom },
      ],
      colorRole: dir === "BUY" ? "buy" : "sell",
    });
  }

  return [
    buildSetupResult({
      symbol,
      strategyId: "STRAT_CRT_MODEL",
      variant: dir === "BUY" ? "CRT_NY_1H_15M_BUY" : "CRT_NY_1H_15M_SELL",
      direction: dir,
      primaryTimeframe: "H1",
      executionTimeframe: "M15",
      status,
      statusReason,
      explanation: `Time-boxed NY CRT 1H-15M (${dir}) on ${symbol} (${day13}, ref TZ=${tz}). 13:00 range [${rangeLow.toFixed(mkt.decimals)}–${rangeHigh.toFixed(mkt.decimals)}] broken at 14:00 (${c14.c.toFixed(mkt.decimals)}). Note: Page 93 timezone conflict (9 AM NY vs 13:00 vs 2 PM Nigeria) is flagged as configurable.`,
      anchorKey: `NYCRT-${day13}-${tz}-${dir}`,
      structuralPoints: [
        { role: "13:00 Reference", index: idx13, time: c13.t ?? null, price: dir === "BUY" ? rangeHigh : rangeLow, confirmedAt: idx13, timeframe: "H1" },
        { role: "14:00 Breakout", index: idx13 + 1, time: c14.t ?? null, price: c14.c, confirmedAt: idx13 + 1, timeframe: "H1" },
      ],
      trendlines: [],
      horizontalLevels: [
        { label: "13:00 Range High", price: rangeHigh, originIndex: idx13, originTime: c13.t ?? null, lifecycle: rangeLifecycle },
        { label: "13:00 Range Low", price: rangeLow, originIndex: idx13, originTime: c13.t ?? null, lifecycle: rangeLifecycle },
      ],
      zones: [
        { label: "13:00 1H Range", top: rangeHigh, bottom: rangeLow, startIndex: idx13, endIndex: idx13 + 1, lifecycle: rangeLifecycle },
      ],
      confirmation: {
        confirmed: status === "CONFIRMED",
        index: tapBar ? m15.indexOf(tapBar) : null,
        time: tapBar?.t ?? null,
        price: tapBar?.c ?? null,
        rule: "14:00 breakout close + 15:00 tap into 15M OB/SBR/RBS/QM.",
      },
      extension: null,
      planning: {
        planningStatus: "MANUAL_INPUT_REQUIRED",
        entry: entryZone ? entryZone.mid : null,
        entryBasis: entryZone ? "15M OB midpoint inside 13:00 range." : "Manual input required.",
        stopLoss: null,
        stopBasis: "Manual input required (exact NY CRT SL/TP rules unresolved).",
        takeProfits: [],
        invalidationLevel: dir === "BUY" ? rangeLow : rangeHigh,
        invalidationRule: `Close beyond opposite 13:00 range extreme.`,
        riskReward: null,
        note: "Manual input required for SL/TP. Reference timezone configurable due to Page 93 conflict.",
      },
      checks: [
        {
          id: "crtny-tz",
          label: `Reference timezone (${tz}) — Page 93 conflict flagged`,
          state: "unclear",
          detail: "Page 93 notes 9 AM NY, 13:00 candle and 2 PM Nigeria do not agree. Using configurable setting.",
          governance: "UNRESOLVED",
          pages: [93],
        },
        {
          id: "crtny-14",
          label: "14:00 breakout close outside 13:00 range",
          state: "pass",
          detail: `14:00 bar closed at ${c14.c.toFixed(mkt.decimals)}.`,
          governance: "CONFIRMED",
          pages: [92, 93, 95],
        },
        {
          id: "crtny-tap",
          label: "15:00 tap (or ~20:00 US30 news tap) into 15M OB/SNR",
          state: tapBar && entryZone ? "pass" : "pending",
          detail: tapBar ? `Tapped at ${tapHour ?? "?"}:00 (${tz}).` : "Awaiting tap into 15M OB inside 13:00 range.",
          governance: "CONFIRMED",
          pages: [92, 93, 94, 95],
        },
      ],
      invalidationConditions: ["Close past opposite extreme of 13:00 reference candle."],
      drawings,
    }),
  ];
}
