import { NextResponse } from "next/server";
import { analyzeMultiFrame } from "@/engine/analyzer";
import { aggregateToH2, aggregateToWeekly, parseCandleUpload } from "@/engine/marketData";
import { toPayload } from "@/engine/payload";
import { market, DEFAULT_CUSTOM_MARKET } from "@/engine/markets";
import type { Candle, DataSourceKind, EngineSettings, Timeframe } from "@/engine/types";

export const dynamic = "force-dynamic";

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

/**
 * Deterministic Strategy Analysis API (Section 25 Contract).
 * Accepts structured OHLC frames or uploaded CSV/JSON candles and returns ScanAnalysis + formatted Setup payloads.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as AnalyzeBody;
    const symbol = (body.symbol || "EURUSD").toUpperCase();
    const viewedTimeframe: Timeframe = body.viewedTimeframe ?? "H4";
    const executionTimeframe: Timeframe = body.executionTimeframe ?? "M15";

    const frames: Partial<Record<Timeframe, Candle[]>> = { ...(body.frames ?? {}) };
    if (body.csvOrJson) {
      const parsed = parseCandleUpload(body.csvOrJson);
      frames[body.csvTimeframe ?? viewedTimeframe] = parsed;
    }

    if (!frames[viewedTimeframe]?.length) {
      return NextResponse.json(
        { error: `Missing candles for viewed timeframe ${viewedTimeframe}.` },
        { status: 400 },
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

    return NextResponse.json({ analysis, payloads });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to analyze market data." },
      { status: 400 },
    );
  }
}
