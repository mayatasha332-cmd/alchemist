import type { Analysis, ScanAnalysis, Setup, SetupResult } from "./types";

/** Original Section 8.2 contract preserved for classic 6-engine setups. */
export function toClassicPayload(
  a: Analysis,
  s: Setup,
  meta: { symbol: string; macro: string; execution: string; decimals: number; at: Date | null },
) {
  const r = (v: number) => Number(v.toFixed(meta.decimals));
  return {
    engine_metadata: {
      engine_version: "3.2.0",
      timestamp_utc: (meta.at ?? new Date()).toISOString(),
      symbol: meta.symbol,
      macro_timeframe: meta.macro,
      execution_timeframe: meta.execution,
    },
    strategy_classification: {
      detected_strategy: s.engine,
      direction: s.direction,
      setup_status: s.status,
      execution_modality: s.modality,
      session_kill_zone: a.killZone ?? "UNKNOWN",
    },
    price_coordinates: {
      entry_poi_type: s.refinedFrom === "CE_FVG" || s.refinedFrom === "WICK_05" ? s.refinedFrom : s.poiType,
      entry_price: r(s.entry),
      stop_loss_price: r(s.stop),
      target_price: r(s.target),
      calculated_risk_reward: Number(s.rr.toFixed(2)),
      invalidation_price: r(s.stop),
    },
    confluence_evidence: {
      htf_bias: a.range.zone === "DISCOUNT" ? "BULLISH_DISCOUNT" : "BEARISH_PREMIUM",
      liquidity_swept: (s.direction === "BUY" ? a.sweeps.buy : a.sweeps.sell)?.concat("_SWEPT") ?? "NONE",
      trendline_confluence_active: s.checks.some(
        (c) => (c.id === "x" || c.id === "vertex") && c.state === "pass" && s.marks.some((m) => m.kind === "trendline"),
      ),
      candle_confirmation: s.confirmation,
      missing_confirmations: s.checks.filter((c) => c.state !== "pass").map((c) => c.label),
    },
  };
}

/** Section 25 Structured Backend API Contract for Pages 1–154 Registry setups. */
export function toPayload(analysis: ScanAnalysis, setup: SetupResult, meta: { decimals: number }) {
  const r = (v: number | null) => (v === null ? null : Number(v.toFixed(meta.decimals)));

  return {
    schema_version: analysis.schemaVersion,
    symbol: analysis.symbol,
    evaluation_timestamp: analysis.evaluationTimestamp,
    data_source: analysis.dataSource,
    data_freshness: analysis.dataFreshness,
    setup_id: setup.setupId,
    strategy_id: setup.strategyId,
    strategy_name: setup.strategyName,
    strategy_variant: setup.variant,
    direction: setup.direction,
    primary_timeframe: setup.primaryTimeframe,
    execution_timeframe: setup.executionTimeframe,
    status: setup.status,
    status_reason: setup.statusReason,
    structural_points: setup.structuralPoints,
    trendlines: setup.trendlines,
    horizontal_levels: setup.horizontalLevels.map((h) => ({ ...h, price: r(h.price) })),
    zones: setup.zones.map((z) => ({ ...z, top: r(z.top), bottom: r(z.bottom) })),
    confirmation_information: {
      confirmed: setup.confirmation.confirmed,
      index: setup.confirmation.index,
      time: setup.confirmation.time,
      price: r(setup.confirmation.price),
      rule: setup.confirmation.rule,
    },
    entry_information: {
      planning_status: setup.planning.planningStatus,
      entry: r(setup.planning.entry),
      basis: setup.planning.entryBasis,
    },
    risk_levels: {
      stop_loss: r(setup.planning.stopLoss),
      stop_basis: setup.planning.stopBasis,
      take_profits: setup.planning.takeProfits.map((tp) => ({
        label: tp.label,
        price: r(tp.price),
        basis: tp.basis,
      })),
      risk_reward: setup.planning.riskReward !== null ? Number(setup.planning.riskReward.toFixed(2)) : null,
      note: setup.planning.note,
    },
    invalidation_information: {
      invalidation_level: r(setup.planning.invalidationLevel),
      invalidation_rule: setup.planning.invalidationRule,
      conditions: setup.invalidationConditions,
    },
    passed_conditions: setup.passedConditions,
    missing_conditions: setup.missingConditions,
    unresolved_conditions: setup.unresolvedConditions,
    governance: setup.governance,
    explanation: setup.explanation,
    drawings: setup.drawings,
  };
}
