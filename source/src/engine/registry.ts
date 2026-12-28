/**
 * SINGLE AUTHORITATIVE ALCHEMIST STRATEGY & GROUND-TRUTH REGISTRY (PAGES 1–154)
 *
 * Source: Alchemist_MSNR_Guide_reconstructed.pdf (154 pages) +
 *         ALCHEMIST_COMPLETE_GROUND_TRUTH_P1_TO_P154.
 *
 * Every strategy module, chart annotation generator, risk engine check, and UI rule display
 * reads directly from this registry so there are no duplicate or conflicting rule definitions.
 */

export type RuleGovernanceKind = "CONFIRMED" | "ENGINEERING_ASSUMPTION" | "PROPOSED" | "UNRESOLVED";

export type StrategyId =
  | "STRAT_APA_BREAKOUT"
  | "STRAT_TRENDLINE_123"
  | "STRAT_H4_2H_DECISION"
  | "STRAT_LONDON_KILLZONE"
  | "STRAT_CRT_MODEL"
  | "STRAT_FIBO_STORYLINE"
  | "SYNTH_H1_M1M5_MASTER";

export type PrimitiveOrOverlayId =
  | "CORE_PRIMITIVE_LINE_CHART"
  | "CORE_PRIMITIVE_REJECTION"
  | "CORE_PRIMITIVE_MSNR"
  | "CORE_PRIMITIVE_FLIP"
  | "CORE_PRIMITIVE_QM"
  | "CORE_PRIMITIVE_OCL"
  | "CORE_PRIMITIVE_OB"
  | "CORE_PRIMITIVE_SMC"
  | "CORE_PRIMITIVE_QT"
  | "DISCRETIONARY_VISUAL_OVERLAY";

export interface GovernanceRule {
  id: string;
  kind: RuleGovernanceKind;
  text: string;
  pages?: number[];
}

export interface StrategySpec {
  id: StrategyId;
  name: string;
  shortName: string;
  isSynthesis?: boolean;
  pages: number[];
  primaryTimeframe: string;
  secondaryTimeframe?: string;
  executionTimeframe: string;
  variants: string[];
  requiredLabels: string[];
  confirmedRules: string[];
  rules: GovernanceRule[];
  planningMode: "MANUAL_REQUIRED" | "PARTIAL_RANGE_TEMPLATE" | "CONFLUENCE_DEPENDENT";
}

