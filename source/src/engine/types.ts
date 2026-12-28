import type { RuleGovernanceKind, StrategyId } from "./registry";

export type Timeframe = "M1" | "M5" | "M15" | "M30" | "H1" | "H2" | "H4" | "H8" | "H12" | "D1" | "W1";

export interface Candle {
  o: number;
  h: number;
  l: number;
  c: number;
  t?: number;
  v?: number;
}

/* ============================================================================
 * 1. ORIGINAL SCANNER TYPES (Preserved from https://alchemist.rogue-dirt.workers.dev/)
 * ========================================================================== */

/** Evidence tags carried over from the blueprint, plus corrections made while building. */
export type Tag = "PDF" | "Diagram" | "Research" | "Assumption" | "Correction";
export type ClassicCheckState = "pass" | "wait" | "fail" | "unknown";
export interface ClassicCheck {
  id: string;
  label: string;
  state: ClassicCheckState;
  detail: string;
  tag: Tag;
}

export type Direction = "BUY" | "SELL";
export type Status = "QUALIFIED" | "WAITING" | "FORMING" | "INVALIDATED" | "UNCERTAIN" | "NO_SETUP";
export type EngineId =
  | "ENGINE_1_CLASSIC_VA"
  | "ENGINE_2_RBS_SBR"
  | "ENGINE_3_CLASSIC_QM"
  | "ENGINE_4_QMX_CONFLUENCE"
  | "ENGINE_5_TWO_TL_POI_CONFLUENCE"
  | "MASTER_COMPOSITE_MODEL";
export type PoiType = "QM_LEVEL" | "RBS_LEVEL" | "SBR_LEVEL" | "CLASSIC_V" | "CLASSIC_A" | "OCL" | "CE_FVG" | "WICK_05";
export type KillZone = "LONDON_OPEN" | "NY_AM_KILLZONE" | "NY_PM_KILLZONE" | "OUT_OF_SESSION";

export interface Mark {
  i1: number;
  p1: number;
  i2: number;
  p2: number;
  kind: "trendline" | "leg";
}
export interface Dot {
  i: number;
  p: number;
  label: string;
}

export interface Setup {
  engine: EngineId;
  direction: Direction;
  status: Status;
  modality: "DIRECT_CONFLUENCE_LIMIT" | "LTF_REFINED_RETEST";
  poiType: PoiType;
  /** where the refined entry came from, if a lower timeframe supplied it */
  refinedFrom?: "CE_FVG" | "WICK_05" | "ORDER_BLOCK";
  poi: number;
  entry: number;
  stop: number;
  target: number;
  targetLabel: string;
  rr: number;
  netRr: number;
  distanceAtr: number;
  confirmation: string;
  checks: ClassicCheck[];
  marks: Mark[];
  dots: Dot[];
}

export interface Level {
  kind: PoiType;
  price: number;
  from: number;
  fresh: boolean;
}
export interface Line {
  i1: number;
  p1: number;
  i2: number;
  p2: number;
  touches: number;
  broken: boolean;
}

export interface Analysis {
  setups: Setup[];
  range: { high: number; low: number; position: number; zone: "PREMIUM" | "DISCOUNT" };
  sweeps: { buy: string | null; sell: string | null };
  killZone: KillZone | null;
  atr: number;
  price: number;
  levels: Level[];
  lines: Line[];
  lastShift: { direction: Direction; i: number; price: number } | null;
}

export interface EngineInput {
  /** closed candles of the setup timeframe, oldest first */
  setup: Candle[];
  /** closed candles of the macro timeframe; falls back to the setup candles */
  macro?: Candle[];
  /** closed candles of the entry timeframe, when available */
  entry?: Candle[];
  /** closed daily candles with timestamps, for previous day / week levels */
  daily?: Candle[];
  /** last traded price, may belong to a candle that has not closed yet */
  price?: number;
  /** the unfinished candle, used only to spot an active sweep wick */
  forming?: Candle;
  now: Date | null;
  /** set by hand when a photo cannot tell the time */
  zone?: KillZone;
  symbol: string;
}

