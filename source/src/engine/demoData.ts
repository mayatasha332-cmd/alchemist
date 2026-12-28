import { aggregateToH2 } from "./marketData";
import { market, DEFAULT_CUSTOM_MARKET } from "./markets";
import type { Candle, Timeframe } from "./types";

/**
 * Deterministic, clearly labeled DEMONSTRATION multi-timeframe dataset (Section 16.4).
 * Never labeled or presented as live market data. Useful for testing chart drawings,
 * historical replay, and all strategies when offline or when a symbol lacks a public feed.
 */
export function buildDemonstrationFrames(symbol: string): Partial<Record<Timeframe, Candle[]>> {
  const m = market(symbol) ?? DEFAULT_CUSTOM_MARKET;
  const base =
    m.id === "BTCUSD"
      ? 64000
      : m.id === "ETHUSD"
        ? 3200
        : m.id === "US30"
          ? 42000
          : m.id === "US100"
            ? 20000
            : m.id === "US500"
              ? 5800
              : m.id === "US2000"
                ? 2200
                : m.id === "XAUUSD"
                  ? 2500
                  : m.id === "XAGUSD"
                    ? 30
                    : m.id.endsWith("JPY")
                      ? 150
                      : 1.1;
  const step = base * 0.0028;
  // Use a recent NY trading day in UTC so session & CRT checks evaluate cleanly
  const startH4 = Date.UTC(2025, 6, 1, 0, 0) / 1000;
  const h4N = 90;
  const h4Closes = new Array<number>(h4N).fill(base);
  const interp = (i0: number, p0: number, i1: number, p1: number) => {
    for (let i = i0; i <= i1; i++) h4Closes[i] = p0 + ((p1 - p0) * (i - i0)) / (i1 - i0);
  };
  interp(0, base + step * 3, 10, base);
  interp(10, base, 25, base + step * 12);
  interp(25, base + step * 12, 40, base + step * 5);
  interp(40, base + step * 5, 55, base + step * 10);
  interp(55, base + step * 10, 70, base + step * 8);
  interp(70, base + step * 8, 89, base + step * 17);

  const h4: Candle[] = h4Closes.map((c, i) => {
    const o = i === 0 ? c : h4Closes[i - 1];
    const pad = step * 0.15;
    let h = Math.max(o, c) + pad;
    let l = Math.min(o, c) - pad;
    if (i === 10) l = base - step * 0.8;
    if (i === 25) h = base + step * 12.6;
    if (i === 40) l = base + step * 4.2;
    if (i === 55) h = base + step * 14.5; // wick above PO1 before later close breakout
    return { o, h, l, c, t: startH4 + i * 14400 };
  });

  // Expand into consistent H1 and M15 series for multi-timeframe evaluation
  const h1: Candle[] = [];
  for (let i = 0; i < h4.length; i++) {
    const bar = h4[i];
    for (let sub = 0; sub < 4; sub++) {
      const t = (bar.t as number) + sub * 3600;
      const frac0 = sub / 4;
      const frac1 = (sub + 1) / 4;
      const o = bar.o + (bar.c - bar.o) * frac0;
      const c = bar.o + (bar.c - bar.o) * frac1;
      const h = sub === 1 ? bar.h : Math.max(o, c) + step * 0.1;
      const l = sub === 2 ? bar.l : Math.min(o, c) - step * 0.1;
      h1.push({ o, h, l, c, t });
    }
  }

  const m15: Candle[] = [];
  for (let i = Math.max(0, h1.length - 60); i < h1.length; i++) {
    const bar = h1[i];
    for (let sub = 0; sub < 4; sub++) {
      const t = (bar.t as number) + sub * 900;
      const o = bar.o + (bar.c - bar.o) * (sub / 4);
      const c = bar.o + (bar.c - bar.o) * ((sub + 1) / 4);
      const h = Math.max(o, c) + step * 0.05;
      const l = Math.min(o, c) - step * 0.05;
      m15.push({ o, h, l, c, t });
    }
  }

  const h2 = aggregateToH2(h1).closed;
  return { H4: h4, H2: h2, H1: h1, M15: m15 };
}
