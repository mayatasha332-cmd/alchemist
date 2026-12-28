import { desc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { scanRecords } from "@/db/schema";

export const dynamic = "force-dynamic";

/** What the browser sends when a scan is saved: the verdict and the levels, never the pictures. */
export interface ScanJournalEntry {
  id: string;
  at: number;
  source: "photo" | "live";
  market: string;
  frame: string;
  macro: string;
  execution: string;
  decimals: number;
  verdict: string;
  strategy: string;
  quality: string;
  candles: number;
  status: string;
  direction: string | null;
  engine: string | null;
  entry: number | null;
  stop: number | null;
  target: number | null;
  rr: number | null;
  checks: { label: string; state: string }[];
}

const LIMIT = 60;

export async function GET() {
  try {
    const rows = await db.select().from(scanRecords).orderBy(desc(scanRecords.createdAt)).limit(LIMIT);
    return NextResponse.json({
      ok: true,
      scans: rows.map((r) => ({
        id: r.id,
        symbol: r.symbol,
        timeframe: r.timeframe,
        dataSource: r.dataSource,
        status: r.status,
        strategyId: r.strategyId,
        variant: r.variant,
        direction: r.direction,
        candleCount: r.candleCount,
        payload: r.payload as Partial<ScanJournalEntry>,
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "Journal unavailable." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<ScanJournalEntry>;
    const symbol = String(body.market ?? "").trim().toUpperCase().slice(0, 24);
    const timeframe = String(body.frame ?? "").trim().slice(0, 12);
    if (!symbol || !timeframe) return NextResponse.json({ error: "market and frame are required" }, { status: 400 });
    const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
    const payload: ScanJournalEntry = {
      id: String(body.id ?? "").slice(0, 80),
      at: num(body.at) ?? Date.now(),
      source: body.source === "photo" ? "photo" : "live",
      market: symbol,
      frame: timeframe,
      macro: String(body.macro ?? "").slice(0, 12),
      execution: String(body.execution ?? "").slice(0, 12),
      decimals: num(body.decimals) ?? 2,
      verdict: String(body.verdict ?? "").slice(0, 160),
      strategy: String(body.strategy ?? "").slice(0, 160),
      quality: String(body.quality ?? "").slice(0, 160),
      candles: num(body.candles) ?? 0,
      status: String(body.status ?? "NO_SETUP").slice(0, 24),
      direction: body.direction === "BUY" || body.direction === "SELL" ? body.direction : null,
      engine: body.engine ? String(body.engine).slice(0, 64) : null,
      entry: num(body.entry),
      stop: num(body.stop),
      target: num(body.target),
      rr: num(body.rr),
      checks: Array.isArray(body.checks)
        ? body.checks.slice(0, 16).map((c) => ({ label: String(c?.label ?? "").slice(0, 120), state: String(c?.state ?? "").slice(0, 12) }))
        : [],
    };
    const [row] = await db
      .insert(scanRecords)
      .values({
        symbol,
        timeframe,
        dataSource: payload.source === "photo" ? "PHOTO_OCR" : "LIVE_FEED",
        status: payload.status,
        strategyId: payload.engine,
        variant: payload.strategy || null,
        direction: payload.direction,
        candleCount: payload.candles,
        payload,
      })
      .returning({ id: scanRecords.id });
    return NextResponse.json({ ok: true, id: row.id });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "Journal write failed." }, { status: 500 });
  }
}
