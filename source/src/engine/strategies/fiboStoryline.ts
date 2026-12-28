import type { Market } from "../markets";
import { analyzeMarketStructure, atrSeries, detectCausalPivots, detectMsnrAndOclLevels } from "../primitives";
import { FIBONACCI_SETS } from "../registry";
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
 * Strategy 6: STRAT_FIBO_STORYLINE
 * Pages 63, 74–76, 78–85, 141.
 *
 * - Uses EXACT 14-ratio Custom MSNR Fib preset from Page 85:
 *   [0, 0.109, 0.127, 0.145, 0.214, 0.232, 0.25, 0.618, 0.636, 0.654, 0.786, 0.804, 0.822, 1]
 *   Never replaces with standard TradingView Fibonacci preset.
 * - Method 1 (Stem & Leaves): anchors structural swing cutting across BOS, locates KEY REVERSAL + MSNR/OCL confluence
 * - Method 2 (Ties-Neck): anchors Wick extreme vs Meat (body) extreme
 * - Order 2 compounding checks Order 1 BOS + LTF shift (planning info only, never auto-executed)
 * - Flags primary KEY reversal ratio ambiguity when multiple Fib ratios overlap MSNR/OCL levels
 */
export function evaluateFiboStorylineStrategy(
  symbol: string,
  mkt: Market,
  candles: Candle[] | undefined,
  ltfCandles: Candle[] | undefined,
  timeframe: Timeframe,
  executionTf: Timeframe,
  settings: EngineSettings,
): SetupResult[] {
  if (!candles || candles.length < 35) return [];

  const n = candles.length;
  const now = n - 1;
  const atr = atrSeries(candles);
  const lastAtr = atr[now] || 1e-6;
  const pivots = detectCausalPivots(candles, settings.pivotLeft, settings.pivotRight, "wick", now);
  const struct = analyzeMarketStructure(candles, timeframe, pivots, mkt.calibration.minMovePct);
  const msnr = detectMsnrAndOclLevels(candles, atr, mkt);

  const bos = [...struct.events].reverse().find((e) => e.kind === "BOS" || e.kind === "MSS");
  if (!bos) return [];

  const dir = bos.direction;
  // Find structural origin & destination for the BOS impulse leg
  const originSwing = [...struct.swings].reverse().find((s) => s.index <= bos.index && s.type === (dir === "BUY" ? "L" : "H"));
  const destSwing = [...struct.swings].reverse().find((s) => s.index > (originSwing?.index ?? 0) && s.type === (dir === "BUY" ? "H" : "L"));
  if (!originSwing || !destSwing || destSwing.index <= originSwing.index) return [];

    const customRatios: readonly number[] = FIBONACCI_SETS.msnr_custom.ratios;
  const out: SetupResult[] = [];

  for (const method of ["STEM_LEAVES", "TIES_NECK"] as const) {
    // Method 1 (Stem & Leaves): full wick-to-wick structural swing across BOS
    // Method 2 (Ties-Neck): Wick High/Low vs Meat (body) Low/High
    const originPrice =
      method === "STEM_LEAVES"
        ? originSwing.price
        : dir === "BUY"
          ? Math.min(candles[originSwing.index].o, candles[originSwing.index].c) // Meat Low
          : Math.max(candles[originSwing.index].o, candles[originSwing.index].c); // Meat High
    const destPrice = destSwing.price; // Wick High / Wick Low
    const span = Math.abs(destPrice - originPrice);
    if (span < 1.2 * lastAtr) continue;

    // Retracement prices for each of the 14 custom ratios from destination back toward origin
    const fibLevels = customRatios.map((r) => ({
      ratio: r,
      price: dir === "BUY" ? destPrice - r * (destPrice - originPrice) : destPrice + r * (originPrice - destPrice),
    }));

    // Retracement KEY bands (0.618..0.822 per MSNR custom Fib)
    const keyBands = fibLevels.filter((f) => f.ratio >= 0.618 && f.ratio <= 0.822);
    const overlappingMsnr: { kb: { ratio: number; price: number }; lvl: (typeof msnr)[number] }[] = [];
    for (const kb of keyBands) {
      const lvl = msnr.find((l) => l.direction === dir && Math.abs(l.price - kb.price) <= 0.35 * lastAtr);
      if (lvl) overlappingMsnr.push({ kb, lvl });
    }

    const firstOverlap = overlappingMsnr[0] ?? null;
    const ambiguousOverlap = overlappingMsnr.length > 1;
    const primaryKey = firstOverlap?.kb ?? fibLevels.find((f) => f.ratio === 0.618) ?? keyBands[0];
    const currentClose = candles[now].c;
    const nearKey = Math.abs(currentClose - primaryKey.price) <= 0.8 * lastAtr;

    // Order 2 compounding check (pp. 83-84): requires Order 1 BOS + LTF shift
    let ltfShiftIdx = -1;
    if (ltfCandles && ltfCandles.length >= 16) {
      const ltfPiv = detectCausalPivots(ltfCandles, 3, 3, "wick", ltfCandles.length - 1);
      const ltfStruct = analyzeMarketStructure(ltfCandles, executionTf, ltfPiv, mkt.calibration.minMovePct * 0.5);
      if (ltfStruct.lastShift && ltfStruct.lastShift.direction === dir) {
        ltfShiftIdx = ltfStruct.lastShift.index;
      }
    }

    const variant =
      method === "STEM_LEAVES"
        ? dir === "BUY"
          ? "FIBO_STEM_LEAVES_BUY"
          : "FIBO_STEM_LEAVES_SELL"
        : dir === "BUY"
          ? "FIBO_TIES_NECK_BUY"
          : "FIBO_TIES_NECK_SELL";

    let status: SetupStatus;
    let statusReason: string;
    if (ambiguousOverlap) {
      status = "UNCLEAR";
      statusReason = `Multiple custom Fib ratios (${overlappingMsnr.map((x) => x.kb.ratio).join(", ")}) overlap MSNR/OCL levels; primary KEY reversal ratio is UNRESOLVED in source.`;
    } else if (overlappingMsnr.length === 1 && nearKey && ltfShiftIdx >= 0) {
      status = "CONFIRMED";
      statusReason = `MSNR Fib (${method}) confluence at ${primaryKey.ratio} (${primaryKey.price.toFixed(mkt.decimals)}) with LTF structure shift.`;
    } else if (firstOverlap) {
      status = "AWAITING_CONFIRMATION";
      statusReason = `Fib ${primaryKey.ratio} aligns with ${firstOverlap.lvl.kind}; awaiting price return & LTF structure shift.`;
    } else {
      status = "FORMING";
      statusReason = `BOS structural swing mapped with 14-ratio MSNR Fib; awaiting MSNR/OCL confluence at KEY reversal area.`;
    }

    const drawings: Omit<DrawingAnnotation, "setupId">[] = [
      {
        id: `fib-grid-${method}-${originSwing.index}-${destSwing.index}`,
        strategyId: "STRAT_FIBO_STORYLINE",
        type: "FIB_GRID",
        category: "fib",
        label: `MSNR FIB (${method === "STEM_LEAVES" ? "Stem & Leaves" : "Ties-Neck"})`,
        purpose: "Exact 14-ratio Custom MSNR Fibonacci grid from Page 85",
        timeframe,
        lifecycle: "ACTIVE",
        confirmed: status === "CONFIRMED",
        anchors: [
          { index: originSwing.index, time: originSwing.time, price: originPrice },
          { index: destSwing.index, time: destSwing.time, price: destPrice },
        ],
        ratios: customRatios,
        colorRole: "gold",
      },
      {
        id: `fib-key-${method}-${originSwing.index}`,
        strategyId: "STRAT_FIBO_STORYLINE",
        type: "HORIZONTAL_LINE",
        category: "levels",
        label: `KEY REVERSAL (${primaryKey.ratio})`,
        purpose: "MSNR Fib KEY Reversal Area (Order 1 planning)",
        timeframe,
        lifecycle: "FRESH_UNTOUCHED",
        confirmed: status === "CONFIRMED",
        anchors: [{ index: originSwing.index, time: originSwing.time, price: primaryKey.price }],
        colorRole: "pink",
      },
      {
        id: `fib-bos-${bos.index}`,
        strategyId: "STRAT_FIBO_STORYLINE",
        type: "STRUCTURAL_POINT",
        category: "structure",
        label: bos.kind,
        purpose: "Break of Structure cut by Fib Storyline",
        timeframe,
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [{ index: bos.index, time: bos.time, price: bos.brokenPrice }],
        colorRole: dir === "BUY" ? "buy" : "sell",
      },
    ];

    const checks: ConditionCheck[] = [
      {
        id: "fib-bos",
        label: "Structural swing origin -> destination across BOS",
        state: "pass",
        detail: `${method === "STEM_LEAVES" ? "Wick-to-wick" : "Meat-to-wick"} from ${originPrice.toFixed(mkt.decimals)} to ${destPrice.toFixed(mkt.decimals)} across BOS at bar ${bos.index}.`,
        governance: "CONFIRMED",
        pages: [78, 79, 80, 81, 82],
      },
      {
        id: "fib-preset",
        label: "Exact 14-ratio Custom MSNR Fibonacci preset",
        state: "pass",
        detail: "Using verified Page 85 ratios [0, 0.109, ..., 0.822, 1].",
        governance: "CONFIRMED",
        pages: [75, 85],
      },
      {
        id: "fib-conf",
        label: "KEY reversal ratio + MSNR/OCL confluence",
        state: ambiguousOverlap ? "unclear" : overlappingMsnr.length === 1 ? "pass" : "pending",
        detail: ambiguousOverlap
          ? `Ambiguity: multiple ratios overlap MSNR/OCL (${overlappingMsnr.map((x) => x.kb.ratio).join(", ")}).`
          : firstOverlap
            ? `Ratio ${primaryKey.ratio} overlaps ${firstOverlap.lvl.kind} at ${firstOverlap.lvl.price.toFixed(mkt.decimals)}.`
            : "No MSNR/OCL overlap inside 0.618–0.822 KEY zone.",
        governance: "UNRESOLVED",
        pages: [75, 79, 81],
      },
      {
        id: "fib-comp",
        label: "Compounding Order 2 preconditions (Order 1 BOS + LTF shift)",
        state: ltfShiftIdx >= 0 ? "pass" : "pending",
        detail: ltfShiftIdx >= 0 ? `LTF shift detected at ${executionTf} bar ${ltfShiftIdx} (planning info only).` : `No ${executionTf} shift detected yet for Order 2.`,
        governance: "CONFIRMED",
        pages: [83, 84],
      },
    ];

    out.push(
      buildSetupResult({
        symbol,
        strategyId: "STRAT_FIBO_STORYLINE",
        variant,
        direction: dir,
        primaryTimeframe: timeframe,
        executionTimeframe: executionTf,
        status,
        statusReason,
        explanation: `Fibo Storyline (${variant}) on ${symbol} ${timeframe}. Anchored from ${originPrice.toFixed(mkt.decimals)} to ${destPrice.toFixed(mkt.decimals)} using the Page 85 14-ratio MSNR Fib preset. KEY reversal level at ${primaryKey.price.toFixed(mkt.decimals)} (${primaryKey.ratio}).`,
        anchorKey: `${method}-${originSwing.index}-${destSwing.index}`,
        structuralPoints: [
          { role: method === "TIES_NECK" ? "MEAT ORIGIN" : "SWING ORIGIN", index: originSwing.index, time: originSwing.time, price: originPrice, confirmedAt: originSwing.confirmedAt, timeframe },
          { role: method === "TIES_NECK" ? "WICK DEST" : "SWING DEST", index: destSwing.index, time: destSwing.time, price: destPrice, confirmedAt: destSwing.confirmedAt, timeframe },
          { role: bos.kind, index: bos.index, time: bos.time, price: bos.brokenPrice, confirmedAt: bos.index, timeframe },
        ],
        trendlines: [],
        horizontalLevels: firstOverlap
          ? [
              {
                label: `KEY REVERSAL (${primaryKey.ratio})`,
                price: primaryKey.price,
                originIndex: firstOverlap.lvl.history.creationIndex,
                originTime: firstOverlap.lvl.history.creationTime,
                lifecycle: firstOverlap.lvl.history,
              },
            ]
          : [],
        zones: [],
        confirmation: {
          confirmed: status === "CONFIRMED",
          index: ltfShiftIdx >= 0 ? ltfShiftIdx : null,
          time: ltfShiftIdx >= 0 && ltfCandles ? ltfCandles[ltfShiftIdx]?.t ?? null : null,
          price: primaryKey.price,
          rule: "Custom MSNR Fib confluence + LTF structure shift.",
        },
        extension: null,
        planning: {
          planningStatus: "MANUAL_INPUT_REQUIRED",
          entry: primaryKey.price,
          entryBasis: `Order 1 KEY reversal at ${primaryKey.ratio}; Order 2 compounding only after LTF shift (manual decision).`,
          stopLoss: null,
          stopBasis: "Manual input required (exact Fib Storyline SL/TP rules unresolved).",
          takeProfits: [],
          invalidationLevel: originPrice,
          invalidationRule: `Close beyond structural origin (${originPrice.toFixed(mkt.decimals)}).`,
          riskReward: null,
          note: "Manual input required for SL and TP. Fibo Circle / 45° tool excluded as discretionary aid.",
        },
        checks,
        invalidationConditions: [`Close beyond structural origin (${originPrice.toFixed(mkt.decimals)}).`],
        drawings,
      }),
    );
    break; // one representative Fibo Storyline per scan unless both needed
  }

  return out;
}
