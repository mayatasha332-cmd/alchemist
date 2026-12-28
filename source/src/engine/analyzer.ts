import { validateCandles } from "./marketData";
import { DEFAULT_CUSTOM_MARKET, market } from "./markets";
import {
  analyzeMarketStructure,
  atrSeries,
  detectCausalPivots,
  detectLiquiditySweeps,
  detectMsnrAndOclLevels,
} from "./primitives";
import { ALCHEMIST_GROUND_TRUTH_REGISTRY } from "./registry";
import { evaluateApaStrategy } from "./strategies/apa";
import { evaluateCrtStrategy } from "./strategies/crt";
import { evaluateFiboStorylineStrategy } from "./strategies/fiboStoryline";
import { evaluateH42hStrategy } from "./strategies/h42h";
import { evaluateLondonKillzoneStrategy } from "./strategies/londonKillzone";
import { evaluateMasterConfluence } from "./strategies/masterConfluence";
import { evaluateTrendline123Strategy } from "./strategies/trendline123";
import { getLocalParts, isLondonKillzone, nyKillzone, quarterlyWindow } from "./timezone";
import {
  DEFAULT_ENGINE_SETTINGS,
  type DrawingAnnotation,
  type EngineSettings,
  type MultiFrameInput,
  type ScanAnalysis,
  type SetupResult,
  type SetupStatus,
} from "./types";

const STATUS_RANK: Record<SetupStatus, number> = {
  CONFIRMED: 0,
  AWAITING_CONFIRMATION: 1,
  FORMING: 2,
  UNCLEAR: 3,
  INVALIDATED: 4,
};

/**
 * Authoritative Alchemist Intelligence Engine Orchestrator (Pages 1–154).
 *
 * Recognition sequence (Section 14):
 * 1. Validate market data quality (no synthetic filling of gaps).
 * 2. Normalize timestamps & compute DST-aware session context (Europe/London, America/New_York, Africa/Lagos).
 * 3. Detect causal structural points & shared market primitives on viewed timeframe.
 * 4. Evaluate all 6 primary strategies + 1 dependent synthesis model independently.
 * 5. Return deterministic ScanAnalysis + DrawingAnnotation[] + governance metadata.
 */
