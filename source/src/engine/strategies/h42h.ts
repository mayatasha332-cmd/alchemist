import type { Market } from "../markets";
import { atrSeries, detectMsnrAndOclLevels } from "../primitives";
import type {
  Candle,
  ConditionCheck,
  DrawingAnnotation,
  EngineSettings,
  LifecycleHistory,
  LifecycleState,
  RetestRecord,
  SetupResult,
  SetupStatus,
  Timeframe,
} from "../types";
import { buildSetupResult } from "./shared";

export type GapStage =
  | "GAP_IDENTIFIED"
  | "GAP_TOUCHED"
  | "GAP_PENETRATED"
  | "GAP_BROKEN"
  | "GAP_FLIPPED"
  | "GAP_RETESTED";

/**
 * Strategy 3: STRAT_H4_2H_DECISION (H4 + 2H Decision Level)
 * Pages 17, 20, 23–27, 32, 33, 118, 130.
 *
 * - Identifies qualifying HTF SnR + H4 engulfing breakout
 * - Maps the associated 2H open-close body gap (Decision Level)
 * - Explicitly tracks all 6 gap lifecycle stages:
 *   IDENTIFIED -> TOUCHED -> PENETRATED -> BROKEN -> FLIPPED (RBS/SBR) -> RETESTED
 * - Never auto-treats a wick penetration as a confirmed polarity flip!
 * - Refines OCL inside the flipped 2H gap; trades the retest, never the initial break.
 */
