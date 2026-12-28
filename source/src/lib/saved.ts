"use client";
import type { PdfMatch } from "../engine/pdf/scan";
import type { Analysis, ScanAnalysis } from "../engine/types";

/** Scans are kept in this browser's own database. Nothing is uploaded. */
export interface SavedScan {
  id: string;
  at: number;
  source: "photo" | "live";
  title: string;
  market: string;
  frame: string;
  decimals: number;
  verdict: string;
  strategy: string;
  quality: string;
  candles: number;
  marked: Blob;
  original?: Blob;
  analysis: Analysis | null;
  registry?: ScanAnalysis | null;
  /** PDF drawings recognised at save time and the one that was drawn */
  pdf?: PdfMatch[];
  shownPdf?: string | null;
  shown: number | null;
  macro: string;
  execution: string;
}

const LIMIT = 80;
let db: Promise<IDBDatabase> | null = null;
const open = () =>
  (db ??= new Promise<IDBDatabase>((ok, no) => {
    const r = indexedDB.open("alchemist", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("scans", { keyPath: "id" });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => {
      db = null;
      no(r.error);
    };
  }));

const act = async <T,>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const s = (await open()).transaction("scans", mode).objectStore("scans");
  const r = f(s);
  return new Promise((ok, no) => {
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
};

const subs = new Set<() => void>();
export const onSavedChange = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
const ping = () => subs.forEach((f) => f());

export const listScans = async () =>
  (await act("readonly", (s) => s.getAll() as IDBRequest<SavedScan[]>)).sort((a, b) => b.at - a.at);

export async function saveScan(s: SavedScan) {
  await act("readwrite", (o) => o.put(s));
  for (const old of (await listScans()).slice(LIMIT)) await act("readwrite", (o) => o.delete(old.id));
  ping();
  void journal(s);
}

/** One line of the server-side journal (the Next.js app only; the single-file copy has no server and skips it). */
export interface JournalRow {
  id: number;
  symbol: string;
  timeframe: string;
  dataSource: string;
  status: string;
  strategyId: string | null;
  variant: string | null;
  direction: string | null;
  candleCount: number;
  createdAt: string;
  payload: {
    verdict?: string;
    strategy?: string;
    engine?: string | null;
    entry?: number | null;
    stop?: number | null;
    target?: number | null;
    rr?: number | null;
    decimals?: number;
    macro?: string;
    execution?: string;
    source?: string;
  };
}

const hasServer = () => typeof location !== "undefined" && /^https?:$/.test(location.protocol);

/** Best effort: write the verdict and the levels (never the pictures) to the app's database. */
async function journal(s: SavedScan) {
  if (!hasServer()) return;
  const top = s.analysis?.setups[0] ?? null;
  const shown = s.shown !== null && s.analysis ? (s.analysis.setups[s.shown] ?? top) : top;
  try {
    const r = await fetch("/api/scans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: s.id,
        at: s.at,
        source: s.source,
        market: s.market,
        frame: s.frame,
        macro: s.macro,
        execution: s.execution,
        decimals: s.decimals,
        verdict: s.verdict,
        strategy: s.strategy,
        quality: s.quality,
        candles: s.candles,
        status: shown?.status ?? "NO_SETUP",
        direction: shown?.direction ?? null,
        engine: shown?.engine ?? null,
        entry: shown?.entry ?? null,
        stop: shown?.stop ?? null,
        target: shown?.target ?? null,
        rr: shown?.rr ?? null,
        checks: shown?.checks.map((c) => ({ label: c.label, state: c.state })) ?? [],
      }),
    });
    if (r.ok) ping();
  } catch {
    /* offline or standalone copy: the device copy above is the record */
  }
}

/** Reads the server journal; returns null when there is no server (single-file copy) or it is unreachable. */
export async function listJournal(): Promise<JournalRow[] | null> {
  if (!hasServer()) return null;
  try {
    const r = await fetch("/api/scans", { cache: "no-store" });
    if (!r.ok) return null;
    const ct = r.headers.get("content-type") ?? "";
    if (!ct.includes("application/json")) return null;
    const d = (await r.json()) as { ok?: boolean; scans?: JournalRow[] };
    return d.ok && Array.isArray(d.scans) ? d.scans : null;
  } catch {
    return null;
  }
}

export async function deleteScan(id: string) {
  await act("readwrite", (o) => o.delete(id));
  ping();
}

export const toJpeg = (c: HTMLCanvasElement, q = 0.88) =>
  new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no image"))), "image/jpeg", q));
