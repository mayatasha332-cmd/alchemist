export type AssetClass = "FOREX" | "METALS" | "CRYPTO" | "INDICES";
export type MarketGroup = "Metals" | "Crypto" | "Indices" | "Major pairs" | "Cross pairs";

export interface InstrumentCalibration {
  /** Minimum structural swing move in % for APA & swing filtering */
  minMovePct: number;
  /** ATR multiplier for trendline touch tolerance (configurable assumption) */
  touchAtr: number;
  /** ATR multiplier for body displacement / breakout check */
  breakBodyAtr: number;
  /** ATR multiplier for minimum 2H gap or FVG thickness */
  gapMinAtr: number;
  /** Session-model risk pip band (FX only; null for Gold, Crypto, Indices) */
  fxRiskPips: readonly [number, number] | null;
}

export interface Market {
  id: string;
  displayName: string;
  assetClass: AssetClass;
  group: MarketGroup;
  /** Symbol on Deriv public WebSocket, or null if unsupported on public feed */
  feed: string | null;
  decimals: number;
  pipSize: number;
  tickSize: number;
  contractSize: number;
  quoteCurrency: string;
  /** Estimated spread + slippage cost for one round trip, in price units (assumption) */
  cost: number;
  weekendClosed: boolean;
  /** Trading session note */
  sessionProfile: "FX_24_5" | "METALS_23_5" | "CRYPTO_24_7" | "US_INDICES";
  calibration: InstrumentCalibration;
  names?: string[];
}

const fx = (id: string, group: MarketGroup, pips: number): Market => {
  const jpy = id.endsWith("JPY");
  const pipSize = jpy ? 0.01 : 0.0001;
  const tickSize = jpy ? 0.001 : 0.00001;
  return {
    id,
    displayName: id,
    assetClass: "FOREX",
    group,
    feed: "frx" + id,
    decimals: jpy ? 3 : 5,
    pipSize,
    tickSize,
    contractSize: 100000,
    quoteCurrency: id.slice(3),
    cost: pips * pipSize,
    weekendClosed: true,
    sessionProfile: "FX_24_5",
    calibration: {
      minMovePct: jpy ? 0.22 : 0.2,
      touchAtr: 0.15,
      breakBodyAtr: 0.55,
      gapMinAtr: 0.1,
      fxRiskPips: [5, 10],
    },
  };
};