export const STRATEGY_CATALOG: Record<StrategyId, StrategySpec> = {
  STRAT_APA_BREAKOUT: {
    id: "STRAT_APA_BREAKOUT",
    name: "APA Structural Breakout & Pullback",
    shortName: "APA Breakout",
    pages: [4, 36, 37],
    primaryTimeframe: "H4",
    executionTimeframe: "M15",
    variants: ["APA_BUY", "APA_SELL"],
    requiredLabels: ["LOW", "HIGH", "HL", "HH", "LH", "LL", "KEY", "PO1", "CONFIRMATION"],
    confirmedRules: [
      "Structural timeframe is 4H; execution visualization timeframe is 15M without extra mandatory 15M entry patterns.",
      "Bullish structure: LOW -> HIGH -> HL -> HH (HL > LOW and HH > HIGH).",
      "Bearish structure: HIGH -> LOW -> LH -> LL (LH < HIGH and LL < LOW).",
      "Diagonal KEY trendline connects LOW -> HL (BUY) or HIGH -> LH (SELL) and extends forward by bar index.",
      "Horizontal PO1 originates from previous opposing structural pivot (HIGH for BUY, LOW for SELL).",
      "Confirmation requires a completed 4H candle closing beyond PO1; wicks and unfinished candles never count.",
    ],
    rules: [
      { id: "apa-structure", kind: "CONFIRMED", text: "Bullish LOW->HIGH->HL->HH and Bearish HIGH->LOW->LH->LL on 4H." },
      { id: "apa-key", kind: "CONFIRMED", text: "KEY trendline connects LOW->HL (BUY) or HIGH->LH (SELL), projected via bar index." },
      { id: "apa-po1", kind: "CONFIRMED", text: "PO1 is horizontal at the opposing structural pivot (HIGH for BUY, LOW for SELL)." },
      { id: "apa-close", kind: "CONFIRMED", text: "Completed 4H close beyond PO1 required; wicks do not count." },
      { id: "apa-pivot", kind: "ENGINEERING_ASSUMPTION", text: "Causal 5-bar left/right pivot and instrument-calibrated minimum swing threshold (0.20% FX baseline)." },
      { id: "apa-anchor", kind: "UNRESOLVED", text: "Wick vs close anchoring for APA structural swings." },
      { id: "apa-key-break", kind: "UNRESOLVED", text: "Whether a KEY break invalidates the setup." },
      { id: "apa-sl-tp", kind: "UNRESOLVED", text: "Exact SL and TP rules for APA. Manual input required." },
    ],
    planningMode: "MANUAL_REQUIRED",
  },
  STRAT_TRENDLINE_123: {
    id: "STRAT_TRENDLINE_123",
    name: "Trendline 1-2-3",
    shortName: "Trendline 1-2-3",
    pages: [28, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 61, 63, 107, 120, 131, 132, 133, 134, 135, 136],
    primaryTimeframe: "H1",
    secondaryTimeframe: "H4",
    executionTimeframe: "M15",
    variants: [
      "TL123_BEAR_KEY_1", "TL123_BEAR_KEY_2", "TL123_BEAR_KEY_3", "TL123_BEAR_KEY_4", "TL123_BEAR_KEY_5", "TL123_BEAR_KEY_6",
      "TL123_BULL_KEY_1", "TL123_BULL_KEY_2", "TL123_BULL_KEY_3", "TL123_BULL_KEY_4", "TL123_BULL_KEY_5", "TL123_BULL_KEY_6",
      "TL123_POINT_C_CONFIRM", "TL123_HTF_OCL_RBS_SBR",
    ],
    requiredLabels: ["1", "2", "3", "C", "TL KEY", "OCL", "RBS", "SBR", "CONFIRMATION"],
    confirmedRules: [
      "Mark anchors Point 1 and Point 2 on line-chart close/open vertices where specified by source.",
      "Extend trendline forward via bar-index projection and monitor third interaction (Point 3 / ENTRY 3).",
      "Preserve 6 bearish and 6 bullish schematic keys plus optional Point C confirmation close (pp. 134-135).",
      "HTF storyline variant checks confluence with OCL, RBS or SBR and optional secondary SL trendline (p. 61).",
    ],
    rules: [
      { id: "tl-anchors", kind: "CONFIRMED", text: "Two structural points (1 and 2) on line chart define the projected trendline; monitor Point 3.", pages: [45, 57] },
      { id: "tl-variants", kind: "CONFIRMED", text: "6 Bearish keys (pp. 46-51) and 6 Bullish keys (pp. 52-57) plus Point C close (pp. 134-135).", pages: [46, 57, 134, 135] },
      { id: "tl-tolerance", kind: "UNRESOLVED", text: "Exact third-touch tolerance distance." },
      { id: "tl-pointc", kind: "UNRESOLVED", text: "Whether Point C confirmation close is mandatory for each variant." },
      { id: "tl-bounce", kind: "UNRESOLVED", text: "Whether immediate bounce or close confirmation is required after touch 3." },
      { id: "tl-sl", kind: "UNRESOLVED", text: "Exact SL/TP placement (secondary trendline on p. 61 is variant-specific). Manual input required unless secondary line exists." },
    ],
    planningMode: "MANUAL_REQUIRED",
  },
  STRAT_H4_2H_DECISION: {
    id: "STRAT_H4_2H_DECISION",
    name: "H4 + 2H Decision Level",
    shortName: "H4 + 2H Decision",
    pages: [17, 20, 23, 24, 25, 26, 27, 32, 33, 118, 130],
    primaryTimeframe: "H4",
    secondaryTimeframe: "H2",
    executionTimeframe: "M15",
    variants: ["H4_2H_BUY", "H4_2H_SELL"],
    requiredLabels: ["HTF SNR", "H4 BREAKOUT", "2H GAP", "RBS", "SBR", "OCL", "RETEST", "CONFIRMATION"],
    confirmedRules: [
      "Identify HTF SnR level and qualifying H4 engulfing breakout movement.",
      "Locate the associated 2H open-close body gap (Decision Level) left by the H4 breakout.",
      "Track full gap lifecycle: Gap identified -> touched -> penetrated -> broken -> flipped (RBS/SBR) -> retested.",
      "Refine entry inside the flipped 2H gap to its OCL; trade the retest, never the initial break (p. 23).",
    ],
    rules: [
      { id: "h42h-steps", kind: "CONFIRMED", text: "4 steps (p. 25): H4 breakout at SnR -> 2H gap -> gap broken & flipped (RBS/SBR) -> OCL retest entry.", pages: [23, 25] },
      { id: "h42h-retest", kind: "CONFIRMED", text: "Trade the retest, never the initial break (p. 23).", pages: [23] },
      { id: "h42h-break", kind: "UNRESOLVED", text: "Exact requirement for breaking the 2H gap (wick penetration is not auto-treated as a confirmed flip)." },
      { id: "h42h-sl-tp", kind: "UNRESOLVED", text: "Verified SL/TP levels beyond gap extreme are not specified. Manual input required." },
    ],
    planningMode: "MANUAL_REQUIRED",
  },
  STRAT_LONDON_KILLZONE: {
    id: "STRAT_LONDON_KILLZONE",
    name: "London Killzone",
    shortName: "London Killzone",
    pages: [64, 65, 68, 86, 87, 105],
    primaryTimeframe: "H4",
    executionTimeframe: "M15",
    variants: ["LKZ_BUY", "LKZ_SELL"],
    requiredLabels: ["ASIA HIGH", "ASIA LOW", "4H KEY LEVEL", "LIQUIDITY SWEEP", "15M TAP", "BLACK ENTRY LINE", "CONFIRMATION"],
    confirmedRules: [
      "Session window is 08:00-10:00 Europe/London using DST-aware timezone conversion.",
      "Identify Asian Session High/Low liquidity and 4H Key Level (OB / Rejection Block).",
      "Monitor for Turtle Soup sweep of Asian liquidity into the 4H Key Level.",
      "Require 15M tap candle and 15M line-chart close break confirmation inside the London window.",
      "5-10 pip risk note applies strictly to calibrated Forex pairs only — never to Gold, Crypto, or Indices.",
    ],
    rules: [
      { id: "lkz-window", kind: "CONFIRMED", text: "London Killzone window 08:00-10:00 Europe/London with DST awareness.", pages: [65, 86] },
      { id: "lkz-sweep", kind: "CONFIRMED", text: "Turtle soup sweep of Asian High/Low into 4H key level + 15M line-chart break.", pages: [65, 68, 86, 87] },
      { id: "lkz-blackline", kind: "UNRESOLVED", text: "Exact anchor of the Black Entry Line remains unresolved in the source." },
      { id: "lkz-risk", kind: "UNRESOLVED", text: "5-10 pip risk note (pp. 68, 105) is FX-only and exact anchor/TP rules are unresolved. Manual input required." },
    ],
    planningMode: "MANUAL_REQUIRED",
  },
  STRAT_CRT_MODEL: {
    id: "STRAT_CRT_MODEL",
    name: "Candle Range Theory (CRT)",
    shortName: "CRT Model",
    pages: [66, 67, 88, 89, 90, 91, 92, 93, 94, 95, 96, 114, 148, 149, 150, 151],
    primaryTimeframe: "H4",
    secondaryTimeframe: "H1",
    executionTimeframe: "M30",
    variants: ["CRT_4H_30M_BUY", "CRT_4H_30M_SELL", "CRT_NY_1H_15M_BUY", "CRT_NY_1H_15M_SELL"],
    requiredLabels: ["CRT H", "CRT L", "REFERENCE CANDLE", "BREAKOUT", "OB", "KEY LEVEL", "RETEST", "SL", "TP1", "TP MAX"],
    confirmedRules: [
      "CRT_4H_30M: Mark 4H reference candle CRT H and CRT L at MSNR zone, watch for sweep and close back inside, refine entry on 30M.",
      "CRT_NY_1H_15M: 13:00 range candle -> 14:00 direction/breakout -> 15:00 tap (or ~20:00 news-delayed tap on US30) -> 15M OB/SBR/RBS/QM inside 13:00 range.",
      "Separate 4H-30M and NY 1H-15M pipelines — never merge them into one generic detector.",
    ],
    rules: [
      { id: "crt-4h30m", kind: "CONFIRMED", text: "4H CRT H/L range at MSNR zone with sweep-and-reclaim and 30M entry refinement (pp. 66-67, 88-90, 148-151)." },
      { id: "crt-ny", kind: "CONFIRMED", text: "Time-boxed 13:00 range, 14:00 direction, 15:00 tap, 15M OB/SBR/RBS/QM (pp. 92-95)." },
      { id: "crt-tz-conflict", kind: "UNRESOLVED", text: "Page 93 timezone conflict: 9 AM New York, 13:00 candle and 2 PM Nigeria do not agree. Configurable timezone assumption." },
      { id: "crt-p91", kind: "UNRESOLVED", text: "Page 91 lower picture and caption are missing/unrendered in source PDF." },
      { id: "crt-ob-sl", kind: "UNRESOLVED", text: "Exact LTF order block selection and TP1/TP MAX multipliers beyond CRT range bounds (pp. 150-151 schematic only)." },
    ],
    planningMode: "PARTIAL_RANGE_TEMPLATE",
  },
  STRAT_FIBO_STORYLINE: {
    id: "STRAT_FIBO_STORYLINE",
    name: "Fibo Storyline",
    shortName: "Fibo Storyline",
    pages: [63, 74, 75, 76, 78, 79, 80, 81, 82, 83, 84, 85, 141],
    primaryTimeframe: "H4",
    executionTimeframe: "M15",
    variants: ["FIBO_STEM_LEAVES_BUY", "FIBO_STEM_LEAVES_SELL", "FIBO_TIES_NECK_BUY", "FIBO_TIES_NECK_SELL"],
    requiredLabels: ["SWING ORIGIN", "SWING DEST", "BOS", "KEY REVERSAL", "ENTRY ORDER 1", "SHIFT LTF", "ENTRY ORDER 2"],
    confirmedRules: [
      "Uses exact 14-ratio Custom MSNR Fibonacci preset from Page 85: [0, 0.109, 0.127, 0.145, 0.214, 0.232, 0.25, 0.618, 0.636, 0.654, 0.786, 0.804, 0.822, 1].",
      "Method 1 (Stem & Leaves): anchor structural swing cutting across BOS, identify KEY REVERSAL + MSNR/OCL confluence for Order 1.",
      "Method 2 (Ties-Neck): anchor Wick High/Low vs Meat (body) Low/High extremes.",
      "Compounding Order 2 requires Order 1 BOS + LTF Shift (pp. 83-84), displayed as planning info only.",
    ],
    rules: [
      { id: "fib-preset", kind: "CONFIRMED", text: "Exact 14-ratio MSNR Fib preset from pp. 75 & 85.", pages: [75, 85] },
      { id: "fib-methods", kind: "CONFIRMED", text: "Method 1 Stem & Leaves (pp. 78-80) and Method 2 Ties-Neck (pp. 80-82) + Order 2 compounding after LTF shift (pp. 83-84)." },
      { id: "fib-key-ratio", kind: "UNRESOLVED", text: "Exact primary KEY reversal ratio selection when multiple Fib bands overlap MSNR/OCL levels." },
      { id: "fib-circle", kind: "UNRESOLVED", text: "Fibo Circle & 45-degree tool (pp. 77, 140-147, 152) are discretionary visual aids only, never mechanical triggers." },
    ],
    planningMode: "MANUAL_REQUIRED",
  },
  SYNTH_H1_M1M5_MASTER: {
    id: "SYNTH_H1_M1M5_MASTER",
    name: "Master Multi-Confluence",
    shortName: "Master Confluence",
    isSynthesis: true,
    pages: [69, 70, 97, 98, 99, 100, 101, 102, 103, 104],
    primaryTimeframe: "H1",
    secondaryTimeframe: "M15",
    executionTimeframe: "M5",
    variants: ["MASTER_BUY", "MASTER_SELL"],
    requiredLabels: ["H1 POI", "LIQUIDITY SWEEP", "IDM", "MSS", "1-2-3 TL KEY", "KEY OCL", "KEY SBR", "M5 ENTRY", "CONFIRMATION"],
    confirmedRules: [
      "Dependent synthesis model combining H1 POI, session/QT 90-minute band, liquidity sweep, IDM sweep, LTF MSS, 1-2-3 Trendline Key (3rd touch), and Key OCL (Buy) / Key SBR (Sell).",
      "Evaluates every component independently (PASS / PENDING / FAIL / UNCLEAR); never marks CONFIRMED if mandatory components are missing.",
    ],
    rules: [
      { id: "master-stack", kind: "CONFIRMED", text: "Stacked confluence across H1 POI, M15/M5 shift, IDM sweep, 1-2-3 trendline, and OCL/SBR (pp. 97-104)." },
      { id: "master-qt-tz", kind: "UNRESOLVED", text: "Quarterly Theory 90-minute clock timezone (pp. 69-70) is not reliably stated in the notes." },
      { id: "master-sl-tp", kind: "UNRESOLVED", text: "Exact SL/TP sizing across multi-timeframe stacked confluence requires manual input unless derived from sub-structure." },
    ],
    planningMode: "CONFLUENCE_DEPENDENT",
  },
};

