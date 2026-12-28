/**
 * Candle feed for the robot on GitHub: the same public Deriv feed the Live Scanner uses,
 * so the robot scans exactly the prices the app shows. Needs no API key.
 * Uses the built-in WebSocket when present (Node 22+, browsers) and falls back to `ws`.
 */
import { market } from "../engine/markets";
import { aggregateToH2, aggregateToWeekly, TIMEFRAME_SECONDS } from "../engine/marketData";
import type { Candle, Timeframe } from "../engine/types";

const URL = "wss://api.derivws.com/trading/v1/options/ws/public";

interface WsLike {
  send(data: string): void;
  close(): void;
  onopen: ((ev: unknown) => void) | null;
  onmessage: ((ev: { data: unknown }) => void) | null;
  onerror: ((ev: unknown) => void) | null;
  onclose: ((ev: unknown) => void) | null;
}
type WsCtor = new (url: string) => WsLike;

async function wsClass(): Promise<WsCtor> {
  const g = globalThis as { WebSocket?: unknown };
  if (g.WebSocket) return g.WebSocket as WsCtor;
  const mod = await import("ws");
  return mod.default as unknown as WsCtor;
}

interface Reply {
  req_id?: number;
  candles?: { epoch: number; open: number; high: number; low: number; close: number }[];
  error?: { message: string };
}

/** Loads up to 400 candles per frame in one connection, mirroring engine/deriv.ts. */
export async function loadFrames(symbol: string, frames: Timeframe[]): Promise<Partial<Record<Timeframe, Candle[]>>> {
  const m = market(symbol);
  if (m && !m.feed) throw new Error(`${m.id} has no public feed. The robot cannot read it.`);
  const feedSymbol = m?.feed ?? symbol;
  const fetchFrames: Timeframe[] = [
    ...new Set(frames.map((f): Timeframe => (f === "W1" ? "D1" : f === "H2" ? "H1" : f))),
  ].filter((f) => f in TIMEFRAME_SECONDS && f !== "W1" && f !== "H2");
  if (frames.includes("H2") && !fetchFrames.includes("H1")) fetchFrames.push("H1");
  const WS = await wsClass();

  return new Promise((resolve, reject) => {
    const ws = new WS(URL);
    const out: Partial<Record<Timeframe, Candle[]>> = {};
    let done = false;
    const end = (err?: Error) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try { ws.close(); } catch { /* already closed */ }
      if (err) reject(err);
      else resolve(out);
    };
    const timer = setTimeout(() => end(new Error("The price feed did not answer within 20 seconds.")), 20000);
    ws.onopen = () =>
      fetchFrames.forEach((f, i) =>
        ws.send(JSON.stringify({
          ticks_history: feedSymbol,
          style: "candles",
          granularity: TIMEFRAME_SECONDS[f],
          count: 400,
          end: "latest",
          adjust_start_time: 1,
          req_id: i + 1,
        })),
      );
    ws.onmessage = (e) => {
      let d: Reply;
      try { d = JSON.parse(String(e.data)) as Reply; } catch { return; }
      if (d.error) return end(new Error(d.error.message));
      if (!d.candles || !d.req_id) return;
      const frame = fetchFrames[d.req_id - 1];
      out[frame] = d.candles.map((k) => ({ t: k.epoch, o: +k.open, h: +k.high, l: +k.low, c: +k.close }));
      if (fetchFrames.every((f) => out[f])) {
        if (frames.includes("H2") && (!out.H2 || !out.H2.length) && out.H1?.length) out.H2 = aggregateToH2(out.H1).closed;
        if (frames.includes("W1") && (!out.W1 || !out.W1.length) && out.D1?.length) out.W1 = aggregateToWeekly(out.D1).closed;
        end();
      }
    };
    ws.onerror = () => end(new Error("Could not reach the Deriv price feed."));
    ws.onclose = () => end(new Error("The price feed closed the connection."));
  });
}

/** One shared load per symbol per run; the robot asks frame by frame. */
export function makeCandleFeed(frames: Timeframe[]): (symbol: string, frame: string) => Promise<Candle[]> {
  const cache = new Map<string, Promise<Partial<Record<Timeframe, Candle[]>>>>();
  return async (symbol, frame) => {
    const want = frame as Timeframe;
    let p = cache.get(symbol);
    if (!p) {
      p = loadFrames(symbol, frames);
      cache.set(symbol, p);
      p.catch(() => cache.delete(symbol));
    }
    const all = await p;
    let c = all[want];
    if (!c && want === "H2" && all.H1?.length) c = aggregateToH2(all.H1).closed;
    if (!c && want === "W1" && all.D1?.length) c = aggregateToWeekly(all.D1).closed;
    if (!c?.length) throw new Error(`No ${frame} candles for ${symbol}.`);
    return c;
  };
}
