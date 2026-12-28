"use client";
import { useEffect, useMemo, useState } from "react";
import { fullPicture, picture, REFERENCES, requestScan } from "../lib/reference";
import { deleteScan, listJournal, listScans, onSavedChange, type JournalRow, type SavedScan } from "../lib/saved";
import { PdfDrawings } from "./PdfDrawings";
import { Results } from "./Results";
import { Button, Notice } from "./ui";

function Picture({ blob, alt, className }: { blob: Blob; alt: string; className?: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => { const u = URL.createObjectURL(blob); setSrc(u); return () => URL.revokeObjectURL(u); }, [blob]);
  return src ? <img src={src} alt={alt} className={className} /> : <div className={className} />;
}
const when = (t: number) => new Date(t).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function SavedPage() {
  const [scans, setScans] = useState<SavedScan[] | null>(null);
  const [error, setError] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    const load = () => listScans().then(setScans, () => { setError(true); setScans([]); });
    void load();
    return onSavedChange(() => void load());
  }, []);
  const current = useMemo(() => scans?.find((s) => s.id === open) ?? null, [scans, open]);
  if (current) return <Detail scan={current} back={() => { setOpen(null); window.scrollTo(0, 0); }} />;

  return (
    <div>
      <h1 className="text-4xl font-bold">Saved scans</h1>
      <p className="mt-3 max-w-2xl text-lg text-soft">Every photo it can read is kept here with the strategy drawn on it, so you can always see why it said what it said. They stay on this device.</p>
      {error && <div className="mt-6"><Notice title="This browser is not letting the app save"><p>Private browsing usually causes this. Open the site in a normal tab.</p></Notice></div>}
      {scans && !scans.length && !error && <div className="mt-6"><Notice title="Nothing saved yet"><p>Scan a chart photo, or tap “Save this scan” on the Live page.</p></Notice></div>}
      {!!scans?.length && (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {scans.map((s) => (
            <li key={s.id} className="overflow-hidden rounded-xl border border-line bg-surface">
              <button type="button" onClick={() => { setOpen(s.id); window.scrollTo(0, 0); }} className="block w-full text-left">
                <Picture blob={s.marked} alt={`${s.market} chart with the strategy marked`} className="aspect-[16/10] w-full bg-line object-cover object-right" />
                <span className="block p-4">
                  <span className="flex justify-between gap-3 text-sm text-soft"><span>{s.market} {s.frame}, {s.source}</span><span className="num">{when(s.at)}</span></span>
                  <span className="mt-1 block text-lg leading-snug font-bold">{s.verdict}</span>
                  <span className="mt-0.5 block text-[15px] text-soft">{s.strategy}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Journal />
      <h2 className="mt-14 text-2xl font-bold">Charts it was tested on</h2>
      <p className="mt-2 max-w-2xl text-soft">These are the real charts used to build and check the photo reader, with the strategy it found on each. They were published on TradingView by their own authors. Tap one to scan it yourself.</p>
      <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {REFERENCES.map((r) => (
          <li key={r.id} className="overflow-hidden rounded-xl border border-line bg-surface">
            <a href={fullPicture(r)} target="_blank" rel="noreferrer"><img src={picture(r)} alt={`${r.market} ${r.frame} test chart`} loading="lazy" className="aspect-[16/10] w-full bg-line object-cover" /></a>
            <div className="p-4">
              <p className="text-sm text-soft">{r.market} {r.frame}</p>
              <p className="mt-1 text-lg leading-snug font-bold">{r.strategy}</p>
              <p className="mt-0.5 text-[15px] text-soft">{r.result}</p>
              <Button className="mt-3" onClick={() => requestScan(r)}>Scan this chart</Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Detail({ scan: s, back }: { scan: SavedScan; back: () => void }) {
  const [original, setOriginal] = useState(false);
  const [selected, setSelected] = useState<number | null>(s.shown);
  const [pdfOpen, setPdfOpen] = useState<string | null>(s.shownPdf ?? null);
  const [sure, setSure] = useState(false);
  return (
    <div>
      <button type="button" onClick={back} className="min-h-11 text-[15px] font-semibold underline decoration-line underline-offset-4 hover:decoration-ink">Back to saved scans</button>
      <h1 className="mt-2 text-3xl font-bold">{s.market} {s.frame}</h1>
      <p className="text-soft">{when(s.at)}, {s.source === "photo" ? `${s.candles} candles read from your photo` : "live prices"}</p>
      <div className="mt-6 grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3">
          <Picture blob={original && s.original ? s.original : s.marked} alt={original ? "Original photo" : "Chart with the strategy marked"} className="w-full rounded-xl border border-line bg-surface" />
          <p className="text-[15px] text-soft">Drawn on the picture: <strong className="font-semibold text-ink">{s.strategy}</strong></p>
          <div className="flex flex-wrap gap-2">
            {s.original && <Button onClick={() => setOriginal(!original)}>{original ? "Show the strategy" : "Show original photo"}</Button>}
            <Button onClick={() => { if (sure) void deleteScan(s.id).then(back); else setSure(true); }}>{sure ? "Tap again to delete" : "Delete"}</Button>
          </div>
        </div>
        {s.analysis && (
          <div>
            <Results analysis={s.analysis} meta={{ symbol: s.market, macro: s.macro, execution: s.execution, decimals: s.decimals, at: new Date(s.at) }} selected={selected} onSelect={setSelected} registry={s.registry ?? null} />
            {s.pdf && (
              <PdfDrawings
                scan={{ matches: s.pdf, toleranceAtr: null, atr: 0, candles: s.candles, patternsEvaluated: s.pdf.length }}
                decimals={s.decimals}
                selectedId={pdfOpen}
                onSelect={setPdfOpen}
                toleranceAtr={null}
                readOnly
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Server-side journal of every saved scan (verdict and levels only). Hidden on the single-file copy, which has no server. */
function Journal() {
  const [rows, setRows] = useState<JournalRow[] | null>(null);
  useEffect(() => {
    const load = () => listJournal().then(setRows, () => setRows(null));
    load();
    return onSavedChange(() => void load());
  }, []);
  if (!rows) return null;
  const fmtPrice = (v: number | null | undefined, d: number) => (typeof v === "number" ? v.toFixed(d) : "—");
  return (
    <section className="mt-14">
      <h2 className="text-2xl font-bold">Scan journal</h2>
      <p className="mt-2 max-w-2xl text-soft">
        Every scan you save is also written to this app&rsquo;s database: the verdict, the entry, the stop and the target as they were at the time. Pictures stay on the device. Use it to check later whether the levels held.
      </p>
      {!rows.length && <p className="mt-4 text-[15px] text-soft">Nothing journaled yet. Save a scan and it appears here.</p>}
      {!!rows.length && (
        <ul className="num mt-4 divide-y divide-line border-y border-line">
          {rows.map((r) => {
            const d = r.payload.decimals ?? 2;
            return (
              <li key={r.id} className="grid gap-x-4 gap-y-1 py-3 text-[15px] sm:grid-cols-[minmax(0,1fr)_auto]">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-semibold">
                      {r.direction && <span className={r.direction === "BUY" ? "text-buy" : "text-sell"}>{r.direction === "BUY" ? "Buy " : "Sell "}</span>}
                      {r.symbol} {r.timeframe}
                    </span>
                    <span className="text-soft">{r.payload.verdict ?? r.status}</span>
                  </p>
                  <p className="text-soft">
                    {r.payload.strategy ?? r.variant ?? "No setup"}
                    {typeof r.payload.entry === "number" && (
                      <>
                        {" · "}entry {fmtPrice(r.payload.entry, d)}, stop {fmtPrice(r.payload.stop, d)}, target {fmtPrice(r.payload.target, d)}
                        {typeof r.payload.rr === "number" && ` (${Math.max(0, r.payload.rr).toFixed(1)}R)`}
                      </>
                    )}
                  </p>
                </div>
                <span className="shrink-0 text-sm text-soft">{new Date(r.createdAt).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
