import { DEFAULT_CUSTOM_MARKET, market, type Market } from "./markets";
import type { Direction } from "./types";

export interface RiskPlanInput {
  symbol: string;
  direction: Direction;
  accountBalance: number;
  riskPercent: number;
  entry: number | null;
  stopLoss: number | null;
  takeProfit: number | null;
  accountCurrency?: string;
  /** Optional quote-to-account conversion rate when quote currency != account currency (default 1.0 when USD) */
  conversionRate?: number;
}

export interface RiskPlanOutput {
  calculable: boolean;
  reason: string | null;
  symbol: string;
  assetClass: Market["assetClass"];
  accountCurrency: string;
  monetaryRisk: number | null;
  stopDistancePrice: number | null;
  stopDistanceUnits: number | null;
  unitLabel: "pips" | "points";
  takeProfitDistancePrice: number | null;
  takeProfitDistanceUnits: number | null;
  riskReward: number | null;
  positionSize: number | null;
  positionUnitLabel: "lots" | "units/contracts";
  potentialLoss: number | null;
  potentialProfit: number | null;
  fxSessionRiskNote: string | null;
}

/**
 * Instrument-calibrated Risk & Trade Planning module (Section 18).
 * Distinguishes Forex, Metals (Gold/Silver), Crypto, and Indices contract specifications.
 * Never fabricates missing SL or TP levels: returns `calculable: false` with explicit reason.
 */
export function calculateTradePlan(input: RiskPlanInput): RiskPlanOutput {
  const m = market(input.symbol) ?? DEFAULT_CUSTOM_MARKET;
  const accountCurrency = input.accountCurrency ?? "USD";
  const unitLabel = m.assetClass === "FOREX" ? "pips" : "points";
  const positionUnitLabel = m.assetClass === "FOREX" || m.assetClass === "METALS" ? "lots" : "units/contracts";
  const fxSessionRiskNote =
    m.assetClass === "FOREX" && m.calibration.fxRiskPips
      ? `FX session reference: ${m.calibration.fxRiskPips[0]}–${m.calibration.fxRiskPips[1]} pips (pp. 68, 105).`
      : m.assetClass !== "FOREX"
        ? `Forex pip rules are not applied to ${m.assetClass.toLowerCase()} (${m.id}).`
        : null;

  const monetaryRisk =
    Number.isFinite(input.accountBalance) && input.accountBalance > 0 && Number.isFinite(input.riskPercent) && input.riskPercent > 0
      ? (input.accountBalance * input.riskPercent) / 100
      : null;

  if (input.entry === null || !Number.isFinite(input.entry)) {
    return {
      calculable: false,
      reason: "Manual input required for entry price.",
      symbol: m.id,
      assetClass: m.assetClass,
      accountCurrency,
      monetaryRisk,
      stopDistancePrice: null,
      stopDistanceUnits: null,
      unitLabel,
      takeProfitDistancePrice: null,
      takeProfitDistanceUnits: null,
      riskReward: null,
      positionSize: null,
      positionUnitLabel,
      potentialLoss: null,
      potentialProfit: null,
      fxSessionRiskNote,
    };
  }

  if (input.stopLoss === null || !Number.isFinite(input.stopLoss)) {
    return {
      calculable: false,
      reason: "Manual input required for stop loss.",
      symbol: m.id,
      assetClass: m.assetClass,
      accountCurrency,
      monetaryRisk,
      stopDistancePrice: null,
      stopDistanceUnits: null,
      unitLabel,
      takeProfitDistancePrice: null,
      takeProfitDistanceUnits: null,
      riskReward: null,
      positionSize: null,
      positionUnitLabel,
      potentialLoss: null,
      potentialProfit: null,
      fxSessionRiskNote,
    };
  }

  const sign = input.direction === "BUY" ? 1 : -1;
  const stopDistancePrice = sign * (input.entry - input.stopLoss);
  if (!(stopDistancePrice > 0)) {
    return {
      calculable: false,
      reason:
        input.direction === "BUY"
          ? "Invalid stop loss: for BUY setups, stop loss must be below entry."
          : "Invalid stop loss: for SELL setups, stop loss must be above entry.",
      symbol: m.id,
      assetClass: m.assetClass,
      accountCurrency,
      monetaryRisk,
      stopDistancePrice: null,
      stopDistanceUnits: null,
      unitLabel,
      takeProfitDistancePrice: null,
      takeProfitDistanceUnits: null,
      riskReward: null,
      positionSize: null,
      positionUnitLabel,
      potentialLoss: null,
      potentialProfit: null,
      fxSessionRiskNote,
    };
  }

  const stopDistanceUnits = stopDistancePrice / m.pipSize;
  let takeProfitDistancePrice: number | null = null;
  let takeProfitDistanceUnits: number | null = null;
  let riskReward: number | null = null;

  if (input.takeProfit !== null && Number.isFinite(input.takeProfit)) {
    const tpDist = sign * (input.takeProfit - input.entry);
    if (tpDist > 0) {
      takeProfitDistancePrice = tpDist;
      takeProfitDistanceUnits = tpDist / m.pipSize;
      riskReward = tpDist / stopDistancePrice;
    }
  }

  // Approximate quote->account conversion rate for USD account when non-USD quote pair
  let conv = input.conversionRate;
  if (!conv || !(conv > 0)) {
    if (m.quoteCurrency === accountCurrency) conv = 1;
    else if (m.quoteCurrency === "JPY" && accountCurrency === "USD") conv = 1 / 150; // indicative fallback if price not supplied
    else if (m.quoteCurrency === "CHF" && accountCurrency === "USD") conv = 1.1;
    else if (m.quoteCurrency === "CAD" && accountCurrency === "USD") conv = 0.72;
    else if (m.quoteCurrency === "GBP" && accountCurrency === "USD") conv = 1.27;
    else if (m.quoteCurrency === "AUD" && accountCurrency === "USD") conv = 0.65;
    else if (m.quoteCurrency === "NZD" && accountCurrency === "USD") conv = 0.6;
    else conv = 1;
  }

  const riskPerUnit = stopDistancePrice * m.contractSize * conv;
  const rawPos = monetaryRisk !== null && riskPerUnit > 0 ? monetaryRisk / riskPerUnit : null;
  const positionSize = rawPos !== null ? Math.floor(rawPos * 100 + 1e-9) / 100 : null;
  const potentialLoss = positionSize !== null ? positionSize * riskPerUnit : null;
  const potentialProfit =
    positionSize !== null && takeProfitDistancePrice !== null
      ? positionSize * takeProfitDistancePrice * m.contractSize * conv
      : null;

  return {
    calculable: true,
    reason: takeProfitDistancePrice === null ? "Stop loss calculated; take profit requires manual input." : null,
    symbol: m.id,
    assetClass: m.assetClass,
    accountCurrency,
    monetaryRisk,
    stopDistancePrice,
    stopDistanceUnits,
    unitLabel,
    takeProfitDistancePrice,
    takeProfitDistanceUnits,
    riskReward,
    positionSize,
    positionUnitLabel,
    potentialLoss,
    potentialProfit,
    fxSessionRiskNote,
  };
}