export function analyzeMultiFrame(input: MultiFrameInput): ScanAnalysis {
  const settings: EngineSettings = { ...DEFAULT_ENGINE_SETTINGS, ...input.settings };
  const mkt = market(input.symbol) ?? DEFAULT_CUSTOM_MARKET;
  const viewedTf = input.viewedTimeframe;
  const candles = input.frames[viewedTf] ?? [];

  const lastBar = candles[candles.length - 1];
  const formingBar = input.forming?.[viewedTf];
  const evalEpochSec =
    input.now !== null
      ? Math.floor(input.now.getTime() / 1000)
      : lastBar?.t !== undefined
        ? lastBar.t + 1
        : Math.floor(Date.now() / 1000);

  const dataIntegrity = validateCandles(
    candles,
    viewedTf,
    input.dataSource === "LIVE_FEED" ? evalEpochSec : undefined,
    mkt.weekendClosed,
  );

  const dataFreshness: ScanAnalysis["dataFreshness"] =
    input.dataSource === "PHOTO_OCR"
      ? "STATIC_PHOTO"
      : input.dataSource === "HISTORICAL_UPLOAD" || input.dataSource === "TEST_FIXTURE" || input.dataSource === "DEMONSTRATION"
        ? "HISTORICAL"
        : dataIntegrity.stale
          ? "DELAYED_OR_CLOSED"
          : "LIVE";

  const price = formingBar?.c ?? lastBar?.c ?? 0;
  const atrArr = candles.length ? atrSeries(candles) : [0];
  const atr = atrArr[atrArr.length - 1] ?? 0;

  const viewSlice = candles.slice(-120);
  const rangeHigh = viewSlice.length ? Math.max(...viewSlice.map((k) => k.h)) : 0;
  const rangeLow = viewSlice.length ? Math.min(...viewSlice.map((k) => k.l)) : 0;
  const position = rangeHigh > rangeLow ? (rangeHigh - price) / (rangeHigh - rangeLow) : 0.5;

  const hasReliableTime = input.now !== null || (lastBar?.t !== undefined && input.dataSource !== "PHOTO_OCR");
  const sessionInfo: ScanAnalysis["sessionInfo"] = hasReliableTime
    ? {
        londonTime: getLocalParts(evalEpochSec, "Europe/London").isoFormatted,
        newYorkTime: getLocalParts(evalEpochSec, "America/New_York").isoFormatted,
        lagosTime: getLocalParts(evalEpochSec, "Africa/Lagos").isoFormatted,
        londonKillzoneOpen: isLondonKillzone(evalEpochSec),
        nyKillzone: nyKillzone(evalEpochSec),
        quarterlyWindow: quarterlyWindow(
          evalEpochSec,
          settings.nyCrtTimezone === "Africa/Lagos" ? "Africa/Lagos" : "America/New_York",
        ).bandLabel,
        timezoneNotice:
          "Europe/London & America/New_York handled via IANA DST database. Quarterly Theory & NY CRT Page 93 clock reference timezone remains unresolved (configurable).",
      }
    : {
        londonTime: "Unavailable (no timestamp)",
        newYorkTime: "Unavailable (no timestamp)",
        lagosTime: "Unavailable (no timestamp)",
        londonKillzoneOpen: false,
        nyKillzone: null,
        quarterlyWindow: null,
        timezoneNotice: "Static screenshot or untimed dataset: session timing cannot be computed.",
      };

  // Shared market structure & primitives on viewed timeframe (only if data integrity passes)
  let structureDrawings: DrawingAnnotation[] = [];
  let levelsSummary: ScanAnalysis["levelsSummary"] = [];
  const setups: SetupResult[] = [];

  if (!dataIntegrity.clean) {
    // Reject unreliable data before forcing any classification
    return {
      schemaVersion: "4.0.0",
      symbol: input.symbol,
      evaluationTimestamp: new Date(evalEpochSec * 1000).toISOString(),
      evaluationEpochSec: evalEpochSec,
      dataSource: input.dataSource,
      dataFreshness,
      primaryTimeframe: viewedTf,
      executionTimeframe: input.executionTimeframe,
      price,
      atr,
      range: { high: rangeHigh, low: rangeLow, position, zone: position >= 0.5 ? "DISCOUNT" : "PREMIUM" },
      sessionInfo,
      dataIntegrity,
      setups: [],
      structureDrawings: [],
      levelsSummary: [],
      discretionaryNote: {
        label: "Fibo Circle & Ts 45° Tool",
        pages: [77, 140, 144, 147, 152],
        note: "Supplementary discretionary visual aids only; excluded from mechanical triggers.",
      },
      unresolvedSummary: ["Fatal candle data integrity errors detected. Recognition withheld until data is clean."],
    };
  }

  if (candles.length >= 20) {
    const pivots = detectCausalPivots(candles, settings.pivotLeft, settings.pivotRight, "wick", candles.length - 1);
    const struct = analyzeMarketStructure(candles, viewedTf, pivots, mkt.calibration.minMovePct);
    const levels = detectMsnrAndOclLevels(candles, atrArr, mkt);
    const { sweeps } = detectLiquiditySweeps(candles, pivots, input.frames.D1, atrArr, 30);

    levelsSummary = levels.slice(-16).map((l) => l.history);

    const recentPts = struct.labeledPoints.slice(-8);
    for (const pt of recentPts) {
      structureDrawings.push({
        id: `core-pt-${pt.role}-${pt.index}`,
        strategyId: "CORE_STRUCTURE",
        setupId: "CORE",
        type: "STRUCTURAL_POINT",
        category: "structure",
        label: pt.role,
        purpose: `Causal structural ${pt.role} on ${viewedTf}`,
        timeframe: viewedTf,
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [{ index: pt.index, time: pt.time, price: pt.price }],
        colorRole: pt.role === "HIGH" || pt.role === "HH" || pt.role === "LH" ? "sell" : "buy",
      });
    }

    for (const ev of struct.events.slice(-3)) {
      structureDrawings.push({
        id: `core-ev-${ev.kind}-${ev.index}`,
        strategyId: "CORE_STRUCTURE",
        setupId: "CORE",
        type: "HORIZONTAL_LINE",
        category: "structure",
        label: ev.kind,
        purpose: `${ev.kind} (${ev.direction}) at ${ev.brokenPrice.toFixed(mkt.decimals)}${ev.idmSwept ? " [IDM swept]" : " [Without IDM]"}`,
        timeframe: viewedTf,
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [{ index: ev.brokenIndex, time: candles[ev.brokenIndex]?.t ?? null, price: ev.brokenPrice }],
        colorRole: ev.direction === "BUY" ? "buy" : "sell",
        style: "dashed",
      });
    }

    for (const sw of sweeps.slice(0, 2)) {
      structureDrawings.push({
        id: `core-sweep-${sw.sweepIndex}-${sw.label}`,
        strategyId: "CORE_STRUCTURE",
        setupId: "CORE",
        type: "STRUCTURAL_POINT",
        category: "levels",
        label: `${sw.label} SWEEP`,
        purpose: `Turtle soup sweep of ${sw.label}`,
        timeframe: viewedTf,
        lifecycle: "TESTED_UNFRESH",
        confirmed: true,
        anchors: [{ index: sw.sweepIndex, time: sw.sweepTime, price: sw.extreme }],
        colorRole: "gold",
      });
    }

    // Keep top active horizontal MSNR/OCL/RBS/SBR levels within reasonable distance
    for (const lvl of levels.filter((l) => Math.abs(l.price - price) <= 6 * (atr || 1e-6)).slice(-4)) {
      structureDrawings.push({
        id: `core-lvl-${lvl.id}`,
        strategyId: "CORE_STRUCTURE",
        setupId: "CORE",
        type: "HORIZONTAL_LINE",
        category: "levels",
        label: lvl.kind === "OCL_RUN" ? "OCL" : lvl.kind,
        purpose: `${lvl.kind} (${lvl.history.lifecycle})`,
        timeframe: viewedTf,
        lifecycle: lvl.history.lifecycle,
        confirmed: true,
        anchors: [{ index: lvl.history.creationIndex, time: lvl.history.creationTime, price: lvl.price }],
        colorRole: lvl.direction === "BUY" ? "buy" : "sell",
        style: "dashed",
      });
    }
  }

  // Evaluate each of the 6 strategies + 1 Master synthesis independently
  const h4Candles = input.frames.H4 ?? (viewedTf === "H4" ? candles : undefined);
  const h2Candles = input.frames.H2 ?? (viewedTf === "H2" ? candles : undefined);
  const h1Candles = input.frames.H1 ?? (viewedTf === "H1" ? candles : undefined);
  const m30Candles = input.frames.M30 ?? (viewedTf === "M30" ? candles : undefined);
  const m15Candles = input.frames.M15 ?? (viewedTf === "M15" ? candles : undefined);
  const m5Candles = input.frames.M5 ?? (viewedTf === "M5" ? candles : undefined);
  const m1Candles = input.frames.M1 ?? (viewedTf === "M1" ? candles : undefined);

  setups.push(...evaluateApaStrategy(input.symbol, mkt, h4Candles, viewedTf, settings));
  setups.push(...evaluateTrendline123Strategy(input.symbol, mkt, candles, viewedTf, input.executionTimeframe, settings));
  setups.push(...evaluateH42hStrategy(input.symbol, mkt, h4Candles, h2Candles, viewedTf, input.executionTimeframe, settings));
  if (hasReliableTime) {
    setups.push(...evaluateLondonKillzoneStrategy(input.symbol, mkt, h4Candles, m15Candles, viewedTf, evalEpochSec));
  }
  setups.push(
    ...evaluateCrtStrategy(
      input.symbol,
      mkt,
      { h4: h4Candles, m30: m30Candles, h1: h1Candles, m15: m15Candles },
      viewedTf,
      settings,
    ),
  );
  setups.push(
    ...evaluateFiboStorylineStrategy(
      input.symbol,
      mkt,
      candles,
      m15Candles ?? m5Candles,
      viewedTf,
      input.executionTimeframe,
      settings,
    ),
  );
  setups.push(
    ...evaluateMasterConfluence(
      input.symbol,
      mkt,
      { h1: h1Candles, m15: m15Candles, m5: m5Candles, m1: m1Candles, d1: input.frames.D1 },
      viewedTf,
      hasReliableTime ? evalEpochSec : null,
      settings,
    ),
  );

  // Sort deterministically: CONFIRMED -> AWAITING_CONFIRMATION -> FORMING -> UNCLEAR -> INVALIDATED
  setups.sort(
    (a, b) =>
      STATUS_RANK[a.status] - STATUS_RANK[b.status] ||
      b.passedConditions.length - a.passedConditions.length ||
      a.strategyId.localeCompare(b.strategyId),
  );

  const unresolvedSummary = [
    ...new Set([
      ...setups.flatMap((s) => s.unresolvedConditions),
      ...ALCHEMIST_GROUND_TRUTH_REGISTRY.source_conflicts.map((c) => `Pages ${c.pages.join(",")}: ${c.issue}`),
    ]),
  ];

  return {
    schemaVersion: "4.0.0",
    symbol: input.symbol,
    evaluationTimestamp: new Date(evalEpochSec * 1000).toISOString(),
    evaluationEpochSec: evalEpochSec,
    dataSource: input.dataSource,
    dataFreshness,
    primaryTimeframe: viewedTf,
    executionTimeframe: input.executionTimeframe,
    price,
    atr,
    range: { high: rangeHigh, low: rangeLow, position, zone: position >= 0.5 ? "DISCOUNT" : "PREMIUM" },
    sessionInfo,
    dataIntegrity,
    setups,
    structureDrawings,
    levelsSummary,
    discretionaryNote: {
      label: "Fibo Circle & Ts 45° Tool",
      pages: [77, 140, 144, 147, 152],
      note: "Explicitly marked as discretionary visual aids in the source PDF, excluded from mechanical triggers.",
    },
    unresolvedSummary,
  };
}