/* ============================================================================
 * 2. PAGES 1–154 GROUND-TRUTH REGISTRY & VISUAL INTELLIGENCE TYPES
 * ========================================================================== */

export type DataSourceKind = "LIVE_FEED" | "HISTORICAL_UPLOAD" | "PHOTO_OCR" | "DEMONSTRATION" | "TEST_FIXTURE";

/** Section 4 & Section 15 Strategy classification statuses */
export type SetupStatus = "FORMING" | "AWAITING_CONFIRMATION" | "CONFIRMED" | "INVALIDATED" | "UNCLEAR";

export type CheckState = "pass" | "pending" | "fail" | "unclear";

export interface ConditionCheck {
  id: string;
  label: string;
  state: CheckState;
  detail: string;
  governance: RuleGovernanceKind;
  pages?: number[];
}

export interface GovernanceNote {
  id: string;
  kind: RuleGovernanceKind;
  text: string;
  pages?: number[];
}

/** Section 12 Level & Zone lifecycle states */
export type LifecycleState = "FRESH_UNTOUCHED" | "TESTED_UNFRESH" | "FLIPPED_FRESH" | "INVALIDATED_BROKEN";

export interface RetestRecord {
  index: number;
  time: number | null;
  price: number;
  role: string;
}

export interface LifecycleHistory {
  creationIndex: number;
  creationTime: number | null;
  originalRole: string;
  currentRole: string;
  lifecycle: LifecycleState;
  touchCount: number;
  firstTouch: { index: number; time: number | null } | null;
  lastTouch: { index: number; time: number | null } | null;
  breakTime: number | null;
  breakIndex: number | null;
  flipTime: number | null;
  flipIndex: number | null;
  retestHistory: RetestRecord[];
  invalidationReason: string | null;
}

export interface StructuralPoint {
  role: string;
  index: number;
  time: number | null;
  price: number;
  confirmedAt: number;
  timeframe: Timeframe;
}

export type DrawingCategory =
  | "structure"
  | "trendlines"
  | "levels"
  | "zones"
  | "fib"
  | "confirmation"
  | "planning"
  | "sessions";

export type DrawingType =
  | "HORIZONTAL_LINE"
  | "DIAGONAL_LINE"
  | "EXTENDED_TRENDLINE"
  | "ZONE"
  | "RECTANGLE"
  | "FIB_GRID"
  | "STRUCTURAL_POINT"
  | "CANDLE_HIGHLIGHT"
  | "SESSION_RANGE"
  | "ENTRY_MARKER"
  | "SL_MARKER"
  | "TP_MARKER";

export type DrawingColorRole = "buy" | "sell" | "pink" | "ink" | "soft" | "gold" | "teal";

export interface AnchorPoint {
  index: number;
  time: number | null;
  price: number;
}

export interface DrawingAnnotation {
  id: string;
  strategyId: StrategyId | "CORE_STRUCTURE" | "DISCRETIONARY_VISUAL_OVERLAY";
  setupId: string;
  type: DrawingType;
  category: DrawingCategory;
  label: string;
  purpose: string;
  timeframe: Timeframe;
  lifecycle: LifecycleState | "ACTIVE";
  confirmed: boolean;
  anchors: AnchorPoint[];
  slope?: number;
  ratios?: readonly number[];
  top?: number;
  bottom?: number;
  colorRole: DrawingColorRole;
  style?: "solid" | "dashed" | "double";
}

export interface TakeProfitTarget {
  label: "TP1" | "TP2" | "TP3" | "TP MAX";
  price: number;
  basis: string;
}

export interface TradePlanning {
  planningStatus: "RULE_DERIVED" | "MANUAL_INPUT_REQUIRED" | "PARTIAL_MANUAL_REQUIRED";
  entry: number | null;
  entryBasis: string;
  stopLoss: number | null;
  stopBasis: string;
  takeProfits: TakeProfitTarget[];
  invalidationLevel: number | null;
  invalidationRule: string;
  riskReward: number | null;
  note: string;
}