/** Exact Fibonacci sets from Pages 59, 62, 63, 74, 75, 77, 85, 141, 145, 146. */
export const FIBONACCI_SETS = {
  standard_retracement: {
    id: "standard_retracement",
    unit: "percent" as const,
    ratios: [23.6, 38.2, 50, 61.8, 78.6],
    pages: [59, 74, 145],
    legibility: "clear",
  },
  standard_extension: {
    id: "standard_extension",
    unit: "percent" as const,
    ratios: [138.2, 161.8, 261.8],
    pages: [62, 74, 145],
    legibility: "clear",
  },
  msnr_custom: {
    id: "msnr_custom",
    unit: "ratio" as const,
    ratios: [0, 0.109, 0.127, 0.145, 0.214, 0.232, 0.25, 0.618, 0.636, 0.654, 0.786, 0.804, 0.822, 1],
    pages: [63, 75, 85, 141],
    legibility: "clear on 75 and 85",
  },
  fibo_circle_p77: {
    id: "fibo_circle_p77",
    unit: "ratio" as const,
    ratios: [1.893, 2],
    pages: [77],
    legibility: "clear",
  },
  circle_multipliers: {
    id: "circle_multipliers",
    unit: "ratio" as const,
    ratios: [4.62, 5.236],
    pages: [145, 146],
    legibility: "taken from page 145 text; panel blurry",
  },
  preset_a_p145: {
    id: "preset_a_p145",
    unit: "ratio" as const,
    ratios: [0, 1.4369, -0.4369, 1, -0.213, 2.5369, -0.239, 1.5369, 2.6369, -0.2536],
    pages: [145],
    legibility: "LOW: blurry digits, verify before use",
  },
  preset_b_p145: {
    id: "preset_b_p145",
    unit: "ratio" as const,
    ratios: [0.618, -0.27, 0.636, 0.786, -0.5, -1, -2, 0.864, 0.654, 0.5, 0.88],
    pages: [145],
    legibility: "LOW: blurry digits, verify before use",
  },
} as const;

