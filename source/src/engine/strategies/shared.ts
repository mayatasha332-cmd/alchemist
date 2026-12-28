import { STRATEGY_CATALOG, type StrategyId } from "../registry";
import type {
  ConditionCheck,
  Direction,
  DrawingAnnotation,
  GovernanceNote,
  SetupResult,
  SetupStatus,
  Timeframe,
} from "../types";

export function makeSetupId(symbol: string, strategyId: StrategyId, variant: string, anchorKey: string): string {
  const raw = `${symbol}|${strategyId}|${variant}|${anchorKey}`;
  let h = 2166136261;
  for (let i = 0; i < raw.length; i++) h = Math.imul(h ^ raw.charCodeAt(i), 16777619);
  return `${strategyId}_${symbol}_${(h >>> 0).toString(36)}`;
}

export function buildSetupResult(params: {
  symbol: string;
  strategyId: StrategyId;
  variant: string;
  direction: Direction;
  primaryTimeframe: Timeframe;
  executionTimeframe: Timeframe;
  status: SetupStatus;
  statusReason: string;
  explanation: string;
  anchorKey: string;
  structuralPoints: SetupResult["structuralPoints"];
  trendlines: SetupResult["trendlines"];
  horizontalLevels: SetupResult["horizontalLevels"];
  zones: SetupResult["zones"];
  confirmation: SetupResult["confirmation"];
  extension: SetupResult["extension"];
  planning: SetupResult["planning"];
  checks: ConditionCheck[];
  invalidationConditions: string[];
  drawings: Omit<DrawingAnnotation, "setupId">[];
}): SetupResult {
  const spec = STRATEGY_CATALOG[params.strategyId];
  const setupId = makeSetupId(params.symbol, params.strategyId, params.variant, params.anchorKey);
  const passedConditions = params.checks.filter((c) => c.state === "pass").map((c) => c.label);
  const missingConditions = params.checks.filter((c) => c.state === "pending").map((c) => `${c.label}: ${c.detail}`);
  const unresolvedConditions = [
    ...params.checks.filter((c) => c.state === "unclear").map((c) => `${c.label}: ${c.detail}`),
    ...spec.rules.filter((r) => r.kind === "UNRESOLVED").map((r) => r.text),
  ];
  const governance: GovernanceNote[] = spec.rules.map((r) => ({
    id: r.id,
    kind: r.kind,
    text: r.text,
    pages: r.pages,
  }));

  return {
    setupId,
    strategyId: params.strategyId,
    strategyName: spec.name,
    variant: params.variant,
    direction: params.direction,
    primaryTimeframe: params.primaryTimeframe,
    executionTimeframe: params.executionTimeframe,
    status: params.status,
    statusReason: params.statusReason,
    explanation: params.explanation,
    structuralPoints: params.structuralPoints,
    trendlines: params.trendlines,
    horizontalLevels: params.horizontalLevels,
    zones: params.zones,
    confirmation: params.confirmation,
    extension: params.extension,
    planning: params.planning,
    checks: params.checks,
    passedConditions,
    missingConditions,
    invalidationConditions: params.invalidationConditions,
    unresolvedConditions: [...new Set(unresolvedConditions)],
    governance,
    drawings: params.drawings.map((d) => ({ ...d, setupId })),
    refPages: [...spec.pages],
  };
}
