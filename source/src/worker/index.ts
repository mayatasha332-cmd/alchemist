import { analyzeMultiFrame } from "../engine/analyzer";
import { aggregateToH2, aggregateToWeekly, parseCandleUpload } from "../engine/marketData";
import { DEFAULT_CUSTOM_MARKET, market } from "../engine/markets";
import { toPayload } from "../engine/payload";
import type { Candle, DataSourceKind, EngineSettings, Timeframe } from "../engine/types";

interface Env {
  ASSETS?: { fetch: (req: Request) => Promise<Response> };
}

interface AnalyzeBody {
  symbol: string;
  viewedTimeframe?: Timeframe;
  executionTimeframe?: Timeframe;
  frames?: Partial<Record<Timeframe, Candle[]>>;
  csvOrJson?: string;
  csvTimeframe?: Timeframe;
  dataSource?: DataSourceKind;
  nowIso?: string | null;
  settings?: Partial<EngineSettings>;
}

const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/health" && request.method === "GET") {
      return Response.json(
        { ok: true, runtime: "cloudflare-worker", schemaVersion: "4.0.0" },
        { headers: SECURITY_HEADERS },
      );
    }

    if (url.pathname === "/api/analyze" && request.method === "POST") {
      try {
        const body = (await request.json()) as AnalyzeBody;
        const symbol = (body.symbol || "EURUSD").toUpperCase();
        const viewedTimeframe: Timeframe = body.viewedTimeframe ?? "H4";
        const executionTimeframe: Timeframe = body.executionTimeframe ?? "M15";

        const frames: Partial<Record<Timeframe, Candle[]>> = { ...(body.frames ?? {}) };
        if (body.csvOrJson) {
          const parsed = parseCandleUpload(body.csvOrJson);
          frames[body.csvTimeframe ?? viewedTimeframe] = parsed;
        }
        if (!frames[viewedTimeframe]?.length) {
          return Response.json(
            { error: `Missing candles for viewed timeframe ${viewedTimeframe}.` },
            { status: 400, headers: SECURITY_HEADERS },
          );
        }

        const now = body.nowIso ? new Date(body.nowIso) : null;
        const nowSec = now ? Math.floor(now.getTime() / 1000) : undefined;
        if (!frames.H2 && frames.H1?.length) frames.H2 = aggregateToH2(frames.H1, nowSec).closed;
        if (!frames.W1 && frames.D1?.length) frames.W1 = aggregateToWeekly(frames.D1, nowSec).closed;

        const analysis = analyzeMultiFrame({
          symbol,
          frames,
          viewedTimeframe,
          executionTimeframe,
          now,
          dataSource: body.dataSource ?? (body.csvOrJson ? "HISTORICAL_UPLOAD" : "LIVE_FEED"),
          settings: body.settings,
        });
        const decimals = (market(symbol) ?? DEFAULT_CUSTOM_MARKET).decimals;
        const payloads = analysis.setups.map((s) => toPayload(analysis, s, { decimals }));
        return Response.json({ analysis, payloads }, { headers: SECURITY_HEADERS });
      } catch (e) {
        return Response.json(
          { error: e instanceof Error ? e.message : "Failed to analyze market data." },
          { status: 400, headers: SECURITY_HEADERS },
        );
      }
    }

    // Same-origin relay to the owner's MT5 Gateway (no CORS on the gateway). Token forwarded once, never stored.
    if (url.pathname === "/api/gateway" && request.method === "POST") {
      try {
        const body = ((await request.json().catch(() => null)) ?? {}) as { url?: string; path?: string; method?: string; token?: string; body?: unknown };
        const base = (body.url ?? "").trim().replace(/\/+$/, "");
        const path = body.path ?? "";
        const method = body.method === "POST" ? "POST" : "GET";
        const token = (body.token ?? "").trim();
        if (!/^https:\/\/[^\s]+$/i.test(base) || !path.startsWith("/api/") || path.startsWith("//") || !token) {
          return Response.json({ ok: false, status: 0, error: "Relay needs an https gateway address, an /api/ path and a token." }, { status: 400, headers: SECURITY_HEADERS });
        }
        const r = await fetch(base + path, {
          method,
          headers: { "auth-token": token, Accept: "application/json", ...(method === "POST" ? { "Content-Type": "application/json" } : {}) },
          ...(method === "POST" ? { body: JSON.stringify(body.body ?? {}) } : {}),
        });
        const text = await r.text();
        let data: unknown;
        try { data = JSON.parse(text); } catch { data = text; }
        return Response.json({ ok: r.ok, status: r.status, data }, { headers: SECURITY_HEADERS });
      } catch {
        return Response.json({ ok: false, status: 0, error: "The gateway could not be reached. Check the address and try again." }, { status: 502, headers: SECURITY_HEADERS });
      }
    }

    if (url.pathname.startsWith("/api/")) {
      return Response.json({ error: "API route not found." }, { status: 404, headers: SECURITY_HEADERS });
    }

    if (env.ASSETS) {
      const assetRes = await env.ASSETS.fetch(request);
      if (assetRes.status !== 404) return assetRes;
      return env.ASSETS.fetch(new Request(new URL("/index.html", url.origin), request));
    }

    return new Response("Alchemist worker running without static assets.", { status: 404 });
  },
};

export default worker;