export const QUARTERLY_CLOCK = {
  pages: [69, 70],
  timezone: "reference timezone of the notes, not reliably stated",
  asia: ["12:00-1:30 AM", "1:30-3:00 AM", "3:00-4:30 AM", "4:30-6:00 AM"],
  london: ["6:00-7:30 AM", "7:30-9:00 AM", "9:00-10:30 AM", "10:30 AM-12:00 PM"],
  new_york_am: ["12:00-1:30 PM", "1:30-3:00 PM", "3:00-4:30 PM", "4:30-6:00 PM"],
  new_york_pm: ["6:00-7:00 PM", "7:30-9:00 PM", "9:00-10:30 PM", "10:30 PM-12:00 AM"],
} as const;

export const SOURCE_CONFLICTS = [
  { pages: [93], issue: "9 AM New York, 13:00 candle and 2 PM Nigeria do not agree" },
  { pages: [34, 125], issue: "Engulfing OB: page 34 uses the engulfing structure; page 125 marks only the smaller candle before it" },
  { pages: [31, 32, 120], issue: "QM entry: on neckline break (31-32) versus on retest after the break (120)" },
  { pages: [152], issue: "Text says drag low to high; chart label says high to low" },
  { pages: [5, 108], issue: "Bullish candle diagram is also labelled Bearish Candle" },
] as const;

