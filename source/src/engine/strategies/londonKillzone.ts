import type { Market } from "../markets";
import { atrSeries, detectMsnrAndOclLevels } from "../primitives";
import { extractAsianRange, getLocalParts, isLondonKillzone } from "../timezone";
import type {
  Candle,
  ConditionCheck,
  DrawingAnnotation,
  LifecycleHistory,
  SetupResult,
  SetupStatus,
  Timeframe,
} from "../types";
import { buildSetupResult } from "./shared";

/**
 * Strategy 4: STRAT_LONDON_KILLZONE
 * Pages 64, 65, 68, 86, 87, 105.
 *
 * - Timezone-aware 08:00-10:00 Europe/London window (DST-safe)
 * - Asian session High/Low liquidity (00:00-06:00 Europe/London)
 * - 4H Key Level (OB / Rejection Block / MSNR)
 * - Turtle Soup sweep of Asian High/Low into 4H Key Level
 * - 15M tap candle + 15M line-chart close break confirmation
 * - Flags unresolved Black Entry Line anchor; restricts 5-10 pip note strictly to FX pairs!
 */
export function evaluateLondonKillzoneStrategy(
  symbol: string,
  mkt: Market,
  h4Candles: Candle[] | undefined,
  m15Candles: Candle[] | undefined,
  viewedTf: Timeframe,
  evalEpochSec: number,
): SetupResult[] {
  if (!m15Candles || m15Candles.length < 30 || !h4Candles || h4Candles.length < 15) return [];

  // Requires real candle timestamps for timezone-aware Asian & London windows
  const hasTimes = m15Candles.some((c) => c.t !== undefined);
  if (!hasTimes) {
    return [
      buildSetupResult({
        symbol,
        strategyId: "STRAT_LONDON_KILLZONE",
        variant: "LKZ_UNCLEAR",
        direction: "BUY",
        primaryTimeframe: "H4",
        executionTimeframe: "M15",
        status: "UNCLEAR",
        statusReason: "London Killzone requires timestamped 15M candles for timezone-aware session windows.",
        explanation: "Timestamps are absent (such as on a static screenshot), so Asian session boundaries and 08:00–10:00 Europe/London cannot be verified.",
        anchorKey: "NO_TIME",
        structuralPoints: [],
        trendlines: [],
        horizontalLevels: [],
        zones: [],
        confirmation: { confirmed: false, index: null, time: null, price: null, rule: "08:00–10:00 Europe/London + 15M line-chart break." },
        extension: null,
        planning: {
          planningStatus: "MANUAL_INPUT_REQUIRED",
          entry: null,
          entryBasis: "Unresolved Black Entry Line anchor.",
          stopLoss: null,
          stopBasis: "Manual input required.",
          takeProfits: [],
          invalidationLevel: null,
          invalidationRule: "Missing timestamps.",
          riskReward: null,
          note: "Manual input required.",
        },
        checks: [
          {
            id: "lkz-time",
            label: "Timestamped candles for Europe/London DST sessions",
            state: "unclear",
            detail: "Feed has no candle timestamps.",
            governance: "CONFIRMED",
            pages: [65, 86],
          },
        ],
        invalidationConditions: ["Timestamped market data required."],
        drawings: [],
      }),
    ];
  }

  const asia = extractAsianRange(m15Candles, evalEpochSec);
  if (!asia) return [];

  const h4Atr = atrSeries(h4Candles);
  const h4Levels = detectMsnrAndOclLevels(h4Candles, h4Atr, mkt);
  const m15Atr = atrSeries(m15Candles);
  const lastM15Atr = m15Atr[m15Atr.length - 1] || 1e-6;
  const inLondonWindow = isLondonKillzone(evalEpochSec);
  const londonClock = getLocalParts(evalEpochSec, "Europe/London").isoFormatted;

  const out: SetupResult[] = [];

  // Check both Sell-Side sweep (BUY) and Buy-Side sweep (SELL) after Asia range ended
  for (const dir of ["BUY", "SELL"] as const) {
    const sweptLevel = dir === "BUY" ? asia.low : asia.high;
    let sweepIdx = -1;
    let tapIdx = -1;
    let confirmIdx = -1;
    let sweepExtreme = sweptLevel;

    for (let k = asia.endIndex + 1; k < m15Candles.length; k++) {
      const bar = m15Candles[k];
      if (dir === "BUY") {
        if (bar.l < sweptLevel) {
          sweepExtreme = Math.min(sweepExtreme, bar.l);
          if (bar.c >= sweptLevel) {
            sweepIdx = k;
            tapIdx = k;
            break;
          }
        }
      } else {
        if (bar.h > sweptLevel) {
          sweepExtreme = Math.max(sweepExtreme, bar.h);
          if (bar.c <= sweptLevel) {
            sweepIdx = k;
            tapIdx = k;
            break;
          }
        }
      }
    }

    if (sweepIdx < 0) continue;

    // 4H Key Level alignment near swept Asian boundary
    const h4Key = h4Levels.find(
      (l) => l.direction === dir && Math.abs(l.price - sweepExtreme) <= 1.2 * (h4Atr[h4Atr.length - 1] || lastM15Atr),
    );

    // 15M Line-chart close break confirmation inside 08:00-10:00 Europe/London
    for (let k = sweepIdx + 1; k < m15Candles.length; k++) {
      const t = m15Candles[k].t;
      if (t !== undefined && !isLondonKillzone(t)) continue;
      const prevClose = m15Candles[k - 1].c;
      const currClose = m15Candles[k].c;
      const broke =
        dir === "BUY"
          ? currClose > m15Candles[sweepIdx].h && currClose > prevClose
          : currClose < m15Candles[sweepIdx].l && currClose < prevClose;
      if (broke) {
        confirmIdx = k;
        break;
      }
    }

    const same15 = viewedTf === "M15";
    const status: SetupStatus =
      confirmIdx >= 0 && h4Key
        ? "CONFIRMED"
        : confirmIdx >= 0 || sweepIdx >= 0
          ? "AWAITING_CONFIRMATION"
          : "FORMING";

    const statusReason =
      status === "CONFIRMED"
        ? `Asian ${dir === "BUY" ? "Low" : "High"} Turtle Soup sweep into 4H Key Level + 15M line-chart break inside 08:00–10:00 Europe/London.`
        : !h4Key
          ? `Asian ${dir === "BUY" ? "Low" : "High"} swept at bar ${sweepIdx}, but no aligned 4H Key Level confirmed nearby.`
          : `Asian liquidity swept into 4H Key Level; awaiting 15M line-chart close break inside 08:00–10:00 Europe/London.`;

    const asiaLifecycle: LifecycleHistory = {
      creationIndex: asia.endIndex,
      creationTime: m15Candles[asia.endIndex]?.t ?? null,
      originalRole: dir === "BUY" ? "ASIA_LOW" : "ASIA_HIGH",
      currentRole: "SWEPT_TURTLE_SOUP",
      lifecycle: "TESTED_UNFRESH",
      touchCount: 1,
      firstTouch: { index: sweepIdx, time: m15Candles[sweepIdx].t ?? null },
      lastTouch: { index: sweepIdx, time: m15Candles[sweepIdx].t ?? null },
      breakTime: null,
      breakIndex: null,
      flipTime: null,
      flipIndex: null,
      retestHistory: [{ index: sweepIdx, time: m15Candles[sweepIdx].t ?? null, price: sweepExtreme, role: "TURTLE_SOUP" }],
      invalidationReason: null,
    };

    const drawings: Omit<DrawingAnnotation, "setupId">[] = [
      {
        id: `lkz-asia-${asia.dayKey}-${dir}`,
        strategyId: "STRAT_LONDON_KILLZONE",
        type: "SESSION_RANGE",
        category: "sessions",
        label: `ASIA RANGE (${asia.dayKey})`,
        purpose: "Asian Session High/Low liquidity bounds (00:00–06:00 Europe/London)",
        timeframe: viewedTf,
        lifecycle: "ACTIVE",
        confirmed: true,
        top: asia.high,
        bottom: asia.low,
        anchors: [
          { index: same15 ? asia.startIndex : 0, time: m15Candles[asia.startIndex]?.t ?? null, price: asia.high },
          { index: same15 ? asia.endIndex : 1, time: m15Candles[asia.endIndex]?.t ?? null, price: asia.low },
        ],
        colorRole: "teal",
      },
      {
        id: `lkz-sweep-lvl-${dir}`,
        strategyId: "STRAT_LONDON_KILLZONE",
        type: "HORIZONTAL_LINE",
        category: "levels",
        label: dir === "BUY" ? "ASIA LOW" : "ASIA HIGH",
        purpose: `Swept Asian liquidity pool`,
        timeframe: viewedTf,
        lifecycle: "TESTED_UNFRESH",
        confirmed: true,
        anchors: [{ index: same15 ? asia.startIndex : 0, time: m15Candles[asia.startIndex]?.t ?? null, price: sweptLevel }],
        colorRole: dir === "BUY" ? "buy" : "sell",
      },
    ];

    if (h4Key) {
      drawings.push({
        id: `lkz-4h-${h4Key.id}`,
        strategyId: "STRAT_LONDON_KILLZONE",
        type: "HORIZONTAL_LINE",
        category: "levels",
        label: "4H KEY LEVEL",
        purpose: "Higher-timeframe 4H OB/Rejection Key Level",
        timeframe: viewedTf,
        lifecycle: h4Key.history.lifecycle,
        confirmed: true,
        anchors: [{ index: 0, time: h4Key.history.creationTime, price: h4Key.price }],
        colorRole: "pink",
      });
    }
    if (same15 && tapIdx >= 0) {
      drawings.push({
        id: `lkz-tap-${tapIdx}`,
        strategyId: "STRAT_LONDON_KILLZONE",
        type: "STRUCTURAL_POINT",
        category: "structure",
        label: "TURTLE SOUP / 15M TAP",
        purpose: "Liquidity sweep & tap candle",
        timeframe: "M15",
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [{ index: tapIdx, time: m15Candles[tapIdx].t ?? null, price: sweepExtreme }],
        colorRole: "gold",
      });
    }
    if (same15 && confirmIdx >= 0) {
      drawings.push({
        id: `lkz-conf-${confirmIdx}`,
        strategyId: "STRAT_LONDON_KILLZONE",
        type: "CANDLE_HIGHLIGHT",
        category: "confirmation",
        label: "15M LINE BREAK CONFIRM",
        purpose: "15M line-chart close break inside London Killzone",
        timeframe: "M15",
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [{ index: confirmIdx, time: m15Candles[confirmIdx].t ?? null, price: m15Candles[confirmIdx].c }],
        colorRole: dir === "BUY" ? "buy" : "sell",
      });
    }

    const fxRisk = mkt.assetClass === "FOREX" && mkt.calibration.fxRiskPips;
    const checks: ConditionCheck[] = [
      {
        id: "lkz-window",
        label: "London Killzone (08:00–10:00 Europe/London, DST-aware)",
        state: inLondonWindow || confirmIdx >= 0 ? "pass" : "pending",
        detail: `Current London time: ${londonClock}. Window active: ${inLondonWindow ? "YES" : "NO"}.`,
        governance: "CONFIRMED",
        pages: [65, 86],
      },
      {
        id: "lkz-asia",
        label: `Asian ${dir === "BUY" ? "Low" : "High"} Turtle Soup sweep`,
        state: "pass",
        detail: `Swept ${sweptLevel.toFixed(mkt.decimals)} to ${sweepExtreme.toFixed(mkt.decimals)} at 15M bar ${sweepIdx}.`,
        governance: "CONFIRMED",
        pages: [65, 68, 86],
      },
      {
        id: "lkz-4h",
        label: "4H Key Level confluence",
        state: h4Key ? "pass" : "pending",
        detail: h4Key
          ? `4H ${h4Key.kind} at ${h4Key.price.toFixed(mkt.decimals)} aligns with sweep.`
          : "No nearby 4H MSNR/OCL Key Level found at sweep price.",
        governance: "CONFIRMED",
        pages: [86, 87],
      },
      {
        id: "lkz-15m",
        label: "15M line-chart close break inside Killzone",
        state: confirmIdx >= 0 ? "pass" : "pending",
        detail:
          confirmIdx >= 0
            ? `Confirmed at 15M bar ${confirmIdx} (${m15Candles[confirmIdx].c.toFixed(mkt.decimals)}).`
            : "Awaiting 15M close break inside 08:00–10:00 Europe/London.",
        governance: "CONFIRMED",
        pages: [86, 87],
      },
      {
        id: "lkz-blackline",
        label: "Black Entry Line anchor",
        state: "unclear",
        detail: "Exact anchor rule for Black Entry Line remains UNRESOLVED in source.",
        governance: "UNRESOLVED",
        pages: [86, 87],
      },
    ];

    out.push(
      buildSetupResult({
        symbol,
        strategyId: "STRAT_LONDON_KILLZONE",
        variant: dir === "BUY" ? "LKZ_BUY" : "LKZ_SELL",
        direction: dir,
        primaryTimeframe: "H4",
        executionTimeframe: "M15",
        status,
        statusReason,
        explanation: `London Killzone (${dir}) on ${symbol}. Asian Range [${asia.low.toFixed(mkt.decimals)}–${asia.high.toFixed(mkt.decimals)}] swept at ${sweepExtreme.toFixed(mkt.decimals)}. ${fxRisk ? `FX 5–10 pip reference applies (${fxRisk[0]}–${fxRisk[1]} pips).` : `Forex 5–10 pip rule is NOT applied to ${mkt.assetClass}.`}`,
        anchorKey: `${asia.dayKey}-${dir}-${sweepIdx}`,
        structuralPoints: [
          { role: "Turtle Soup Sweep", index: sweepIdx, time: m15Candles[sweepIdx].t ?? null, price: sweepExtreme, confirmedAt: sweepIdx, timeframe: "M15" },
          ...(confirmIdx >= 0
            ? [{ role: "15M Line Break", index: confirmIdx, time: m15Candles[confirmIdx].t ?? null, price: m15Candles[confirmIdx].c, confirmedAt: confirmIdx, timeframe: "M15" as Timeframe }]
            : []),
        ],
        trendlines: [],
        horizontalLevels: [
          { label: dir === "BUY" ? "Asia Low" : "Asia High", price: sweptLevel, originIndex: asia.endIndex, originTime: m15Candles[asia.endIndex]?.t ?? null, lifecycle: asiaLifecycle },
          ...(h4Key
            ? [{ label: "4H Key Level", price: h4Key.price, originIndex: h4Key.history.creationIndex, originTime: h4Key.history.creationTime, lifecycle: h4Key.history }]
            : []),
        ],
        zones: [
          {
            label: `Asia Range (${asia.dayKey})`,
            top: asia.high,
            bottom: asia.low,
            startIndex: asia.startIndex,
            endIndex: asia.endIndex,
            lifecycle: asiaLifecycle,
          },
        ],
        confirmation: {
          confirmed: status === "CONFIRMED",
          index: confirmIdx >= 0 ? confirmIdx : null,
          time: confirmIdx >= 0 ? m15Candles[confirmIdx].t ?? null : null,
          price: confirmIdx >= 0 ? m15Candles[confirmIdx].c : null,
          rule: "15M line-chart close break inside 08:00–10:00 Europe/London.",
        },
        extension: null,
        planning: {
          planningStatus: "MANUAL_INPUT_REQUIRED",
          entry: null,
          entryBasis: "Black Entry Line anchor is UNRESOLVED in source.",
          stopLoss: null,
          stopBasis: fxRisk
            ? `Manual input required (source notes 5–10 pips for FX, exact anchor unresolved).`
            : `Manual input required (FX pip rule not applicable to ${mkt.id}).`,
          takeProfits: [],
          invalidationLevel: sweepExtreme,
          invalidationRule: `Close beyond Turtle Soup extreme (${sweepExtreme.toFixed(mkt.decimals)}).`,
          riskReward: null,
          note: "Manual input required for Black Entry Line, SL and TP.",
        },
        checks,
        invalidationConditions: [`Price closes beyond the Turtle Soup sweep extreme (${sweepExtreme.toFixed(mkt.decimals)}).`],
        drawings,
      }),
    );
  }

  return out;
}
