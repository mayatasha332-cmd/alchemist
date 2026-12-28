import type { Market } from "../markets";
import {
  atrSeries,
  detectCausalPivots,
  detectMsnrAndOclLevels,
  projectLineChartTrendlines,
} from "../primitives";
import type {
  Candle,
  ConditionCheck,
  DrawingAnnotation,
  EngineSettings,
  SetupResult,
  SetupStatus,
  Timeframe,
} from "../types";
import { buildSetupResult } from "./shared";

/**
 * Strategy 2: STRAT_TRENDLINE_123 (Trendline 1-2-3 + Optional Point C + OCL/RBS/SBR Confluence)
 * Pages 28, 45–57, 58, 61, 63, 107, 120, 131–136.
 *
 * - Marks Point 1 and Point 2 on Line Chart (close vertices)
 * - Projects trendline forward via bar-index mathematics
 * - Monitors Point 3 (3rd touch) and optional Point C confirmation close (pp. 134–135)
 * - Checks confluence with OCL / RBS / SBR (pp. 28, 58, 61)
 * - Preserves Bearish Keys 1..6 (pp. 46-51) & Bullish Keys 1..6 (pp. 52-57)
 */
export function evaluateTrendline123Strategy(
  symbol: string,
  mkt: Market,
  candles: Candle[] | undefined,
  timeframe: Timeframe,
  executionTf: Timeframe,
  settings: EngineSettings,
): SetupResult[] {
  if (!candles || candles.length < 30) return [];

  const n = candles.length;
  const now = n - 1;
  const atr = atrSeries(candles);
  const lastAtr = atr[now] || 1e-6;
  const touchAtr = settings.tlTouchAtr ?? mkt.calibration.touchAtr;
  const pivots = detectCausalPivots(candles, 3, 3, "close", now);
  const lines = projectLineChartTrendlines(candles, pivots, atr, touchAtr, true);
  const msnrLevels = detectMsnrAndOclLevels(candles, atr, mkt);

  const results: SetupResult[] = [];
  const bestPerDir: Record<"BUY" | "SELL", SetupResult | null> = { BUY: null, SELL: null };

  for (const tl of lines) {
    const dir = tl.side === "SUPPORT_LINE" ? "BUY" : "SELL";
    if (bestPerDir[dir]) continue;

    const projNow = tl.priceAt(now);
    const distAtr = Math.abs(candles[now].c - projNow) / lastAtr;
    if (distAtr > 6 && tl.touches.length < 3) continue;

    const p1 = tl.p1;
    const p2 = tl.p2;
    const p3 = tl.touches.length >= 3 ? tl.touches[2] : null;

    // Optional Point C confirmation close after touch 3 (pp. 134-135)
    let pointC: { index: number; time: number | null; price: number } | null = null;
    if (p3) {
      for (let k = p3.index + 1; k < n; k++) {
        const confirm =
          dir === "BUY"
            ? candles[k].c > candles[p3.index].h && candles[k].c > tl.priceAt(k)
            : candles[k].c < candles[p3.index].l && candles[k].c < tl.priceAt(k);
        if (confirm) {
          pointC = { index: k, time: candles[k].t ?? null, price: candles[k].c };
          break;
        }
      }
    }

    // Check confluence with OCL / RBS / SBR near Point 3 or projected line
    const refPrice = p3 ? p3.price : projNow;
    const confluenceLevel = msnrLevels.find(
      (l) => l.direction === dir && Math.abs(l.price - refPrice) <= 0.65 * lastAtr,
    );

    // Optional secondary SL trendline (p. 61)
    const secondarySlLine = lines.find(
      (other) =>
        other !== tl &&
        other.side === tl.side &&
        (dir === "BUY" ? other.priceAt(now) < projNow : other.priceAt(now) > projNow),
    );

    // Map slope / structural key variant label from pp. 46-57
    const angleRatio = (p2.price - p1.price) / Math.max(1e-9, lastAtr * (p2.index - p1.index));
    const keyNum = Math.min(6, Math.max(1, Math.round(Math.abs(angleRatio) * 6) + 1));
    const variant = confluenceLevel
      ? "TL123_HTF_OCL_RBS_SBR"
      : pointC && settings.requirePointC
        ? "TL123_POINT_C_CONFIRM"
        : dir === "BUY"
          ? `TL123_BULL_KEY_${keyNum}`
          : `TL123_BEAR_KEY_${keyNum}`;

    let status: SetupStatus;
    let statusReason: string;
    if (tl.brokenAt !== null) {
      status = "INVALIDATED";
      statusReason = `Line-chart trendline broken by close at bar ${tl.brokenAt}.`;
    } else if (!p3) {
      status = "FORMING";
      statusReason = `Points 1 and 2 anchored on line chart; awaiting third interaction (Point 3) with projected trendline.`;
    } else if (settings.requirePointC && !pointC) {
      status = "AWAITING_CONFIRMATION";
      statusReason = `Third touch (Point 3) detected at bar ${p3.index}; awaiting Point C confirmation close.`;
    } else {
      status = "CONFIRMED";
      statusReason = pointC
        ? `Trendline 1-2-3 confirmed with Point 3 (bar ${p3.index}) and Point C close (bar ${pointC.index}).`
        : `Third touch (Point 3) reached on line-chart projected trendline at bar ${p3.index}.`;
    }

    const checks: ConditionCheck[] = [
      {
        id: "tl-12",
        label: "Point 1 & Point 2 anchored on line chart",
        state: "pass",
        detail: `Anchors at bar ${p1.index} (${p1.price.toFixed(mkt.decimals)}) and bar ${p2.index} (${p2.price.toFixed(mkt.decimals)}).`,
        governance: "CONFIRMED",
        pages: [45, 57],
      },
      {
        id: "tl-3",
        label: "Point 3 (third interaction)",
        state: tl.brokenAt !== null ? "fail" : p3 ? "pass" : "pending",
        detail: p3
          ? `Touch 3 occurred at bar ${p3.index} (${p3.price.toFixed(mkt.decimals)}).`
          : `Projected trendline currently at ${projNow.toFixed(mkt.decimals)} (${distAtr.toFixed(2)} ATR away).`,
        governance: "CONFIRMED",
        pages: [45, 57],
      },
      {
        id: "tl-c",
        label: settings.requirePointC ? "Point C confirmation close (required)" : "Point C confirmation close (optional)",
        state: pointC ? "pass" : settings.requirePointC ? "pending" : "unclear",
        detail: pointC
          ? `Close confirmed at bar ${pointC.index} (${pointC.price.toFixed(mkt.decimals)}).`
          : "Whether Point C is mandatory across all variants is UNRESOLVED (configurable).",
        governance: "UNRESOLVED",
        pages: [134, 135],
      },
      {
        id: "tl-conf",
        label: "OCL / RBS / SBR confluence",
        state: confluenceLevel ? "pass" : "unclear",
        detail: confluenceLevel
          ? `Aligned with ${confluenceLevel.kind} at ${confluenceLevel.price.toFixed(mkt.decimals)}.`
          : "No overlapping OCL/RBS/SBR level within 0.65 ATR (not required for basic 1-2-3 keys).",
        governance: "CONFIRMED",
        pages: [28, 58, 61],
      },
    ];

    const drawings: Omit<DrawingAnnotation, "setupId">[] = [
      {
        id: `tl123-line-${p1.index}-${p2.index}`,
        strategyId: "STRAT_TRENDLINE_123",
        type: "EXTENDED_TRENDLINE",
        category: "trendlines",
        label: "TL KEY (1-2-3)",
        purpose: "Bar-index projected line-chart trendline from Point 1 to Point 2",
        timeframe,
        lifecycle: tl.brokenAt !== null ? "INVALIDATED_BROKEN" : "ACTIVE",
        confirmed: !!p3,
        anchors: [p1, p2],
        slope: tl.slope,
        colorRole: "ink",
      },
      {
        id: `tl123-p1-${p1.index}`,
        strategyId: "STRAT_TRENDLINE_123",
        type: "STRUCTURAL_POINT",
        category: "structure",
        label: "1",
        purpose: "Trendline Anchor 1 (Line Chart)",
        timeframe,
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [p1],
        colorRole: dir === "BUY" ? "buy" : "sell",
      },
      {
        id: `tl123-p2-${p2.index}`,
        strategyId: "STRAT_TRENDLINE_123",
        type: "STRUCTURAL_POINT",
        category: "structure",
        label: "2",
        purpose: "Trendline Anchor 2 (Line Chart)",
        timeframe,
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [p2],
        colorRole: dir === "BUY" ? "buy" : "sell",
      },
    ];

    if (p3) {
      drawings.push({
        id: `tl123-p3-${p3.index}`,
        strategyId: "STRAT_TRENDLINE_123",
        type: "STRUCTURAL_POINT",
        category: "confirmation",
        label: "3 (ENTRY 3)",
        purpose: "Third touch interaction on 1-2-3 trendline",
        timeframe,
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [p3],
        colorRole: "pink",
      });
    }
    if (pointC) {
      drawings.push({
        id: `tl123-pc-${pointC.index}`,
        strategyId: "STRAT_TRENDLINE_123",
        type: "CANDLE_HIGHLIGHT",
        category: "confirmation",
        label: "C",
        purpose: "Point C confirmation candle close",
        timeframe,
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [pointC],
        colorRole: dir === "BUY" ? "buy" : "sell",
      });
    }
    if (confluenceLevel) {
      drawings.push({
        id: `tl123-lvl-${confluenceLevel.id}`,
        strategyId: "STRAT_TRENDLINE_123",
        type: "HORIZONTAL_LINE",
        category: "levels",
        label: confluenceLevel.kind === "OCL_RUN" ? "OCL" : confluenceLevel.kind,
        purpose: "Confluence OCL/RBS/SBR level at 3rd touch",
        timeframe,
        lifecycle: confluenceLevel.history.lifecycle,
        confirmed: true,
        anchors: [{ index: confluenceLevel.history.creationIndex, time: confluenceLevel.history.creationTime, price: confluenceLevel.price }],
        colorRole: "pink",
      });
    }
    if (secondarySlLine) {
      drawings.push({
        id: `tl123-sl-line-${secondarySlLine.p1.index}`,
        strategyId: "STRAT_TRENDLINE_123",
        type: "EXTENDED_TRENDLINE",
        category: "planning",
        label: "SL TRENDLINE",
        purpose: "Secondary trendline SL reference (p. 61)",
        timeframe,
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [secondarySlLine.p1, secondarySlLine.p2],
        slope: secondarySlLine.slope,
        colorRole: "sell",
        style: "dashed",
      });
    }

    const slRef = secondarySlLine ? secondarySlLine.priceAt(now) : null;
    const setup = buildSetupResult({
      symbol,
      strategyId: "STRAT_TRENDLINE_123",
      variant,
      direction: dir,
      primaryTimeframe: timeframe,
      executionTimeframe: executionTf,
      status,
      statusReason,
      explanation: `Trendline 1-2-3 (${variant}) on ${symbol} ${timeframe}. Point 1 (${p1.price.toFixed(mkt.decimals)}) and Point 2 (${p2.price.toFixed(mkt.decimals)}) define the line-chart trendline${p3 ? `; Point 3 touched at ${p3.price.toFixed(mkt.decimals)}` : ""}${confluenceLevel ? ` with ${confluenceLevel.kind} confluence` : ""}.`,
      anchorKey: `${p1.index}-${p2.index}-${variant}`,
      structuralPoints: [
        { role: "Point 1", index: p1.index, time: p1.time, price: p1.price, confirmedAt: p1.index + 3, timeframe },
        { role: "Point 2", index: p2.index, time: p2.time, price: p2.price, confirmedAt: p2.index + 3, timeframe },
        ...(p3 ? [{ role: "Point 3", index: p3.index, time: p3.time, price: p3.price, confirmedAt: p3.index, timeframe }] : []),
        ...(pointC ? [{ role: "Point C", index: pointC.index, time: pointC.time, price: pointC.price, confirmedAt: pointC.index, timeframe }] : []),
      ],
      trendlines: [
        {
          label: "TL KEY (1-2-3)",
          from: p1,
          to: p2,
          slope: tl.slope,
          touches: tl.touches.length,
          projectedNow: projNow,
        },
      ],
      horizontalLevels: confluenceLevel
        ? [
            {
              label: confluenceLevel.kind,
              price: confluenceLevel.price,
              originIndex: confluenceLevel.history.creationIndex,
              originTime: confluenceLevel.history.creationTime,
              lifecycle: confluenceLevel.history,
            },
          ]
        : [],
      zones: [],
      confirmation: {
        confirmed: status === "CONFIRMED",
        index: pointC?.index ?? p3?.index ?? null,
        time: pointC?.time ?? p3?.time ?? null,
        price: pointC?.price ?? p3?.price ?? null,
        rule: settings.requirePointC
          ? "Point 3 touch + Point C confirmation close."
          : "Point 3 touch on projected line-chart trendline.",
      },
      extension: null,
      planning: {
        planningStatus: slRef !== null ? "PARTIAL_MANUAL_REQUIRED" : "MANUAL_INPUT_REQUIRED",
        entry: p3 ? p3.price : projNow,
        entryBasis: p3 ? "Point 3 interaction / projected line level." : "Projected trendline level.",
        stopLoss: slRef,
        stopBasis: slRef !== null ? "Secondary SL trendline reference (p. 61)." : "Manual input required (touch tolerance & SL unresolved).",
        takeProfits: [],
        invalidationLevel: tl.priceAt(now),
        invalidationRule: "Line-chart close violating the projected 1-2-3 trendline.",
        riskReward: null,
        note: "Manual input required for TP (and SL if no secondary trendline is present).",
      },
      checks,
      invalidationConditions: [
        "Candle close cleanly beyond the projected 1-2-3 trendline invalidates the setup.",
        "Exact touch tolerance & Point C requirement remain configurable until verified.",
      ],
      drawings,
    });

    bestPerDir[dir] = setup;
    results.push(setup);
  }

  return results;
}