export const CHART_REFERENCES = [
  {
    ref_id: "REF_P05_P06_P07_P108_LINE_CHART_FILTER",
    pages: [5, 6, 7, 108],
    strategy_id: "CORE_PRIMITIVE_LINE_CHART" as PrimitiveOrOverlayId,
    variant: "OHLC_TO_CLOSE_OPEN_LINE_CHART",
    direction: "NEUTRAL",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["OPEN", "HIGH", "LOW", "CLOSE"],
    rule: "Strip upper and lower candlestick wicks to isolate Open/Close body vertices.",
  },
  {
    ref_id: "REF_P08_P09_PRICE_REJECTION",
    pages: [8, 9],
    strategy_id: "CORE_PRIMITIVE_REJECTION" as PrimitiveOrOverlayId,
    variant: "ENGULFING_AND_PINBAR_REJECTION",
    direction: "BOTH",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["RESISTANCE", "SUPPORT", "BEARISH ENGULFING", "PIN BAR", "BULLISH ENGULFING"],
    rule: "Marks repeated Line Chart rejection levels where engulfing or pin-bar rejection occurred.",
  },
  {
    ref_id: "REF_P10_MSNR_A",
    pages: [10],
    strategy_id: "CORE_PRIMITIVE_MSNR" as PrimitiveOrOverlayId,
    variant: "MSNR_A_RESISTANCE",
    direction: "SELL",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["SNR (RESISTANCE)", "A", "BULLISH CANDLE CLOSE"],
    rule: "Bullish candle[0] Close -> Bearish candle[1] Open.",
  },
  {
    ref_id: "REF_P11_MSNR_V",
    pages: [11],
    strategy_id: "CORE_PRIMITIVE_MSNR" as PrimitiveOrOverlayId,
    variant: "MSNR_V_SUPPORT",
    direction: "BUY",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["SNR (SUPPORT)", "V", "BEARISH CANDLE CLOSE"],
    rule: "Bearish candle[0] Close -> Bullish candle[1] Open.",
  },
  {
    ref_id: "REF_P12_P109_P114_P117_RBS_SBR",
    pages: [12, 21, 22, 109, 114, 115, 116, 117],
    strategy_id: "CORE_PRIMITIVE_FLIP" as PrimitiveOrOverlayId,
    variant: "RBS_AND_SBR",
    direction: "BOTH",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["RBS (Resistance Becomes Support)", "SBR (Support Becomes Resistance)"],
    rule: "Resistance broken upward and retested from above (RBS) or Support broken downward and retested from below (SBR).",
  },
  {
    ref_id: "REF_P13_P30_P31_P119_P121_P127_QM_QML",
    pages: [13, 30, 31, 32, 33, 119, 121, 127],
    strategy_id: "CORE_PRIMITIVE_QM" as PrimitiveOrOverlayId,
    variant: "BEARISH_AND_BULLISH_QML",
    direction: "BOTH",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["Bearish QM", "Bullish QM", "QML", "Entry", "Retest Zone"],
    rule: "Neckline pivot between Left Shoulder and Higher/Lower Head; entry on retest after neckline break.",
  },
  {
    ref_id: "REF_P14_P15_P110_P113_CLASSIC_AV",
    pages: [14, 15, 110, 111, 112, 113],
    strategy_id: "CORE_PRIMITIVE_MSNR" as PrimitiveOrOverlayId,
    variant: "CLASSIC_A_AND_CLASSIC_V",
    direction: "BOTH",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["CLASSIC A", "RESISTANCE", "CLASSIC V", "SUPPORT", "LIQUIDITY SWEEP", "OB"],
    rule: "Highest/lowest extreme of entire swing + LTF OB + Liquidity Sweep.",
  },
  {
    ref_id: "REF_P118_OCL_SAME_DIR_RUN",
    pages: [118],
    strategy_id: "CORE_PRIMITIVE_OCL" as PrimitiveOrOverlayId,
    variant: "OCL_RUN_CONSECUTIVE_CANDLES",
    direction: "BOTH",
    chart_mode: "CANDLESTICK",
    labels_to_draw: ["OCL [Open Close Candle] Bullish", "OCL [Open Close Candle] Bearish"],
    rule: "Shared Close/Open boundary between candle 1 and candle 2 of a consecutive same-direction candle run.",
  },
  {
    ref_id: "REF_P17_P20_P23_P27_P32_P33_P130_H4_2H_DECISION",
    pages: [17, 18, 19, 20, 23, 24, 25, 26, 27, 32, 33, 130],
    strategy_id: "STRAT_H4_2H_DECISION" as StrategyId,
    variant: "H4_2H_DECISION_LEVEL_BUY_AND_SELL",
    direction: "BOTH",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["HTF SNR", "H4 Breakout (Engulfing)", "2H Gap (Decision Level)", "RBS", "SBR", "OCL (Sniper Entry)", "OB LTF"],
    rule: "Empty body gap left on 2H by H4 engulfing breakout at HTF SnR -> polarity flip -> refined OCL retest.",
  },
  {
    ref_id: "REF_P34_P35_P125_P146_ENGULFING_OB",
    pages: [34, 35, 125, 146],
    strategy_id: "CORE_PRIMITIVE_OB" as PrimitiveOrOverlayId,
    variant: "EF_OB_AND_STRONG_OB",
    direction: "BOTH",
    chart_mode: "CANDLESTICK",
    labels_to_draw: ["SWEEP", "STRONG OB", "ENGULFING OB", "FVG", "Without inducement"],
    rule: "Smaller final opposing candle immediately preceding engulfing candle after liquidity sweep (conflict pp. 34 vs 125 flagged).",
  },
  {
    ref_id: "REF_P36_P44_P122_P124_P127_P130_SMC_IDM",
    pages: [36, 38, 39, 40, 41, 42, 43, 44, 122, 123, 124, 127, 128, 129, 130],
    strategy_id: "CORE_PRIMITIVE_SMC" as PrimitiveOrOverlayId,
    variant: "BOS_CHOCH_WITH_IDM_AND_POI_1_VS_2",
    direction: "BOTH",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["HH", "HL", "LH", "LL", "BOS", "CHOCH", "MSS", "IDM", "X", "POI 1 (Without Inducement)", "POI 2 (With Inducement)", "KEY / POI"],
    rule: "Valid pullback IDM/X must be swept before BOS or QM neckline break is trusted; POI 2 sits behind swept IDM.",
  },
  {
    ref_id: "REF_P138_P139_MSS_CONFLUENCE_STACK",
    pages: [138, 139],
    strategy_id: "CORE_PRIMITIVE_SMC" as PrimitiveOrOverlayId,
    variant: "MSS_KEY_LEVEL_STACK",
    direction: "BOTH",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["MSS Circled Swings", "Grey Revisit Box", "KEY LEVEL (Red Double-Line)", "Internal Cluster (Triple-Line)", "Outer Targets (Black Lines)"],
    rule: "Grey revisit zone between MSS reference low and high with internal reaction level.",
  },
  {
    ref_id: "REF_P45_P57_P107_P120_P131_P135_TRENDLINE_123",
    pages: [45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 107, 120, 131, 132, 133, 134, 135],
    strategy_id: "STRAT_TRENDLINE_123" as StrategyId,
    variant: "ALL_6_BEARISH_AND_6_BULLISH_123_VARIANTS_PLUS_POINT_C",
    direction: "BOTH",
    chart_mode: "LINE_CHART_AND_CANDLESTICK",
    labels_to_draw: ["1", "2", "3", "ENTRY 3", "C (Optional Confirmation Close, pp. 134-135)"],
    rule: "Point 1 & Point 2 on line chart projected forward; trigger at Point 3 or Point C close.",
  },
  {
    ref_id: "REF_P28_P58_P61_P63_TL_WITH_OCL_RBS_SBR",
    pages: [28, 58, 59, 61, 62, 63],
    strategy_id: "STRAT_TRENDLINE_123" as StrategyId,
    variant: "HTF_STORYLINE_PLUS_1H_OCL_RBS_SBR_TL",
    direction: "BOTH",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["Daily OCL", "H4 Breakout", "1H RBS / SBR", "Trendline Confirmation", "Second Trendline (SL Reference)", "OCL Sniper Entry"],
    rule: "Confluence between 1-2-3 trendline 3rd touch and OCL/RBS/SBR plus optional secondary SL trendline.",
  },
  {
    ref_id: "REF_P66_P67_P88_P90_P148_P151_CRT_4H_30M",
    pages: [66, 67, 88, 89, 90, 148, 150, 151],
    strategy_id: "STRAT_CRT_MODEL" as StrategyId,
    variant: "CRT_4H_30M_AND_CRT_FIB_STACK",
    direction: "BOTH",
    chart_mode: "CANDLESTICK",
    labels_to_draw: ["CRT H", "CRT L", "KEY LEVEL (Red Double-Line)", "SL", "TP 1", "TP MAX", "(Entry)", "High / Low"],
    rule: "4H CRT H/L range with LTF sweep and close back inside, KEY LEVEL inside range, SL beyond range extreme.",
  },
  {
    ref_id: "REF_P69_P73_QT_XAMD",
    pages: [69, 71, 72, 73],
    strategy_id: "CORE_PRIMITIVE_QT" as PrimitiveOrOverlayId,
    variant: "Q1_Q4_AND_XAMD_CYCLES",
    direction: "BOTH",
    chart_mode: "CANDLESTICK",
    labels_to_draw: ["X (Origin)", "A (Accumulation)", "M (Manipulation Convergence)", "D (Distribution)", "LOW Q1", "PDH", "KEY"],
    rule: "Entry convergence occurs inside Phase M sweep aligned with PDH / KEY level.",
  },
  {
    ref_id: "REF_P75_P76_P79_P84_FIBO_STORYLINE",
    pages: [75, 76, 79, 80, 81, 82, 83, 84],
    strategy_id: "STRAT_FIBO_STORYLINE" as StrategyId,
    variant: "STEM_LEAVES_AND_TIES_NECK_COMPOUNDING",
    direction: "BOTH",
    chart_mode: "CANDLESTICK",
    labels_to_draw: ["SWING HIGH", "SWING LOW", "WICK HIGH / WICK LOW", "MEAT LOW / MEAT HIGH", "KEY REVERSAL", "ENTRY ORDER 1", "SHIFT LTF", "ENTRY ORDER 2"],
    rule: "Custom 14-ratio MSNR Fib anchored on structural swing (Method 1 BOS cut or Method 2 Ties-Neck) + Order 2 after BOS & LTF shift.",
  },
  {
    ref_id: "REF_P77_P140_P144_P147_P152_DISCRETIONARY_45_TOOLS",
    pages: [77, 140, 141, 142, 143, 144, 147, 152],
    strategy_id: "DISCRETIONARY_VISUAL_OVERLAY" as PrimitiveOrOverlayId,
    variant: "FIBO_CIRCLE_45_DEG_AND_TS_TOOL",
    direction: "BOTH",
    chart_mode: "CANDLESTICK",
    labels_to_draw: ["LOW CONSO", "HIGH CONSO", "SMT", "KEY LEVEL (KL)", "Ts", "45 Degree Drag"],
    rule: "Explicitly marked in PDF pp. 140 & 152 as supplementary discretionary visual aids, NOT mechanical triggers.",
  },
  {
    ref_id: "REF_P65_P68_P86_P87_LONDON_KILLZONE",
    pages: [65, 68, 86, 87],
    strategy_id: "STRAT_LONDON_KILLZONE" as StrategyId,
    variant: "LKZ_BUY_P86_AND_LKZ_SELL_P87",
    direction: "BOTH",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["4H Key Level", "Asia Range High/Low", "Turtle Soup (ts)", "15m Entry Candle", "Black Entry Line", "Line Chart Break Confirmation"],
    rule: "Sweep of Asia High/Low into 4H Key Level + 15M Line Chart Close break inside 08:00-10:00 London Killzone.",
  },
  {
    ref_id: "REF_P92_P94_P95_NY_CRT_1300_1500",
    pages: [92, 94, 95],
    strategy_id: "STRAT_CRT_MODEL" as StrategyId,
    variant: "CRT_NY_1H_15M_XAUUSD_BTCUSD_US30",
    direction: "BOTH",
    chart_mode: "CANDLESTICK",
    labels_to_draw: ["13:00 Range High/Low", "14:00 Breakout Close", "15M OB / SNR inside 13:00 Range", "15:00 Tap (or 20:00 News-Delayed Tap on US30)"],
    rule: "13:00 1H CRT Range -> 14:00 Breakout -> 15:00 Tap into 15M OB/SBR/RBS/QM (timezone conflict p.93 flagged).",
  },
  {
    ref_id: "REF_P97_P104_MASTER_CONFLUENCE_BUY_AND_SELL",
    pages: [97, 98, 99, 100, 101, 102, 103, 104],
    strategy_id: "SYNTH_H1_M1M5_MASTER" as StrategyId,
    variant: "MASTER_BUY_P97_P100_AND_MASTER_SELL_P101_P104",
    direction: "BOTH",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["H1 POI", "M15 Shift (p. 101)", "QT 90-Minute Cycle Bands", "INDUCEMENT (IDM)", "M5 Shift", "M5 Trendline Key (1-2-3)", "Key OCL (Buy, p. 100)", "Key SBR (Sell, p. 102-104)", "M5 Entry"],
    rule: "Multi-timeframe synthesis combining H1 POI, QT 90m bands, IDM, M5 shift, 1-2-3 TL Key, and Key OCL/SBR.",
  },
] as const;