export const MARKETS: Market[] = [
  // Metals / Commodities
  {
    id: "XAUUSD",
    displayName: "Gold / USD",
    assetClass: "METALS",
    group: "Metals",
    feed: "frxXAUUSD",
    decimals: 2,
    pipSize: 0.1,
    tickSize: 0.01,
    contractSize: 100,
    quoteCurrency: "USD",
    cost: 0.4,
    weekendClosed: true,
    sessionProfile: "METALS_23_5",
    calibration: { minMovePct: 0.35, touchAtr: 0.18, breakBodyAtr: 0.6, gapMinAtr: 0.12, fxRiskPips: null },
    names: ["GOLD", "XAU/USD"],
  },
  {
    id: "XAGUSD",
    displayName: "Silver / USD",
    assetClass: "METALS",
    group: "Metals",
    feed: "frxXAGUSD",
    decimals: 3,
    pipSize: 0.01,
    tickSize: 0.001,
    contractSize: 5000,
    quoteCurrency: "USD",
    cost: 0.04,
    weekendClosed: true,
    sessionProfile: "METALS_23_5",
    calibration: { minMovePct: 0.45, touchAtr: 0.18, breakBodyAtr: 0.6, gapMinAtr: 0.12, fxRiskPips: null },
    names: ["SILVER", "XAG/USD"],
  },
  // Crypto (24/7, higher volatility threshold)
  {
    id: "BTCUSD",
    displayName: "Bitcoin / USD",
    assetClass: "CRYPTO",
    group: "Crypto",
    feed: "cryBTCUSD",
    decimals: 2,
    pipSize: 1,
    tickSize: 0.01,
    contractSize: 1,
    quoteCurrency: "USD",
    cost: 40,
    weekendClosed: false,
    sessionProfile: "CRYPTO_24_7",
    calibration: { minMovePct: 0.8, touchAtr: 0.22, breakBodyAtr: 0.65, gapMinAtr: 0.15, fxRiskPips: null },
    names: ["BITCOIN", "BTCUSDT", "XBTUSD"],
  },
  {
    id: "ETHUSD",
    displayName: "Ethereum / USD",
    assetClass: "CRYPTO",
    group: "Crypto",
    feed: "cryETHUSD",
    decimals: 2,
    pipSize: 0.1,
    tickSize: 0.01,
    contractSize: 1,
    quoteCurrency: "USD",
    cost: 3,
    weekendClosed: false,
    sessionProfile: "CRYPTO_24_7",
    calibration: { minMovePct: 0.9, touchAtr: 0.22, breakBodyAtr: 0.65, gapMinAtr: 0.15, fxRiskPips: null },
    names: ["ETHEREUM", "ETHUSDT"],
  },
  // Market Indices (Section 2 & pp. 94-95)
  {
    id: "US30",
    displayName: "Wall Street 30 (US30)",
    assetClass: "INDICES",
    group: "Indices",
    feed: "OTC_DJI",
    decimals: 2,
    pipSize: 1,
    tickSize: 0.1,
    contractSize: 1,
    quoteCurrency: "USD",
    cost: 4,
    weekendClosed: true,
    sessionProfile: "US_INDICES",
    calibration: { minMovePct: 0.3, touchAtr: 0.18, breakBodyAtr: 0.6, gapMinAtr: 0.12, fxRiskPips: null },
    names: ["DJ30", "DOW", "WS30", "DJI", "WALL STREET 30"],
  },
  {
    id: "US100",
    displayName: "US Tech 100 (NAS100)",
    assetClass: "INDICES",
    group: "Indices",
    feed: "OTC_NDX",
    decimals: 2,
    pipSize: 1,
    tickSize: 0.1,
    contractSize: 1,
    quoteCurrency: "USD",
    cost: 2.5,
    weekendClosed: true,
    sessionProfile: "US_INDICES",
    calibration: { minMovePct: 0.35, touchAtr: 0.18, breakBodyAtr: 0.6, gapMinAtr: 0.12, fxRiskPips: null },
    names: ["NAS100", "USTEC", "NDX", "US TECH 100"],
  },
  {
    id: "US500",
    displayName: "US 500 (SPX500)",
    assetClass: "INDICES",
    group: "Indices",
    feed: "OTC_SPC",
    decimals: 2,
    pipSize: 0.1,
    tickSize: 0.1,
    contractSize: 1,
    quoteCurrency: "USD",
    cost: 0.8,
    weekendClosed: true,
    sessionProfile: "US_INDICES",
    calibration: { minMovePct: 0.28, touchAtr: 0.18, breakBodyAtr: 0.6, gapMinAtr: 0.12, fxRiskPips: null },
    names: ["SPX500", "SP500", "S&P 500", "US 500"],
  },
  {
    id: "US2000",
    displayName: "US Small Cap 2000 (US2000)",
    assetClass: "INDICES",
    group: "Indices",
    /** Deriv public feed does not reliably expose Russell 2000; resolves only via broker/CSV upload */
    feed: null,
    decimals: 2,
    pipSize: 0.1,
    tickSize: 0.1,
    contractSize: 1,
    quoteCurrency: "USD",
    cost: 0.8,
    weekendClosed: true,
    sessionProfile: "US_INDICES",
    calibration: { minMovePct: 0.35, touchAtr: 0.18, breakBodyAtr: 0.6, gapMinAtr: 0.12, fxRiskPips: null },
    names: ["RUSSELL", "RUT", "US 2000"],
  },
  // Forex Majors
  fx("EURUSD", "Major pairs", 1.2),
  fx("GBPUSD", "Major pairs", 1.6),
  fx("USDJPY", "Major pairs", 1.5),
  fx("USDCHF", "Major pairs", 1.8),
  fx("USDCAD", "Major pairs", 1.9),
  fx("AUDUSD", "Major pairs", 1.5),
  fx("NZDUSD", "Major pairs", 1.9),
  // Forex Crosses
  fx("EURGBP", "Cross pairs", 1.8),
  fx("EURJPY", "Cross pairs", 2.2),
  fx("GBPJPY", "Cross pairs", 3),
  fx("AUDJPY", "Cross pairs", 2.4),
  fx("NZDJPY", "Cross pairs", 2.8),
  fx("EURAUD", "Cross pairs", 2.8),
  fx("EURCAD", "Cross pairs", 2.8),
  fx("EURCHF", "Cross pairs", 2.2),
  fx("EURNZD", "Cross pairs", 3.8),
  fx("GBPAUD", "Cross pairs", 3.5),
  fx("GBPCAD", "Cross pairs", 3.6),
  fx("GBPCHF", "Cross pairs", 3),
  fx("GBPNZD", "Cross pairs", 4.6),
  fx("AUDCAD", "Cross pairs", 2.6),
  fx("AUDCHF", "Cross pairs", 2.6),
  fx("AUDNZD", "Cross pairs", 2.8),
];

