export interface RobotConfig {
  /** watch = write down signals only, demo = trade demo accounts only, real = real money allowed */
  mode: "watch" | "demo" | "real";
  markets: string[];
  profile: string;
  /** percent of equity lost if the stop is hit */
  riskPercent: number;
  /** open trades plus waiting orders */
  maxOpen: number;
  /** no new trades after losing this percent in one New York day */
  dailyLossPercent: number;
}
export const DEFAULT_CONFIG: RobotConfig = { mode: "watch", markets: ["XAUUSD", "EURUSD", "GBPUSD", "BTCUSD"], profile: "intra2", riskPercent: 0.5, maxOpen: 2, dailyLossPercent: 2 };
export const LIMITS = { riskPercent: [0.1, 2], maxOpen: [1, 5], dailyLossPercent: [0.5, 6] } as const;

export function checkConfig(c: RobotConfig): RobotConfig {
  const within = (v: number, [a, b]: readonly [number, number], n: string) => {
    if (!Number.isFinite(v) || v < a || v > b) throw new Error(`${n} must be between ${a} and ${b}.`);
    return v;
  };
  if (!["watch", "demo", "real"].includes(c.mode)) throw new Error("Unknown robot mode.");
  if (!Array.isArray(c.markets) || !c.markets.length) throw new Error("Choose at least one market.");
  within(c.riskPercent, LIMITS.riskPercent, "Risk per trade");
  within(c.maxOpen, LIMITS.maxOpen, "Open trades");
  within(c.dailyLossPercent, LIMITS.dailyLossPercent, "Daily loss limit");
  return c;
}

export interface LogEntry {
  at: string; market: string; direction: "BUY" | "SELL"; engine: string; entry: number; stop: number; target: number;
  /** signal = watch mode, placed = sent to MetaTrader, skipped = qualified but blocked by a safety rule */
  result: "signal" | "placed" | "skipped" | "rejected"; note: string; id: string;
}
export interface RobotLog { checkedAt: string; mode: string; state: string; markets: number; closest?: string; entries: LogEntry[] }