export const ALCHEMIST_GROUND_TRUTH_REGISTRY = {
  registry_id: "ALCHEMIST_COMPLETE_GROUND_TRUTH_P1_TO_P154",
  schema_version: "2.0.0",
  audit_status: "VERIFIED_ZERO_SYNTAX_OR_PAGE_ERRORS",
  source: {
    file: "Alchemist_MSNR_Guide_reconstructed.pdf",
    total_pages: 154,
  },
  excluded_non_chart_pages: [
    1, 2, 3, 4, 16, 29, 37, 60, 64, 70, 74, 78, 85, 93, 96,
    105, 106, 126, 136, 137, 145, 153, 154,
  ],
  missing_unrendered_pages: [91, 149],
  missing_detail: [
    { page: 91, extent: "partial: lower picture and caption" },
    { page: 149, extent: "crt draw instruction & first-candle fib text reference" },
  ],
  transcription_scope: "Summaries and legible labels; fine print inside chart images is not fully transcribed",
  quarterly_clock: QUARTERLY_CLOCK,
  fibonacci_sets: FIBONACCI_SETS,
  source_conflicts: SOURCE_CONFLICTS,
  sections: [
    { id: "front", title: "Cover and contents", pages: [1, 2] },
    { id: "1", title: "Introduction and philosophy", pages: [3, 4] },
    { id: "2", title: "Candlesticks, OHLC, line charts", pages: [5, 6, 7] },
    { id: "3", title: "Anatomy of price rejection", pages: [8, 9] },
    { id: "4", title: "MSNR support and resistance", pages: [10, 11, 12, 13, 14, 15, 16] },
    { id: "5", title: "SnR levels, gaps, OCL", pages: [17, 18, 19, 20] },
    { id: "6", title: "RBS and SBR", pages: [21, 22, 23] },
    { id: "7", title: "HTF gap SNR, H4+2H model", pages: [24, 25, 26, 27] },
    { id: "8", title: "Classical SNR and SnR types", pages: [28, 29] },
    { id: "9", title: "Quasimodo QM/QML", pages: [30, 31, 32, 33] },
    { id: "10", title: "Engulfing order blocks", pages: [34, 35] },
    { id: "11", title: "Market structure", pages: [36, 37] },
    { id: "12", title: "Liquidity inducement", pages: [38, 39, 40, 41, 42] },
    { id: "13", title: "Structure plus inducement", pages: [43, 44] },
    { id: "14", title: "Trendline 1-2-3 keys", pages: [45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57] },
    { id: "15", title: "Storyline / directional bias", pages: [58, 59, 60] },
    { id: "16", title: "Trendline entry illustrations", pages: [61, 62, 63] },
    { id: "17", title: "ICT sessions", pages: [64, 65, 66, 67, 68] },
    { id: "18", title: "Quarterly Theory", pages: [69, 70, 71, 72, 73] },
    { id: "19", title: "MSNR Fibonacci", pages: [74, 75, 76] },
    { id: "20", title: "Fibo Circle and Fibo Story Line", pages: [77, 78, 79, 80, 81, 82, 83, 84, 85] },
    { id: "21", title: "Time-frame entry correlation", pages: [86, 87] },
    { id: "22", title: "Single-move MSNR entry model", pages: [88, 89] },
    { id: "23", title: "Candle Range Theory", pages: [90, 91, 92] },
    { id: "24", title: "Backtested MSNR+CRT model", pages: [93, 94, 95, 96] },
    { id: "25", title: "Full worked setups", pages: [97, 98, 99, 100, 101, 102, 103, 104] },
    { id: "26-27", title: "Trading rules, conclusion, references", pages: [105] },
    { id: "supp", title: "Supplementary volume cover", pages: [106, 107] },
    { id: "28.1", title: "Candle anatomy, basic S/R", pages: [108, 109] },
    { id: "28.2", title: "Classic A and V", pages: [110, 111, 112, 113] },
    { id: "28.3", title: "RBS and SBR pair", pages: [114, 115, 116, 117] },
    { id: "28.4", title: "OCL", pages: [118] },
    { id: "28.5", title: "Quasimodo deep dive", pages: [119, 120, 121, 122, 123, 124] },
    { id: "28.6", title: "Engulfing order block", pages: [125] },
    { id: "28.7", title: "Liquidity types and inducement", pages: [126, 127, 128, 129, 130] },
    { id: "28.8", title: "Trendline 1-2-3 system", pages: [131, 132, 133, 134, 135, 136, 137] },
    { id: "28.9", title: "MSS and key level stacks", pages: [138, 139] },
    { id: "28.10", title: "Fibonacci Circle + Key 45 degree", pages: [140, 141, 142, 143, 144] },
    { id: "28.11", title: "Fibonacci settings panels", pages: [145, 146, 147] },
    { id: "28.12", title: "CRT plus Fibonacci", pages: [148, 149, 150, 151] },
    { id: "28.13", title: "ICT Ts 45 degree tool", pages: [152] },
    { id: "closing", title: "Closing note", pages: [153] },
    { id: "qc", title: "Quality-control notes (added, not original)", pages: [154] },
  ],
  strategies: Object.values(STRATEGY_CATALOG),
  chart_references: CHART_REFERENCES,
} as const;