export const GROUPS: readonly MarketGroup[] = ["Metals", "Crypto", "Indices", "Major pairs", "Cross pairs"];
export const MARKET_OPTIONS = MARKETS.map((m) => ({ value: m.id, label: m.id, group: m.group as string }));
export const market = (id: string): Market | undefined => MARKETS.find((m) => m.id === id);
export const isCrypto = (id: string) => market(id)?.assetClass === "CRYPTO";

/** Fallback specification when analysing an uploaded / custom market ("OTHER") */
export const DEFAULT_CUSTOM_MARKET: Market = {
  id: "OTHER",
  displayName: "Custom Instrument",
  assetClass: "FOREX",
  group: "Major pairs",
  feed: null,
  decimals: 5,
  pipSize: 0.0001,
  tickSize: 0.00001,
  contractSize: 100000,
  quoteCurrency: "USD",
  cost: 0,
  weekendClosed: true,
  sessionProfile: "FX_24_5",
  calibration: { minMovePct: 0.2, touchAtr: 0.16, breakBodyAtr: 0.55, gapMinAtr: 0.1, fxRiskPips: null },
};

const WORDS: Record<string, string> = {
  XAU: "GOLD(?: SPOT)?",
  XAG: "SILVER(?: SPOT)?",
  BTC: "BITCOIN",
  ETH: "ETHEREUM",
  EUR: "EUROS?",
  GBP: "BRITISH POUND|POUND STERLING|GREAT BRITAIN POUND",
  USD: "U\\.?\\s?S\\.?\\s?DOLLAR|TETHERUS|UNITED STATES DOLLAR|TETHER",
  JPY: "JAPANESE YEN",
  CHF: "SWISS FRANC",
  CAD: "CANADIAN DOLLAR",
  AUD: "AUSTRALIAN DOLLAR",
  NZD: "NEW ZEALAND DOLLAR",
};

/** Recognises "GBPJPY", "GBP/JPY", "US30", "NAS100" and TradingView titles. */
export function findMarket(text: string): string | undefined {
  const t = text.toUpperCase().replace(/\s+/g, " ");
  let best: { id: string; at: number } | undefined;
  for (const m of MARKETS) {
    if (m.assetClass === "FOREX") {
      const a = m.id.slice(0, 3);
      const b = m.id.slice(3);
      const re = new RegExp(
        `${a}\\s?[/|\\\\]?\\s?${b}|(?:${WORDS[a]})\\s?(?:[^A-Z0-9]|[A-Z1](?= ))\\s?(?:${WORDS[b]})`,
      );
      const hit = re.exec(t);
      if (hit && (!best || hit.index < best.at)) best = { id: m.id, at: hit.index };
    } else {
      const aliases = [m.id, ...(m.names ?? [])].map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
      const re = new RegExp(`\\b(?:${aliases.join("|")})\\b`);
      const hit = re.exec(t);
      if (hit && (!best || hit.index < best.at)) best = { id: m.id, at: hit.index };
    }
  }
  return best?.id;
}

/** Matches a broker's own spelling: XAUUSDm, GOLD.r, US30.cash, BTCUSD#, #EURUSD, etc. */
export function brokerSymbol(id: string, available: string[]): string | undefined {
  const clean = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const wanted = [id, ...(market(id)?.names ?? [])].map(clean);
  for (const w of wanted) {
    const exact = available.find((s) => s === w) ?? available.find((s) => clean(s) === w);
    if (exact) return exact;
    const near = available
      .filter((s) => clean(s).startsWith(w) && clean(s).length - w.length <= 5)
      .sort((a, b) => a.length - b.length);
    if (near[0]) return near[0];
  }
  return undefined;
}