export function evaluateH42hStrategy(
  symbol: string,
  mkt: Market,
  h4Candles: Candle[] | undefined,
  h2Candles: Candle[] | undefined,
  viewedTf: Timeframe,
  executionTf: Timeframe,
  settings: EngineSettings,
): SetupResult[] {
  if (!h4Candles || h4Candles.length < 25 || !h2Candles || h2Candles.length < 20) return [];

  const h4Atr = atrSeries(h4Candles);
  const h2Atr = atrSeries(h2Candles);
  const h4Levels = detectMsnrAndOclLevels(h4Candles, h4Atr, mkt);
  const out: SetupResult[] = [];

  // Look for recent H4 engulfing breakout candles at an HTF SnR level
  for (let i = Math.max(5, h4Candles.length - 30); i < h4Candles.length; i++) {
    const prev = h4Candles[i - 1];
    const curr = h4Candles[i];
    const a4 = h4Atr[i] || 1e-6;
    const isBullEngulf = prev.c < prev.o && curr.c > curr.o && curr.c > prev.h && (curr.c - curr.o) >= mkt.calibration.breakBodyAtr * a4;
    const isBearEngulf = prev.c > prev.o && curr.c < curr.o && curr.c < prev.l && (curr.o - curr.c) >= mkt.calibration.breakBodyAtr * a4;
    if (!isBullEngulf && !isBearEngulf) continue;

    const dir = isBullEngulf ? "BUY" : "SELL";
    const htfSnr = h4Levels.find(
      (l) => l.history.creationIndex < i && l.price >= Math.min(curr.l, prev.l) - 0.5 * a4 && l.price <= Math.max(curr.h, prev.h) + 0.5 * a4,
    );
    if (!htfSnr) continue;

    // Locate corresponding 2H open-close gap around the H4 breakout timestamp
    const h4Time = curr.t;
    const h2Idx =
      h4Time !== undefined
        ? h2Candles.findIndex((k) => (k.t ?? 0) >= h4Time)
        : Math.max(1, Math.min(h2Candles.length - 2, i * 2));
    if (h2Idx < 1 || h2Idx >= h2Candles.length - 1) continue;

    // 2H Decision Gap: body gap / OCL boundary between adjacent 2H bars inside the breakout
    const gA = h2Candles[h2Idx - 1];
    const gB = h2Candles[h2Idx];
    const a2 = h2Atr[h2Idx] || 1e-6;
    const bodyGapTop = Math.max(gA.c, gB.o, Math.max(gA.o, gA.c));
    const bodyGapBot = Math.min(gA.c, gB.o, Math.min(gA.o, gA.c));
    const oclRefined = gB.o; // shared open/close decision boundary
    const gapTop = Math.max(oclRefined + 0.15 * a2, bodyGapTop);
    const gapBot = Math.min(oclRefined - 0.15 * a2, bodyGapBot);
    if (gapTop - gapBot < mkt.calibration.gapMinAtr * a2 * 0.5) continue;

    // Track 2H gap lifecycle from h2Idx + 1 onward
    let stage: GapStage = "GAP_IDENTIFIED";
    let touchCount = 0;
    let firstTouch: { index: number; time: number | null } | null = null;
    let lastTouch: { index: number; time: number | null } | null = null;
    let breakIdx: number | null = null;
    let flipIdx: number | null = null;
    let retestIdx: number | null = null;
    const retestHistory: RetestRecord[] = [];

    for (let k = h2Idx + 1; k < h2Candles.length; k++) {
      const b = h2Candles[k];
      const bt = b.t ?? null;
      if (dir === "BUY") {
        // Expect gap initially broken downward or revisited, then broken upward / flipped to RBS and retested from above
        if (stage === "GAP_IDENTIFIED" || stage === "GAP_TOUCHED" || stage === "GAP_PENETRATED") {
          if (b.l <= gapTop && b.h >= gapBot) {
            touchCount++;
            if (!firstTouch) firstTouch = { index: k, time: bt };
            lastTouch = { index: k, time: bt };
            retestHistory.push({ index: k, time: bt, price: b.l, role: "2H_GAP" });
            const wickedThrough = b.l < gapBot;
            const closedBeyond = b.c > gapTop;
            if (closedBeyond) {
              stage = "GAP_FLIPPED";
              breakIdx = k;
              flipIdx = k;
            } else if (wickedThrough) {
              stage = settings.h42hRequireBodyBreak ? "GAP_PENETRATED" : "GAP_BROKEN";
            } else {
              stage = "GAP_TOUCHED";
            }
          }
        } else if (stage === "GAP_BROKEN" || stage === "GAP_FLIPPED") {
          if (b.c < gapBot - 0.3 * a2) {
            // Invalidated below decision gap
            stage = "GAP_PENETRATED";
            break;
          }
          if (b.l <= gapTop && b.c >= gapBot) {
            stage = "GAP_RETESTED";
            retestIdx = k;
            touchCount++;
            lastTouch = { index: k, time: bt };
            retestHistory.push({ index: k, time: bt, price: oclRefined, role: "RBS_RETEST" });
          }
        }
      } else {
        if (stage === "GAP_IDENTIFIED" || stage === "GAP_TOUCHED" || stage === "GAP_PENETRATED") {
          if (b.h >= gapBot && b.l <= gapTop) {
            touchCount++;
            if (!firstTouch) firstTouch = { index: k, time: bt };
            lastTouch = { index: k, time: bt };
            retestHistory.push({ index: k, time: bt, price: b.h, role: "2H_GAP" });
            const wickedThrough = b.h > gapTop;
            const closedBeyond = b.c < gapBot;
            if (closedBeyond) {
              stage = "GAP_FLIPPED";
              breakIdx = k;
              flipIdx = k;
            } else if (wickedThrough) {
              stage = settings.h42hRequireBodyBreak ? "GAP_PENETRATED" : "GAP_BROKEN";
            } else {
              stage = "GAP_TOUCHED";
            }
          }
        } else if (stage === "GAP_BROKEN" || stage === "GAP_FLIPPED") {
          if (b.c > gapTop + 0.3 * a2) {
            stage = "GAP_PENETRATED";
            break;
          }
          if (b.h >= gapBot && b.c <= gapTop) {
            stage = "GAP_RETESTED";
            retestIdx = k;
            touchCount++;
            lastTouch = { index: k, time: bt };
            retestHistory.push({ index: k, time: bt, price: oclRefined, role: "SBR_RETEST" });
          }
        }
      }
    }

    // Also allow fresh immediate retest of H4 breakout 2H OCL if price returned straight to oclRefined without breaking
    let status: SetupStatus;
    let statusReason: string;
    if (stage === "GAP_RETESTED") {
      status = "CONFIRMED";
      statusReason = `H4 breakout + 2H gap flipped (${dir === "BUY" ? "RBS" : "SBR"}) and retested at refined OCL (bar ${retestIdx}).`;
    } else if (stage === "GAP_FLIPPED" || stage === "GAP_BROKEN") {
      status = "AWAITING_CONFIRMATION";
      statusReason = `2H Decision Level broken & flipped (${dir === "BUY" ? "RBS" : "SBR"}). Trade the retest at OCL (${oclRefined.toFixed(mkt.decimals)}), never the initial break.`;
    } else if (stage === "GAP_PENETRATED") {
      status = "AWAITING_CONFIRMATION";
      statusReason = `2H Decision Level only wick-penetrated (unresolved whether wick counts as confirmed flip).`;
    } else {
      status = "FORMING";
      statusReason = `H4 engulfing breakout and 2H Decision Gap identified (${stage}); waiting for break, flip, and retest.`;
    }

    const lifecycleState: LifecycleState =
      stage === "GAP_FLIPPED"
        ? "FLIPPED_FRESH"
        : stage === "GAP_RETESTED" || stage === "GAP_TOUCHED" || stage === "GAP_PENETRATED"
          ? "TESTED_UNFRESH"
          : "FRESH_UNTOUCHED";

    const lifecycleHistory: LifecycleHistory = {
      creationIndex: h2Idx,
      creationTime: h2Candles[h2Idx].t ?? null,
      originalRole: "2H_DECISION_GAP",
      currentRole: dir === "BUY" ? "RBS_OCL" : "SBR_OCL",
      lifecycle: lifecycleState,
      touchCount,
      firstTouch,
      lastTouch,
      breakTime: breakIdx !== null ? h2Candles[breakIdx].t ?? null : null,
      breakIndex: breakIdx,
      flipTime: flipIdx !== null ? h2Candles[flipIdx].t ?? null : null,
      flipIndex: flipIdx,
      retestHistory,
      invalidationReason: null,
    };

    const sameH4 = viewedTf === "H4";
    const sameH2 = viewedTf === "H2";
    const drawings: Omit<DrawingAnnotation, "setupId">[] = [
      {
        id: `h42h-snr-${i}`,
        strategyId: "STRAT_H4_2H_DECISION",
        type: "HORIZONTAL_LINE",
        category: "levels",
        label: "HTF SNR",
        purpose: "Qualifying higher-timeframe SnR level",
        timeframe: viewedTf,
        lifecycle: htfSnr.history.lifecycle,
        confirmed: true,
        anchors: [{ index: sameH4 ? htfSnr.history.creationIndex : 0, time: htfSnr.history.creationTime, price: htfSnr.price }],
        colorRole: "ink",
      },
      {
        id: `h42h-gap-${i}`,
        strategyId: "STRAT_H4_2H_DECISION",
        type: "ZONE",
        category: "zones",
        label: "2H DECISION GAP",
        purpose: `2H Open-Close Decision Level Gap (${stage})`,
        timeframe: viewedTf,
        lifecycle: lifecycleState,
        confirmed: stage === "GAP_FLIPPED" || stage === "GAP_RETESTED",
        top: gapTop,
        bottom: gapBot,
        anchors: [
          { index: sameH2 ? h2Idx : sameH4 ? i : 0, time: gB.t ?? null, price: gapTop },
          { index: h2Candles.length - 1, time: h2Candles[h2Candles.length - 1].t ?? null, price: gapBot },
        ],
        colorRole: dir === "BUY" ? "buy" : "sell",
      },
      {
        id: `h42h-ocl-${i}`,
        strategyId: "STRAT_H4_2H_DECISION",
        type: "HORIZONTAL_LINE",
        category: "levels",
        label: `OCL (${dir === "BUY" ? "RBS" : "SBR"})`,
        purpose: "Refined OCL entry level inside 2H Decision Gap",
        timeframe: viewedTf,
        lifecycle: lifecycleState,
        confirmed: stage === "GAP_RETESTED",
        anchors: [{ index: sameH2 ? h2Idx : 0, time: gB.t ?? null, price: oclRefined }],
        colorRole: "pink",
      },
    ];
    if (sameH4) {
      drawings.push({
        id: `h42h-bo-${i}`,
        strategyId: "STRAT_H4_2H_DECISION",
        type: "CANDLE_HIGHLIGHT",
        category: "confirmation",
        label: "H4 BREAKOUT",
        purpose: "H4 engulfing breakout candle at HTF SnR",
        timeframe: "H4",
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [{ index: i, time: curr.t ?? null, price: curr.c }],
        colorRole: dir === "BUY" ? "buy" : "sell",
      });
    }

    const checks: ConditionCheck[] = [
      {
        id: "h42h-snr",
        label: "HTF SnR + H4 engulfing breakout",
        state: "pass",
        detail: `H4 engulfing at bar ${i} through SnR ${htfSnr.price.toFixed(mkt.decimals)}.`,
        governance: "CONFIRMED",
        pages: [24, 25],
      },
      {
        id: "h42h-gap",
        label: "2H Decision Gap identified",
        state: "pass",
        detail: `Gap [${gapBot.toFixed(mkt.decimals)}, ${gapTop.toFixed(mkt.decimals)}], stage: ${stage}.`,
        governance: "CONFIRMED",
        pages: [20, 23, 25],
      },
      {
        id: "h42h-flip",
        label: `Polarity flip (${dir === "BUY" ? "RBS" : "SBR"})`,
        state: stage === "GAP_FLIPPED" || stage === "GAP_RETESTED" ? "pass" : stage === "GAP_PENETRATED" ? "unclear" : "pending",
        detail:
          stage === "GAP_PENETRATED"
            ? "Wick penetrated gap only. Exact wick-vs-close requirement is UNRESOLVED."
            : stage === "GAP_FLIPPED" || stage === "GAP_RETESTED"
              ? `Flipped to ${dir === "BUY" ? "RBS" : "SBR"} at bar ${flipIdx}.`
              : "Awaiting break of 2H decision gap.",
        governance: "UNRESOLVED",
        pages: [21, 22, 23],
      },
      {
        id: "h42h-retest",
        label: "Retest at refined 2H OCL (never trade initial break)",
        state: stage === "GAP_RETESTED" ? "pass" : "pending",
        detail:
          stage === "GAP_RETESTED"
            ? `Retested OCL ${oclRefined.toFixed(mkt.decimals)} at bar ${retestIdx}.`
            : `Waiting for price to retest OCL ${oclRefined.toFixed(mkt.decimals)}.`,
        governance: "CONFIRMED",
        pages: [23, 25],
      },
    ];

    out.push(
      buildSetupResult({
        symbol,
        strategyId: "STRAT_H4_2H_DECISION",
        variant: dir === "BUY" ? "H4_2H_BUY" : "H4_2H_SELL",
        direction: dir,
        primaryTimeframe: "H4",
        executionTimeframe: executionTf,
        status,
        statusReason,
        explanation: `H4 + 2H Decision Level (${dir}) on ${symbol}. H4 engulfing breakout occurred at ${htfSnr.price.toFixed(mkt.decimals)}; 2H gap [${gapBot.toFixed(mkt.decimals)}–${gapTop.toFixed(mkt.decimals)}] is currently ${stage} with refined OCL at ${oclRefined.toFixed(mkt.decimals)}.`,
        anchorKey: `${i}-${h2Idx}-${dir}`,
        structuralPoints: [
          { role: "H4 Breakout", index: i, time: curr.t ?? null, price: curr.c, confirmedAt: i, timeframe: "H4" },
          { role: "2H OCL", index: h2Idx, time: gB.t ?? null, price: oclRefined, confirmedAt: h2Idx, timeframe: "H2" },
        ],
        trendlines: [],
        horizontalLevels: [
          {
            label: "Refined 2H OCL",
            price: oclRefined,
            originIndex: h2Idx,
            originTime: gB.t ?? null,
            lifecycle: lifecycleHistory,
          },
        ],
        zones: [
          {
            label: `2H Decision Gap (${stage})`,
            top: gapTop,
            bottom: gapBot,
            startIndex: h2Idx,
            endIndex: null,
            lifecycle: lifecycleHistory,
          },
        ],
        confirmation: {
          confirmed: stage === "GAP_RETESTED",
          index: retestIdx,
          time: retestIdx !== null ? h2Candles[retestIdx]?.t ?? null : null,
          price: retestIdx !== null ? oclRefined : null,
          rule: "2H Decision Gap break/flip + OCL retest (trade the retest, never the initial break, p. 23).",
        },
        extension: null,
        planning: {
          planningStatus: "MANUAL_INPUT_REQUIRED",
          entry: oclRefined,
          entryBasis: "Refined 2H OCL inside flipped decision gap.",
          stopLoss: null,
          stopBasis: "Manual input required (exact SL placement beyond gap extreme not verified).",
          takeProfits: [],
          invalidationLevel: dir === "BUY" ? gapBot : gapTop,
          invalidationRule: `Close beyond 2H Decision Gap (${(dir === "BUY" ? gapBot : gapTop).toFixed(mkt.decimals)}).`,
          riskReward: null,
          note: "Manual input required for SL and TP.",
        },
        checks,
        invalidationConditions: ["2H body close breaking completely back through the flipped Decision Gap."],
        drawings,
      }),
    );
    break; // keep latest qualifying H4+2H structure per scan
  }

  return out;
}
