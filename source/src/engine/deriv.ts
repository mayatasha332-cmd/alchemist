import { market } from "./markets";
import { aggregateToH2, aggregateToWeekly, splitClosed, TIMEFRAME_SECONDS } from "./marketData";
import type { Candle, Timeframe } from "./types";

/**
 * Deriv public market data. Needs no API key.
 * Deliberately has NO synthetic fallback: if a symbol has no public feed or the feed is down,
 * this rejects with an explicit message so simulated prices are never presented as live data.
 */
const URL = "wss://api.derivws.com/trading/v1/options/ws/public";
export const SECONDS = TIMEFRAME_SECONDS;
export { splitClosed, aggregateToH2, aggregateToWeekly };

interface Reply {
  req_id?: number;
  candles?: { epoch: number; open: number; high: number; low: number; close: number }[];
  error?: { message: string };
}

export function loadCandles(symbol: string, frames: Timeframe[], signal?: AbortSignal): Promise<Partial<Record<Timeframe, Candle[]>>> {
  const m = market(symbol);
  if (m && !m.feed) {
    return Promise.reject(
      new Error(`${m.id} (${m.displayName}) has no public feed on Deriv. Connect a broker feed or upload historical OHLC data.`),
    );
  }
  const feedSymbol = m?.feed ?? symbol;
  // Fetch native Deriv granularities (excluding W1 and H2 which are aggregated from D1/H1)
  const fetchFrames: Timeframe[] = [
    ...new Set(frames.map((f): Timeframe => (f === "W1" ? "D1" : f === "H2" ? "H1" : f))),
  ].filter((f) => f in SECONDS && f !== "W1" && f !== "H2");
  if (frames.includes("H2") && !fetchFrames.includes("H1")) fetchFrames.push("H1");

  return new Promise((resolve, reject) => {
    const ws = new WebSocket(URL);
    const out: Partial<Record<Timeframe, Candle[]>> = {};
    let done = false;
    const end = (err?: Error) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try {
        ws.close();
      } catch {
        /* already closed */
      }
      if (err) reject(err);
      else resolve(out);
    };
    const timer = setTimeout(() => end(new Error("The price feed did not answer within 15 seconds.")), 15000);
    signal?.addEventListener("abort", () => end(new DOMException("Aborted", "AbortError")));
    ws.onopen = () =>
      fetchFrames.forEach((f, i) =>
        ws.send(
          JSON.stringify({
            ticks_history: feedSymbol,
            style: "candles",
            granularity: SECONDS[f],
            count: 400,
            end: "latest",
            adjust_start_time: 1,
            req_id: i + 1,
          }),
        ),
      );
    ws.onmessage = (e) => {
      const d = JSON.parse(String(e.data)) as Reply;
      if (d.error) return end(new Error(d.error.message));
      if (!d.candles || !d.req_id) return;
      const frame = fetchFrames[d.req_id - 1];
      out[frame] = d.candles.map((k) => ({ t: k.epoch, o: +k.open, h: +k.high, l: +k.low, c: +k.close }));
      if (fetchFrames.every((f) => out[f])) {
        if (frames.includes("H2") && (!out.H2 || !out.H2.length) && out.H1?.length) {
          out.H2 = aggregateToH2(out.H1).closed;
        }
        end();
      }
    };
    ws.onerror = () => end(new Error("Could not reach the Deriv price feed."));
    ws.onclose = () => end(new Error("The price feed closed the connection."));
  });
}
