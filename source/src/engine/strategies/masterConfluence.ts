import type { Market } from "../markets";
import {
  analyzeMarketStructure,
  atrSeries,
  detectCausalPivots,
  detectLiquiditySweeps,
  detectMsnrAndOclLevels,
  projectLineChartTrendlines,
} from "../primitives";
import { nyKillzone, quarterlyWindow } from "../timezone";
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
 * Dependent Multi-Confluence Synthesis Model: SYNTH_H1_M1M5_MASTER
 * Pages 69–70, 97–104.
 *
 * NOT an independent seventh strategy — synthesizes:
 * - H1 Point of Interest (POI: OCL / SBR / MSNR)
 * - Active Session / QT 90-minute band
 * - Liquidity Sweep + Inducement (IDM) sweep
 * - Lower-timeframe MSS (M15 / M5 / M1)
 * - 1-2-3 Trendline Key (3rd interaction)
 * - Key OCL (BUY, p. 100) / Key SBR (SELL, pp. 102–104)
 *
 * Evaluates each component independently (pass / pending / fail / unclear).
 * Never marks CONFIRMED when mandatory components are missing!
 */
export function evaluateMasterConfluence(
  symbol: string,
  mkt: Market,
  frames: { h1?: Candle[]; m15?: Candle[]; m5?: Candle[]; m1?: Candle[]; d1?: Candle[] },
  viewedTf: Timeframe,
  evalEpochSec: number | null,
  settings: EngineSettings,
): SetupResult[] {
  const h1 = frames.h1;
  const ltf = frames.m5 && frames.m5.length >= 25 ? frames.m5 : frames.m15 && frames.m15.length >= 25 ? frames.m15 : frames.m1;
  const ltfTf: Timeframe = frames.m5 && frames.m5.length >= 25 ? "M5" : frames.m15 && frames.m15.length >= 25 ? "M15" : "M1";
  if (!h1 || h1.length < 25 || !ltf || ltf.length < 25) return [];

  const h1Atr = atrSeries(h1);
  const h1Levels = detectMsnrAndOclLevels(h1, h1Atr, mkt);
  const ltfAtr = atrSeries(ltf);
  const ltfPivots = detectCausalPivots(ltf, 3, 3, "wick", ltf.length - 1);
  const ltfStruct = analyzeMarketStructure(ltf, ltfTf, ltfPivots, mkt.calibration.minMovePct * 0.4);
  const { sweeps } = detectLiquiditySweeps(ltf, ltfPivots, frames.d1, ltfAtr, 30);
  const ltfLevels = detectMsnrAndOclLevels(ltf, ltfAtr, mkt);
  const ltfLines = projectLineChartTrendlines(ltf, ltfPivots, ltfAtr, mkt.calibration.touchAtr, true);

  const kz = evalEpochSec !== null ? nyKillzone(evalEpochSec) : null;
  const qt = evalEpochSec !== null ? quarterlyWindow(evalEpochSec, settings.nyCrtTimezone === "Africa/Lagos" ? "Africa/Lagos" : "America/New_York") : null;

  const out: SetupResult[] = [];
  const priceNow = ltf[ltf.length - 1].c;
  const a1 = h1Atr[h1Atr.length - 1] || 1e-6;

  for (const dir of ["BUY", "SELL"] as const) {
    const h1Poi = h1Levels
      .filter((l) => l.direction === dir && Math.abs(l.price - priceNow) <= 3.5 * a1)
      .sort((a, b) => Math.abs(a.price - priceNow) - Math.abs(b.price - priceNow))[0];
    if (!h1Poi) continue;

    const sweep = sweeps.find((s) => s.direction === dir);
    const mss = [...ltfStruct.events].reverse().find((e) => e.direction === dir);
    const idmSwept = mss?.idmSwept ?? false;
    const tl = ltfLines.find((l) => l.side === (dir === "BUY" ? "SUPPORT_LINE" : "RESISTANCE_LINE") && l.brokenAt === null);
    const tlThird = tl && tl.touches.length >= 3;
    const keyOclOrSbr = ltfLevels.find(
      (l) =>
        l.direction === dir &&
        (dir === "BUY" ? l.kind === "OCL_RUN" || l.kind === "RBS" : l.kind === "SBR" || l.kind === "OCL_RUN") &&
        Math.abs(l.price - h1Poi.price) <= 1.2 * a1,
    );

    const checks: ConditionCheck[] = [
      {
        id: "master-h1poi",
        label: "H1 POI active",
        state: "pass",
        detail: `H1 ${h1Poi.kind} at ${h1Poi.price.toFixed(mkt.decimals)}.`,
        governance: "CONFIRMED",
        pages: [97, 98, 101],
      },
      {
        id: "master-session",
        label: "Active session / QT 90-minute band",
        state: kz === null ? "unclear" : kz !== "OUT_OF_SESSION" ? "pass" : "pending",
        detail: qt ? `${qt.bandLabel} (QT clock timezone unresolved in notes).` : "No timestamp available to evaluate session/QT window.",
        governance: "UNRESOLVED",
        pages: [69, 70, 98, 102],
      },
      {
        id: "master-sweep",
        label: "Liquidity sweep at POI",
        state: sweep ? "pass" : "pending",
        detail: sweep ? `${sweep.label} swept to ${sweep.extreme.toFixed(mkt.decimals)}.` : "No recent liquidity sweep detected.",
        governance: "CONFIRMED",
        pages: [97, 101],
      },
      {
        id: "master-idm",
        label: "IDM (Inducement) swept",
        state: idmSwept ? "pass" : "pending",
        detail: idmSwept && mss?.idmPrice ? `IDM swept at ${mss.idmPrice.toFixed(mkt.decimals)} prior to structure break.` : "No IDM sweep confirmed prior to break.",
        governance: "CONFIRMED",
        pages: [43, 44, 98, 102],
      },
      {
        id: "master-mss",
        label: `Lower-timeframe MSS (${ltfTf})`,
        state: mss ? "pass" : "pending",
        detail: mss ? `${mss.kind} at ${ltfTf} bar ${mss.index} (${mss.brokenPrice.toFixed(mkt.decimals)}).` : `Awaiting ${ltfTf} structure shift.`,
        governance: "CONFIRMED",
        pages: [98, 101, 102],
      },
      {
        id: "master-tl",
        label: "1-2-3 Trendline Key (3rd touch)",
        state: tlThird ? "pass" : "pending",
        detail: tlThird ? `3rd touch on ${ltfTf} trendline at bar ${tl.touches[2].index}.` : tl ? "Trendline 1-2 formed, awaiting 3rd touch." : `No ${ltfTf} 1-2-3 trendline aligned.`,
        governance: "CONFIRMED",
        pages: [99, 103],
      },
      {
        id: "master-key",
        label: dir === "BUY" ? "Key OCL (Buy)" : "Key SBR (Sell)",
        state: keyOclOrSbr ? "pass" : "pending",
        detail: keyOclOrSbr ? `${keyOclOrSbr.kind} at ${keyOclOrSbr.price.toFixed(mkt.decimals)}.` : `Awaiting refined ${dir === "BUY" ? "Key OCL" : "Key SBR"}.`,
        governance: "CONFIRMED",
        pages: [100, 102, 103, 104],
      },
    ];

    const mandatoryPassed =
      !!sweep && idmSwept && !!mss && !!tlThird && !!keyOclOrSbr && (kz === null || kz !== "OUT_OF_SESSION");
    const status: SetupStatus = mandatoryPassed
      ? "CONFIRMED"
      : mss && (sweep || keyOclOrSbr)
        ? "AWAITING_CONFIRMATION"
        : "FORMING";

    const passedCount = checks.filter((c) => c.state === "pass").length;
    const statusReason = mandatoryPassed
      ? `Master Multi-Confluence (${dir}): all ${passedCount} mandatory stacked conditions passed.`
      : `Master Multi-Confluence (${dir}): ${passedCount} of ${checks.length} conditions met. Missing mandatory confluence components.`;

    const sameLtf = viewedTf === ltfTf;
    const drawings: Omit<DrawingAnnotation, "setupId">[] = [
      {
        id: `master-h1-${h1Poi.id}`,
        strategyId: "SYNTH_H1_M1M5_MASTER",
        type: "ZONE",
        category: "zones",
        label: "H1 POI",
        purpose: "Higher-timeframe H1 Point of Interest",
        timeframe: viewedTf,
        lifecycle: h1Poi.history.lifecycle,
        confirmed: true,
        top: Math.max(h1Poi.price, h1Poi.extreme),
        bottom: Math.min(h1Poi.price, h1Poi.extreme),
        anchors: [
          { index: 0, time: h1Poi.history.creationTime, price: Math.max(h1Poi.price, h1Poi.extreme) },
          { index: 1, time: null, price: Math.min(h1Poi.price, h1Poi.extreme) },
        ],
        colorRole: "teal",
      },
    ];

    if (keyOclOrSbr) {
      drawings.push({
        id: `master-key-${keyOclOrSbr.id}`,
        strategyId: "SYNTH_H1_M1M5_MASTER",
        type: "HORIZONTAL_LINE",
        category: "levels",
        label: dir === "BUY" ? "KEY OCL" : "KEY SBR",
        purpose: `Master ${dir === "BUY" ? "Key OCL (p. 100)" : "Key SBR (pp. 102–104)"}`,
        timeframe: viewedTf,
        lifecycle: keyOclOrSbr.history.lifecycle,
        confirmed: !!keyOclOrSbr,
        anchors: [{ index: sameLtf ? keyOclOrSbr.history.creationIndex : 0, time: keyOclOrSbr.history.creationTime, price: keyOclOrSbr.price }],
        colorRole: "pink",
      });
    }
    if (sameLtf && tl) {
      drawings.push({
        id: `master-tl-${tl.p1.index}`,
        strategyId: "SYNTH_H1_M1M5_MASTER",
        type: "EXTENDED_TRENDLINE",
        category: "trendlines",
        label: `${ltfTf} 1-2-3 TL KEY`,
        purpose: "Master confluence 1-2-3 trendline",
        timeframe: ltfTf,
        lifecycle: "ACTIVE",
        confirmed: !!tlThird,
        anchors: [tl.p1, tl.p2],
        slope: tl.slope,
        colorRole: "ink",
      });
    }
    if (sameLtf && mss) {
      drawings.push({
        id: `master-mss-${mss.index}`,
        strategyId: "SYNTH_H1_M1M5_MASTER",
        type: "STRUCTURAL_POINT",
        category: "structure",
        label: mss.kind,
        purpose: `Lower-timeframe ${mss.kind}`,
        timeframe: ltfTf,
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [{ index: mss.index, time: mss.time, price: mss.brokenPrice }],
        colorRole: dir === "BUY" ? "buy" : "sell",
      });
      if (mss.idmPrice !== null && mss.idmIndex !== null) {
        drawings.push({
          id: `master-idm-${mss.idmIndex}`,
          strategyId: "SYNTH_H1_M1M5_MASTER",
          type: "STRUCTURAL_POINT",
          category: "structure",
          label: "IDM",
          purpose: "Swept inducement level",
          timeframe: ltfTf,
          lifecycle: "TESTED_UNFRESH",
          confirmed: true,
          anchors: [{ index: mss.idmIndex, time: ltf[mss.idmIndex]?.t ?? null, price: mss.idmPrice }],
          colorRole: "gold",
        });
      }
    }

    out.push(
      buildSetupResult({
        symbol,
        strategyId: "SYNTH_H1_M1M5_MASTER",
        variant: dir === "BUY" ? "MASTER_BUY" : "MASTER_SELL",
        direction: dir,
        primaryTimeframe: "H1",
        executionTimeframe: ltfTf,
        status,
        statusReason,
        explanation: `Master Multi-Confluence (${dir}) synthesizing H1 POI (${h1Poi.price.toFixed(mkt.decimals)}), ${ltfTf} structure shift, IDM, 1-2-3 trendline and ${dir === "BUY" ? "Key OCL" : "Key SBR"}.`,
        anchorKey: `MASTER-${dir}-${h1Poi.history.creationIndex}`,
        structuralPoints: [
          ...(mss ? [{ role: `${ltfTf} ${mss.kind}`, index: mss.index, time: mss.time, price: mss.brokenPrice, confirmedAt: mss.index, timeframe: ltfTf }] : []),
          ...(mss?.idmPrice !== null && mss?.idmIndex !== undefined && mss.idmIndex !== null
            ? [{ role: "IDM", index: mss.idmIndex, time: ltf[mss.idmIndex]?.t ?? null, price: mss.idmPrice, confirmedAt: mss.idmIndex, timeframe: ltfTf }]
            : []),
        ],
        trendlines: tl
          ? [{ label: `${ltfTf} TL Key`, from: tl.p1, to: tl.p2, slope: tl.slope, touches: tl.touches.length, projectedNow: tl.priceAt(ltf.length - 1) }]
          : [],
        horizontalLevels: [
          { label: "H1 POI", price: h1Poi.price, originIndex: h1Poi.history.creationIndex, originTime: h1Poi.history.creationTime, lifecycle: h1Poi.history },
          ...(keyOclOrSbr
            ? [{ label: dir === "BUY" ? "Key OCL" : "Key SBR", price: keyOclOrSbr.price, originIndex: keyOclOrSbr.history.creationIndex, originTime: keyOclOrSbr.history.creationTime, lifecycle: keyOclOrSbr.history }]
            : []),
        ],
        zones: [
          {
            label: "H1 POI",
            top: Math.max(h1Poi.price, h1Poi.extreme),
            bottom: Math.min(h1Poi.price, h1Poi.extreme),
            startIndex: h1Poi.history.creationIndex,
            endIndex: null,
            lifecycle: h1Poi.history,
          },
        ],
        confirmation: {
          confirmed: status === "CONFIRMED",
          index: mss?.index ?? null,
          time: mss?.time ?? null,
          price: keyOclOrSbr?.price ?? null,
          rule: "All stacked H1 POI + QT + sweep + IDM + LTF MSS + 1-2-3 TL + Key OCL/SBR conditions passed.",
        },
        extension: null,
        planning: {
          planningStatus: "MANUAL_INPUT_REQUIRED",
          entry: keyOclOrSbr?.price ?? null,
          entryBasis: keyOclOrSbr ? `Refined ${dir === "BUY" ? "Key OCL" : "Key SBR"}.` : "Manual input required.",
          stopLoss: null,
          stopBasis: "Manual input required (multi-timeframe SL/TP sizing not standardized).",
          takeProfits: [],
          invalidationLevel: h1Poi.extreme,
          invalidationRule: `Break beyond H1 POI extreme (${h1Poi.extreme.toFixed(mkt.decimals)}).`,
          riskReward: null,
          note: "Manual input required for SL and TP.",
        },
        checks,
        invalidationConditions: [`Close beyond H1 POI extreme (${h1Poi.extreme.toFixed(mkt.decimals)}).`],
        drawings,
      }),
    );
  }

  return out;
}
