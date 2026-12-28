import { detectApa, projectKey } from "../apa";
import type { Market } from "../markets";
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
 * Strategy 1: STRAT_APA_BREAKOUT (APA Structural Breakout & Pullback)
 * - Structural timeframe: 4H (H4)
 * - Execution visualization timeframe: 15M (M15) without extra mandatory 15M confirmation
 * - Uses instrument-calibrated minimum move threshold unless overridden
 * - Draws LOW/HIGH/HL/HH (or HIGH/LOW/LH/LL), diagonal KEY (bar-index), horizontal PO1, and 4H close confirmation candle
 * - Never fabricates SL/TP: explicit MANUAL_INPUT_REQUIRED
 */
export function evaluateApaStrategy(
  symbol: string,
  mkt: Market,
  h4Candles: Candle[] | undefined,
  viewedTf: Timeframe,
  settings: EngineSettings,
): SetupResult[] {
  if (!h4Candles || !h4Candles.length) return [];

  const minMovePct = settings.apaMinMovePct ?? mkt.calibration.minMovePct;
  const res = detectApa(h4Candles, 14400, {
    pivotLeft: settings.pivotLeft,
    pivotRight: settings.pivotRight,
    minMovePct,
    anchor: settings.apaAnchor,
  });

  if (res.status === "NO_SETUP" || !res.direction || !res.variant) {
    if (res.status === "UNCLEAR" && res.dataIssues.length > 0) {
      return [
        buildSetupResult({
          symbol,
          strategyId: "STRAT_APA_BREAKOUT",
          variant: "APA_UNCLEAR",
          direction: "BUY",
          primaryTimeframe: "H4",
          executionTimeframe: "M15",
          status: "UNCLEAR",
          statusReason: res.reason,
          explanation: res.explanation,
          anchorKey: "UNCLEAR",
          structuralPoints: [],
          trendlines: [],
          horizontalLevels: [],
          zones: [],
          confirmation: { confirmed: false, index: null, time: null, price: null, rule: "Completed 4H close beyond PO1 required." },
          extension: null,
          planning: {
            planningStatus: "MANUAL_INPUT_REQUIRED",
            entry: null,
            entryBasis: "Manual input required",
            stopLoss: null,
            stopBasis: "Manual input required (no verified APA SL rule)",
            takeProfits: [],
            invalidationLevel: null,
            invalidationRule: "Unresolved in source",
            riskReward: null,
            note: "Manual input required. Data or history insufficient for APA classification.",
          },
          checks: [
            {
              id: "apa-data",
              label: "Clean 4H history",
              state: "unclear",
              detail: res.reason,
              governance: "CONFIRMED",
            },
          ],
          invalidationConditions: ["Clean 4H candle history required before classification."],
          drawings: [],
        }),
      ];
    }
    return [];
  }

  const dir = res.direction;
  const status: SetupStatus = res.status as SetupStatus;
  const sameTf = viewedTf === "H4";

  // Map 4H bar index onto viewed timeframe only by timestamp when viewing another frame (e.g. M15 execution visualization)
  const points = res.points.map((p) => ({
    role: p.role,
    index: p.index,
    time: p.time,
    price: p.price,
    confirmedAt: p.confirmedAt,
    timeframe: "H4" as Timeframe,
  }));

  const drawings: Omit<DrawingAnnotation, "setupId">[] = [];
  if (sameTf) {
    for (const pt of points) {
      drawings.push({
        id: `apa-pt-${pt.role}-${pt.index}`,
        strategyId: "STRAT_APA_BREAKOUT",
        type: "STRUCTURAL_POINT",
        category: "structure",
        label: pt.role,
        purpose: `APA structural ${pt.role} (${settings.apaAnchor} anchor)`,
        timeframe: "H4",
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [{ index: pt.index, time: pt.time, price: pt.price }],
        colorRole: dir === "BUY" ? "buy" : "sell",
      });
    }
  }

  if (res.key && sameTf) {
    drawings.push({
      id: `apa-key-${res.key.from.index}-${res.key.to.index}`,
      strategyId: "STRAT_APA_BREAKOUT",
      type: "EXTENDED_TRENDLINE",
      category: "trendlines",
      label: "KEY",
      purpose: `Diagonal KEY trendline connecting ${res.key.from.role} -> ${res.key.to.role}`,
      timeframe: "H4",
      lifecycle: "ACTIVE",
      confirmed: true,
      anchors: [
        { index: res.key.from.index, time: res.key.from.time, price: res.key.from.price },
        { index: res.key.to.index, time: res.key.to.time, price: res.key.to.price },
      ],
      slope: res.key.slope,
      colorRole: "ink",
      style: "solid",
    });
  }

  const po1Lifecycle: LifecycleHistory = {
    creationIndex: res.po1 ? res.po1.index : 0,
    creationTime: res.po1 ? res.po1.time : null,
    originalRole: dir === "BUY" ? "PO1_HIGH" : "PO1_LOW",
    currentRole: res.confirmation ? "PO1_BROKEN_CONFIRMED" : "PO1_AWAITING_CLOSE",
    lifecycle: res.confirmation ? "FLIPPED_FRESH" : "FRESH_UNTOUCHED",
    touchCount: 0,
    firstTouch: null,
    lastTouch: null,
    breakTime: res.confirmation?.time ?? null,
    breakIndex: res.confirmation?.index ?? null,
    flipTime: res.confirmation?.time ?? null,
    flipIndex: res.confirmation?.index ?? null,
    retestHistory: [],
    invalidationReason: status === "INVALIDATED" ? res.reason : null,
  };

  if (res.po1) {
    drawings.push({
      id: `apa-po1-${res.po1.index}`,
      strategyId: "STRAT_APA_BREAKOUT",
      type: "HORIZONTAL_LINE",
      category: "levels",
      label: "PO1",
      purpose: `Horizontal PO1 at ${points[1]?.role ?? "opposing pivot"}`,
      timeframe: viewedTf,
      lifecycle: po1Lifecycle.lifecycle,
      confirmed: !!res.confirmation,
      anchors: [{ index: sameTf ? res.po1.index : 0, time: res.po1.time, price: res.po1.price }],
      colorRole: "pink",
      style: "solid",
    });
  }

  if (res.confirmation && sameTf) {
    drawings.push({
      id: `apa-conf-${res.confirmation.index}`,
      strategyId: "STRAT_APA_BREAKOUT",
      type: "CANDLE_HIGHLIGHT",
      category: "confirmation",
      label: "CONFIRMATION (4H CLOSE)",
      purpose: "Completed 4H candle closed beyond PO1",
      timeframe: "H4",
      lifecycle: "ACTIVE",
      confirmed: true,
      anchors: [{ index: res.confirmation.index, time: res.confirmation.time, price: res.confirmation.close }],
      colorRole: dir === "BUY" ? "buy" : "sell",
    });
  }

  const checks: ConditionCheck[] = res.checks.map((c) => ({
    id: `apa-${c.id}`,
    label: c.label,
    state: c.state === "wait" ? "pending" : c.state === "unknown" ? "unclear" : c.state,
    detail: c.detail,
    governance:
      c.id === "key-break" || c.id === "planning"
        ? "UNRESOLVED"
        : c.id === "structure" || c.id === "key" || c.id === "po1" || c.id === "breakout"
          ? "CONFIRMED"
          : "ENGINEERING_ASSUMPTION",
    pages: [4, 36, 37],
  }));

  const lastIdx = h4Candles.length - 1;
  return [
    buildSetupResult({
      symbol,
      strategyId: "STRAT_APA_BREAKOUT",
      variant: res.variant,
      direction: dir,
      primaryTimeframe: "H4",
      executionTimeframe: "M15",
      status,
      statusReason: res.reason,
      explanation: `${res.explanation} Calibrated swing threshold for ${mkt.id}: ${minMovePct.toFixed(2)}%.`,
      anchorKey: `${points.map((p) => p.index).join("-")}_${settings.apaAnchor}`,
      structuralPoints: points,
      trendlines: res.key
        ? [
            {
              label: "KEY",
              from: { index: res.key.from.index, time: res.key.from.time, price: res.key.from.price },
              to: { index: res.key.to.index, time: res.key.to.time, price: res.key.to.price },
              slope: res.key.slope,
              touches: 2,
              projectedNow: projectKey(res.key, lastIdx),
            },
          ]
        : [],
      horizontalLevels: res.po1
        ? [
            {
              label: "PO1",
              price: res.po1.price,
              originIndex: res.po1.index,
              originTime: res.po1.time,
              lifecycle: po1Lifecycle,
            },
          ]
        : [],
      zones: [],
      confirmation: {
        confirmed: !!res.confirmation,
        index: res.confirmation?.index ?? null,
        time: res.confirmation?.time ?? null,
        price: res.confirmation?.close ?? null,
        rule: "Completed 4H candle closing beyond PO1 (wicks and unfinished candles excluded).",
      },
      extension: res.po1 && res.extension
        ? {
            referenceLabel: "PO1",
            referencePrice: res.po1.price,
            distancePrice: res.extension.price,
            distanceAtr: res.extension.atr,
          }
        : null,
      planning: {
        planningStatus: "MANUAL_INPUT_REQUIRED",
        entry: res.confirmation ? res.confirmation.close : null,
        entryBasis: res.confirmation
          ? "15M execution & pullback timing is left to the trader (Section 4.8). PO1 reference shown."
          : "Awaiting completed 4H close beyond PO1.",
        stopLoss: null,
        stopBasis: "Manual input required (no verified APA stop-loss rule in source).",
        takeProfits: [],
        invalidationLevel: points[0]?.price ?? null,
        invalidationRule: `Engineering assumption: pivot beyond structural ${dir === "BUY" ? "LOW" : "HIGH"} before breakout invalidates structure. KEY-break invalidation is UNRESOLVED.`,
        riskReward: null,
        note: "Manual input required for SL and TP. Late-entry and pullback assessment on 15M belongs to the trader.",
      },
      checks,
      invalidationConditions: [
        `Confirmed pivot beyond structural ${dir === "BUY" ? "LOW" : "HIGH"} (${points[0]?.price.toFixed(mkt.decimals) ?? "n/a"}) before 4H breakout close.`,
        "KEY trendline break invalidation remains UNRESOLVED in source.",
      ],
      drawings,
    }),
  ];
}