export interface SetupResult {
  setupId: string;
  strategyId: StrategyId;
  strategyName: string;
  variant: string;
  direction: Direction;
  primaryTimeframe: Timeframe;
  executionTimeframe: Timeframe;
  status: SetupStatus;
  statusReason: string;
  explanation: string;
  structuralPoints: StructuralPoint[];
  trendlines: {
    label: string;
    from: AnchorPoint;
    to: AnchorPoint;
    slope: number;
    touches: number;
    projectedNow: number;
  }[];
  horizontalLevels: {
    label: string;
    price: number;
    originIndex: number;
    originTime: number | null;
    lifecycle: LifecycleHistory;
  }[];
  zones: {
    label: string;
    top: number;
    bottom: number;
    startIndex: number;
    endIndex: number | null;
    lifecycle: LifecycleHistory;
  }[];
  confirmation: {
    confirmed: boolean;
    index: number | null;
    time: number | null;
    price: number | null;
    rule: string;
  };
  extension: {
    referenceLabel: string;
    referencePrice: number;
    distancePrice: number;
    distanceAtr: number | null;
  } | null;
  planning: TradePlanning;
  checks: ConditionCheck[];
  passedConditions: string[];
  missingConditions: string[];
  invalidationConditions: string[];
  unresolvedConditions: string[];
  governance: GovernanceNote[];
  drawings: DrawingAnnotation[];
  refPages: number[];
}

export interface DataIntegrityReport {
  clean: boolean;
  timeframeChecked: Timeframe;
  candleCount: number;
  fatalErrors: string[];
  warnings: string[];
  missingGaps: number;
  duplicateTimestamps: number;
  outOfOrderCount: number;
  invalidOhlcCount: number;
  stale: boolean;
  staleReason: string | null;
}

export interface ScanAnalysis {
  schemaVersion: "4.0.0";
  symbol: string;
  evaluationTimestamp: string;
  evaluationEpochSec: number;
  dataSource: DataSourceKind;
  dataFreshness: "LIVE" | "DELAYED_OR_CLOSED" | "HISTORICAL" | "STATIC_PHOTO";
  primaryTimeframe: Timeframe;
  executionTimeframe: Timeframe;
  price: number;
  atr: number;
  range: { high: number; low: number; position: number; zone: "PREMIUM" | "DISCOUNT" };
  sessionInfo: {
    londonTime: string;
    newYorkTime: string;
    lagosTime: string;
    londonKillzoneOpen: boolean;
    nyKillzone: KillZone | null;
    quarterlyWindow: string | null;
    timezoneNotice: string;
  };
  dataIntegrity: DataIntegrityReport;
  setups: SetupResult[];
  structureDrawings: DrawingAnnotation[];
  levelsSummary: LifecycleHistory[];
  discretionaryNote: {
    label: string;
    pages: number[];
    note: string;
  };
  unresolvedSummary: string[];
}

export interface EngineSettings {
  apaAnchor: "wick" | "close";
  apaMinMovePct?: number;
  pivotLeft: number;
  pivotRight: number;
  nyCrtTimezone: "America/New_York" | "Africa/Lagos" | "UTC";
  tlTouchAtr?: number;
  requirePointC: boolean;
  h42hRequireBodyBreak: boolean;
}

export const DEFAULT_ENGINE_SETTINGS: EngineSettings = {
  apaAnchor: "wick",
  pivotLeft: 5,
  pivotRight: 5,
  nyCrtTimezone: "America/New_York",
  requirePointC: false,
  h42hRequireBodyBreak: true,
};

export interface MultiFrameInput {
  symbol: string;
  frames: Partial<Record<Timeframe, Candle[]>>;
  forming?: Partial<Record<Timeframe, Candle>>;
  viewedTimeframe: Timeframe;
  executionTimeframe: Timeframe;
  now: Date | null;
  dataSource: DataSourceKind;
  settings?: Partial<EngineSettings>;
}
